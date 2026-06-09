"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limiter";
import { obfuscateCoordinates } from "@/lib/utils";
import { revalidatePath } from "next/cache";

export type ReportInput = {
  category: string;
  description: string;
  latitude: number;
  longitude: number;
  occurred_at: string;
  device_type?: string | null;
  police_report_id?: string | null;
  image_urls?: string[];
};

export type ReportResult =
  | { success: true; reportId: string }
  | { success: false; error: string; retryAfter?: number };

const MIN_DESCRIPTION_LENGTH = 10;

/**
 * Create a new theft report with rate limiting and anti-spam validation.
 */
export async function createReport(input: ReportInput): Promise<ReportResult> {
  const supabase = await createSupabaseServerClient();

  // 1. Authenticate
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "You must be logged in to submit a report." };
  }

  // 2. Validate input
  if (!input.category) {
    return { success: false, error: "Please select an incident category." };
  }

  if (!input.description || input.description.trim().length < MIN_DESCRIPTION_LENGTH) {
    return {
      success: false,
      error: `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters long.`,
    };
  }

  if (!input.latitude || !input.longitude) {
    return { success: false, error: "Please pin the location on the map." };
  }

  // 3. Rate limiting check
  const rateCheck = await checkRateLimit(
    supabase,
    user.id,
    input.latitude,
    input.longitude,
  );

  if (!rateCheck.allowed) {
    if (rateCheck.retryAfter) {
      return {
        success: false,
        error: rateCheck.reason,
        retryAfter: rateCheck.retryAfter,
      };
    }
    return { success: false, error: rateCheck.reason };
  }

  // 4. Create report
  const obfuscated = obfuscateCoordinates(input.latitude, input.longitude);
  const locationPoint = `SRID=4326;POINT(${input.longitude} ${input.latitude})`;
  const obfuscatedPoint = `SRID=4326;POINT(${obfuscated.longitude} ${obfuscated.latitude})`;

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error: insertError } = await (supabase.from("reports") as any)
      .insert({
        user_id: user.id,
        category: input.category,
        description: input.description.trim(),
        location: locationPoint,
        obfuscated_location: obfuscatedPoint,
        occurred_at: input.occurred_at
          ? new Date(input.occurred_at).toISOString()
          : new Date().toISOString(),
        device_type: input.device_type ?? null,
        police_report_id: input.police_report_id ?? null,
        image_urls: input.image_urls ?? [],
      })
      .select("id")
      .single();

    if (insertError) throw insertError;

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/my-reports");

    return { success: true, reportId: data?.id ?? "" };
  } catch (err) {
    console.error("Report creation error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to submit report. Please try again.",
    };
  }
}
