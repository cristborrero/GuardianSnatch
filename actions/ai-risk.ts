"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  buildRiskSystemPrompt,
  buildRiskUserPrompt,
  type RiskAnalysisInput,
  type RiskAnalysisResult,
} from "@/lib/ai-risk-prompt";
import { getAccessLevel } from "@/lib/feature-limits";

/**
 * Analyze risk for a given area using Groq AI.
 *
 * 1. Fetch recent reports near the coordinates
 * 2. Build AI prompt with report patterns
 * 3. Call Groq API (or OpenAI fallback)
 * 4. Parse the AI response
 * 5. Update/insert risk_scores in DB
 * 6. Optionally create hotspot if risk is high+
 * 7. Return analysis
 */
export async function analyzeAreaRisk(params: {
  latitude: number;
  longitude: number;
  areaName?: string;
}) {
  const { latitude, longitude, areaName } = params;

  // Auth check
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    },
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  // Check if user can access AI prediction (Pro only)
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("tier")
    .eq("user_id", user.id)
    .single();
  const tier = (sub as unknown as { tier: string } | null)?.tier ?? "free";
  if (getAccessLevel(tier) !== "pro") {
    throw new Error("AI risk prediction requires a Pro subscription");
  }

  // 1. Fetch recent reports near this location
  const now = new Date();
  const cutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000); // 48h

  const { data: reports } = await supabase
    .from("reports")
    .select("category, description, occurred_at, status")
    .gte("reported_at", cutoff.toISOString());

  const recentReports = ((reports ?? []) as Array<{
    category: string;
    description: string;
    occurred_at: string;
  }>).map((r) => ({
    category: r.category,
    description: r.description ?? "",
    occurred_at: r.occurred_at,
    day_of_week: new Date(r.occurred_at).getDay(),
    hour: new Date(r.occurred_at).getHours(),
  }));

  // Count active hotspots nearby
  const { count: hotspotCount } = await supabase
    .from("hotspots")
    .select("id", { count: "exact", head: true })
    .gt("expires_at", now.toISOString());

  const input: RiskAnalysisInput = {
    area: areaName ?? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
    latitude,
    longitude,
    reports: recentReports,
    currentHour: now.getHours(),
    currentDayOfWeek: now.getDay(),
    activeHotspots: hotspotCount ?? 0,
  };

  // 2. Call AI
  const result = await callGroqAI(input);

  // 3. Save risk score to DB
  const timeSlot = `${now.getHours().toString().padStart(2, "0")}:00-${(now.getHours() + 2).toString().padStart(2, "0")}:00`;

  await supabase.from("risk_scores").insert({
    location: `SRID=4326;POINT(${longitude} ${latitude})`,
    risk_score: result.riskScore / 100,
    level: result.level,
    time_slot: timeSlot,
    day_of_week: now.getDay(),
    calculated_at: now.toISOString(),
  } as never);

  // 4. If high+ risk, create/update hotspot
  if (result.riskScore >= 60) {
    const expiresAt = new Date(now.getTime() + 4 * 60 * 60 * 1000); // 4h

    await supabase.from("hotspots").insert({
      location: `SRID=4326;POINT(${longitude} ${latitude})`,
      radius_meters: 300,
      level: result.level,
      report_count: recentReports.length,
      last_incident_at: now.toISOString(),
      predicted_risk_score: result.riskScore / 100,
      expires_at: expiresAt.toISOString(),
    } as never);
  }

  // 5. Generate preventive alert if needed
  if (result.shouldAlert && result.alertRecommendation) {
    // Find users with watch zones near this location
    const { data: watchZoneUsers } = await supabase
      .from("watch_zones")
      .select("user_id")
      .eq("active", true);

    if (watchZoneUsers) {
      const userIds = [...new Set((watchZoneUsers as Array<{ user_id: string }>).map((w) => w.user_id))];

      for (const userId of userIds) {
        await supabase.from("alerts").insert({
          user_id: userId,
          type: "preventive",
          severity: result.level === "severe" ? "high" : "medium",
          title: `⚠️ AI Risk Alert: ${result.level.toUpperCase()} in your area`,
          message: result.alertRecommendation,
          location: `SRID=4326;POINT(${longitude} ${latitude})`,
          radius_meters: 500,
          read: false,
        } as never);
      }
    }
  }

  return result;
}

// ── AI Provider ─────────────────────────────────────────────

async function callGroqAI(input: RiskAnalysisInput): Promise<RiskAnalysisResult> {
  const groqKey = process.env.GROQ_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (groqKey) {
    return callGroq(groqKey, input);
  }
  if (openaiKey) {
    return callOpenAI(openaiKey, input);
  }
  throw new Error("No AI API key configured (GROQ_API_KEY or OPENAI_API_KEY)");
}

async function callGroq(apiKey: string, input: RiskAnalysisInput): Promise<RiskAnalysisResult> {
  const model = process.env.GROQ_MODEL ?? "llama-3.1-8b-instant";

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: buildRiskSystemPrompt() },
        { role: "user", content: buildRiskUserPrompt(input) },
      ],
      temperature: 0.2,
      max_tokens: 500,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    throw new Error(`Groq API error: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content) throw new Error("Empty AI response");

  return JSON.parse(content) as RiskAnalysisResult;
}

async function callOpenAI(apiKey: string, input: RiskAnalysisInput): Promise<RiskAnalysisResult> {
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: buildRiskSystemPrompt() },
        { role: "user", content: buildRiskUserPrompt(input) },
      ],
      temperature: 0.2,
      max_tokens: 500,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty AI response");

  return JSON.parse(content) as RiskAnalysisResult;
}
