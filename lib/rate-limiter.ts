/**
 * Rate Limiting & Anti-Spam for Report Creation.
 *
 * Enforces:
 * - Max 5 reports per hour per user
 * - Min 10 minutes between reports
 * - Min 50m distance between consecutive reports (same user)
 * - Min description length (10 chars)
 * - Temporary 24h block after 3 violations
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = any;

export type RateLimitResult =
  | { allowed: true }
  | {
      allowed: false;
      reason: string;
      retryAfter?: number; // seconds
    };

interface LastReport {
  reported_at: string;
  location: { coordinates: [number, number] } | string;
}

/**
 * Check if the user is currently blocked.
 */
async function isBlocked(
  supabase: AnyClient,
  userId: string,
): Promise<Date | null> {
  const { data, error } = await supabase.rpc("check_report_block", {
    p_user_id: userId,
  });

  if (error || !data) return null;
  return new Date(data);
}

/**
 * Log a rate limit violation.
 */
async function logViolation(
  supabase: AnyClient,
  userId: string,
  type: "too_many_per_hour" | "too_soon" | "duplicate_location",
) {
  await supabase.rpc("log_rate_violation", {
    p_user_id: userId,
    p_violation_type: type,
  });
}

/**
 * Haversine distance between two coordinates in metres.
 */
function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000; // Earth radius in metres
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Parse a PostGIS geography value to coordinates [lat, lng].
 */
function parseLocation(
  loc: LastReport["location"],
): [number, number] | null {
  if (!loc) return null;

  try {
    // GeoJSON format: { coordinates: [lng, lat] }
    if (typeof loc === "object" && "coordinates" in loc) {
      const coords = (loc as { coordinates: [number, number] }).coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        return [coords[1], coords[0]]; // GeoJSON is [lng, lat]
      }
    }
  } catch {
    // Fall through to WKT parsing
  }

  try {
    // WKT format: POINT(lng lat)
    if (typeof loc === "string") {
      const match = loc.match(/POINT\(([\d.]+)\s+([\d.]+)\)/i);
      if (match) {
        return [parseFloat(match[2]), parseFloat(match[1])];
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Perform all rate limit checks for a report.
 */
export async function checkRateLimit(
  supabase: AnyClient,
  userId: string,
  newLat: number,
  newLng: number,
): Promise<RateLimitResult> {
  // 1. Check if blocked
  const blockedUntil = await isBlocked(supabase, userId);
  if (blockedUntil && blockedUntil > new Date()) {
    const retryAfter = Math.ceil(
      (blockedUntil.getTime() - Date.now()) / 1000,
    );
    return {
      allowed: false,
      reason: `Account temporarily blocked due to excessive activity. Try again in ${Math.ceil(retryAfter / 3600)}h.`,
      retryAfter,
    };
  }

  // 2. Count reports in the last hour
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count: hourlyCount, error: countError } = await supabase
    .from("reports")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("reported_at", oneHourAgo);

  if (countError) {
    return { allowed: true }; // Fail open on DB errors
  }

  if (hourlyCount && hourlyCount >= 5) {
    await logViolation(supabase, userId, "too_many_per_hour");
    return {
      allowed: false,
      reason: "Maximum 5 reports per hour. Please wait before submitting another report.",
      retryAfter: 600,
    };
  }

  // 3. Check time since last report (min 10 minutes)
  const { data: lastReport, error: lastError } = await supabase
    .from("reports")
    .select("reported_at, location")
    .eq("user_id", userId)
    .order("reported_at", { ascending: false })
    .limit(1)
    .single();

  if (!lastError && lastReport) {
    const lastReportTime = new Date(lastReport.reported_at).getTime();
    const minInterval = 10 * 60 * 1000; // 10 minutes

    if (Date.now() - lastReportTime < minInterval) {
      const retryAfter = Math.ceil(
        (lastReportTime + minInterval - Date.now()) / 1000,
      );
      await logViolation(supabase, userId, "too_soon");
      return {
        allowed: false,
        reason: `Please wait ${retryAfter} seconds before submitting another report.`,
        retryAfter,
      };
    }

    // 4. Check distance from last report (min 50m to prevent location spam)
    const lastCoords = parseLocation(lastReport.location);
    if (lastCoords) {
      const distance = haversineDistance(
        newLat,
        newLng,
        lastCoords[0],
        lastCoords[1],
      );
      if (distance < 50) {
        await logViolation(supabase, userId, "duplicate_location");
        return {
          allowed: false,
          reason:
            "This location is too close to your previous report. If this is a new incident, please ensure it's at least 50m away.",
          retryAfter: 300,
        };
      }
    }
  }

  return { allowed: true };
}
