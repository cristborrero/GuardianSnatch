// ─────────────────────────────────────────────
// GuardianSnatch — Core Type Definitions
// ─────────────────────────────────────────────

// ── User & Auth ─────────────────────────────

export type UserRole = "free" | "premium" | "admin" | "moderator";

export type UserProfile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  phone: string | null;
  onboarded: boolean;
  created_at: string;
  updated_at: string;
};

// ── Reports ─────────────────────────────────

export type ReportCategory = "phone_snatch" | "bike_theft" | "ebike_theft" | "attempted" | "suspicious";

export type ReportStatus = "active" | "resolved" | "verified" | "flagged";

export type TheftReport = {
  id: string;
  user_id: string;
  category: ReportCategory;
  description: string;
  latitude: number;
  longitude: number;
  obfuscated_latitude: number;
  obfuscated_longitude: number;
  occurred_at: string;
  reported_at: string;
  status: ReportStatus;
  device_type: string | null;
  police_report_id: string | null;
  image_urls: string[];
  upvotes: number;
};

export type CreateReportInput = {
  category: ReportCategory;
  description: string;
  latitude: number;
  longitude: number;
  occurred_at?: string;
  device_type?: string;
  image_urls?: string[];
};

// ── Alerts ──────────────────────────────────

export type AlertSeverity = "low" | "medium" | "high" | "critical";

export type AlertType = "new_report" | "hotspot" | "zone_risk_change" | "preventive";

export type Alert = {
  id: string;
  user_id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  related_report_id: string | null;
  read: boolean;
  created_at: string;
};

// ── Hotspots & Risk ─────────────────────────

export type HotspotLevel = "low" | "moderate" | "high" | "severe";

export type Hotspot = {
  id: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  level: HotspotLevel;
  report_count: number;
  last_incident_at: string;
  predicted_risk_score: number;
  expires_at: string;
  created_at: string;
};

export type RiskZone = {
  id: string;
  latitude: number;
  longitude: number;
  risk_score: number;
  level: HotspotLevel;
  time_slot: string; // e.g., "18:00-20:00"
  day_of_week: number; // 0=Sunday, 6=Saturday
};

// ── Subscriptions ───────────────────────────

export type SubscriptionTier = "free" | "premium_monthly" | "premium_yearly" | "pro_monthly" | "pro_yearly";

export type SubscriptionStatus = "active" | "canceled" | "past_due" | "trialing";

export type Subscription = {
  id: string;
  user_id: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  stripe_subscription_id: string | null;
  current_period_start: string;
  current_period_end: string;
  canceled_at: string | null;
  created_at: string;
};

// ── Watch Zones ─────────────────────────────

export type WatchZone = {
  id: string;
  user_id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  active: boolean;
  created_at: string;
};

// ── Moderation ──────────────────────────────

export type ReportFlagReason = "spam" | "misinformation" | "duplicate" | "inappropriate";

export type ModerationAction = {
  id: string;
  report_id: string;
  moderator_id: string;
  reason: ReportFlagReason;
  action: "approved" | "rejected" | "flagged";
  notes: string | null;
  created_at: string;
};

// ── Device Links (Find My integration) ──────

export type DevicePlatform = "ios" | "android";

export type DeviceLink = {
  id: string;
  user_id: string;
  platform: DevicePlatform;
  device_name: string;
  // Anonymized token — never store raw Find My credentials
  encrypted_token: string;
  last_synced_at: string | null;
  created_at: string;
};

// ── API Responses ───────────────────────────

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
};

export type PaginatedResponse<T> = ApiResponse<T[]> & {
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
};

// ── Map ─────────────────────────────────────

export type MapViewport = {
  latitude: number;
  longitude: number;
  zoom: number;
};

export type MapBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};
