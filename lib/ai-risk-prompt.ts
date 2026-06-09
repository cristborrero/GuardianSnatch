/**
 * AI Risk Prediction — Prompt Templates
 *
 * These prompts are sent to Groq (or OpenAI) to analyze
 * theft report patterns and predict risk levels.
 */

export interface RiskAnalysisInput {
  /** Area name or coordinates */
  area: string;
  /** Latitude of area center */
  latitude: number;
  /** Longitude of area center */
  longitude: number;
  /** Recent theft reports in this area */
  reports: Array<{
    category: string;
    description: string;
    occurred_at: string;
    day_of_week: number;
    hour: number;
  }>;
  /** Current time context */
  currentHour: number;
  currentDayOfWeek: number;
  /** Active hotspots nearby */
  activeHotspots: number;
}

export interface RiskAnalysisResult {
  /** Overall risk score 0-100 */
  riskScore: number;
  /** Risk level */
  level: "low" | "moderate" | "high" | "severe";
  /** Predicted time window when risk is highest */
  peakRiskWindow: string;
  /** One-sentence explanation */
  explanation: string;
  /** Suggested alert message for this zone */
  alertRecommendation: string | null;
  /** Whether to trigger a preventive alert */
  shouldAlert: boolean;
}

/**
 * Build the system prompt for Groq risk analysis.
 */
export function buildRiskSystemPrompt(): string {
  return `You are GuardianSnatch's AI risk prediction engine for London. 
Your ONLY job is to analyze theft report data and output JSON risk assessments.

RULES:
- Analyze the REPORT PATTERNS (category, time, location clusters)
- Consider that reports in the last 2h are the strongest signal
- Multiple reports of the SAME category in a small area = HIGHER risk
- Phone snatches peak 18:00-22:00, bike thefts peak 12:00-16:00
- Weekend nights (Fri-Sun 22:00-02:00) are highest risk overall
- A single recent report can justify "high" if it's phone_snatch at 19:00
- Multiple suspicious/attempted reports = escalating risk
- riskScore MUST be between 0 and 100
- Be conservative: don't cry wolf, but don't miss real patterns

OUTPUT FORMAT (JSON only, no markdown):
{
  "riskScore": number (0-100),
  "level": "low" | "moderate" | "high" | "severe",
  "peakRiskWindow": "HH:MM-HH:MM",
  "explanation": "Brief explanation of the risk assessment",
  "alertRecommendation": "Suggested alert text or null if no alert needed",
  "shouldAlert": boolean
}`;
}

/**
 * Build the user prompt with actual report data.
 */
export function buildRiskUserPrompt(input: RiskAnalysisInput): string {
  const reportLines = input.reports
    .map(
      (r, i) =>
        `[${i + 1}] ${r.category} at ${r.hour}:00 on day ${r.day_of_week}. Desc: "${r.description.slice(0, 80)}"`,
    )
    .join("\n");

  const dayNames = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday",
  ];

  return `Area: ${input.area} (${input.latitude}, ${input.longitude})
Current time: ${dayNames[input.currentDayOfWeek]} ${input.currentHour}:00
Active hotspots nearby: ${input.activeHotspots}
Recent reports (${input.reports.length} total):
${reportLines || "No recent reports in this area."}

Analyze the risk for the NEXT 2 HOURS in this area and output JSON.`;
}
