/**
 * Supabase Database Types
 *
 * Auto-generated from schema migration: supabase/migrations/00001_initial_schema.sql
 * Regenerate with: npx supabase gen types typescript --linked > types/supabase.ts
 *
 * If you don't have the Supabase CLI linked, use this file as-is — it's hand-written
 * to match the migration exactly.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Partial<ProfileInsert>;
        Update: Partial<ProfileUpdate>;
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: ReportRow;
        Insert: Partial<ReportInsert>;
        Update: Partial<ReportUpdate>;
        Relationships: [
          {
            foreignKeyName: "reports_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      alerts: {
        Row: AlertRow;
        Insert: Partial<AlertInsert>;
        Update: Partial<AlertUpdate>;
        Relationships: [
          {
            foreignKeyName: "alerts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "alerts_related_report_id_fkey";
            columns: ["related_report_id"];
            isOneToOne: false;
            referencedRelation: "reports";
            referencedColumns: ["id"];
          },
        ];
      };
      hotspots: {
        Row: HotspotRow;
        Insert: Partial<HotspotInsert>;
        Update: Partial<HotspotUpdate>;
        Relationships: [];
      };
      subscriptions: {
        Row: SubscriptionRow;
        Insert: Partial<SubscriptionInsert>;
        Update: Partial<SubscriptionUpdate>;
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      watch_zones: {
        Row: WatchZoneRow;
        Insert: Partial<WatchZoneInsert>;
        Update: Partial<WatchZoneUpdate>;
        Relationships: [
          {
            foreignKeyName: "watch_zones_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      risk_scores: {
        Row: RiskScoreRow;
        Insert: Partial<RiskScoreInsert>;
        Update: Partial<RiskScoreUpdate>;
        Relationships: [];
      };
      push_subscriptions: {
        Row: PushSubscriptionRow;
        Insert: Partial<PushSubscriptionInsert>;
        Update: Partial<PushSubscriptionUpdate>;
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      set_updated_at: {
        Args: Record<string, never>;
        Returns: unknown;
      };
      handle_new_user: {
        Args: Record<string, never>;
        Returns: unknown;
      };
      update_hotspot_from_report: {
        Args: Record<string, never>;
        Returns: unknown;
      };
      get_unread_alert_count: {
        Args: { user_uuid: string };
        Returns: number;
      };
      mark_alert_read: {
        Args: { alert_uuid: string };
        Returns: unknown;
      };
      mark_all_alerts_read: {
        Args: Record<string, never>;
        Returns: number;
      };
      get_nearby_alerts: {
        Args: { user_lat: number; user_lng: number; radius_meters: number };
        Returns: unknown;
      };
    };
    Enums: {
      user_role: UserRole;
      report_category: ReportCategory;
      report_status: ReportStatus;
      alert_type: AlertType;
      alert_severity: AlertSeverity;
      hotspot_level: HotspotLevel;
      subscription_tier: SubscriptionTier;
      subscription_status: SubscriptionStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

// ── Enum Types ─────────────────────────────────────────────

export type UserRole = "free" | "premium" | "admin" | "moderator";
export type ReportCategory = "phone_snatch" | "bike_theft" | "ebike_theft" | "attempted" | "suspicious";
export type ReportStatus = "active" | "resolved" | "verified" | "flagged";
export type AlertType = "new_report" | "hotspot" | "zone_risk_change" | "preventive";
export type AlertSeverity = "low" | "medium" | "high" | "critical";
export type HotspotLevel = "low" | "moderate" | "high" | "severe";
export type SubscriptionTier = "free" | "premium_monthly" | "premium_yearly" | "pro_monthly" | "pro_yearly";
export type SubscriptionStatus = "active" | "canceled" | "past_due" | "trialing";

// ── Row Types (as stored in DB) ────────────────────────────

export interface ProfileRow {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  role: UserRole;
  onboarded: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReportRow {
  id: string;
  user_id: string;
  category: ReportCategory;
  description: string;
  /** Raw coordinates — only visible to owner & moderators */
  location: unknown; // GEOGRAPHY(Point, 4326)
  /** Obfuscated coordinates (±~100m) — visible to all */
  obfuscated_location: unknown; // GEOGRAPHY(Point, 4326)
  occurred_at: string;
  reported_at: string;
  status: ReportStatus;
  device_type: string | null;
  police_report_id: string | null;
  image_urls: string[];
  upvotes: number;
  created_at: string;
  updated_at: string;
}

export interface AlertRow {
  id: string;
  user_id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  location: unknown; // GEOGRAPHY(Point, 4326)
  radius_meters: number;
  related_report_id: string | null;
  read: boolean;
  created_at: string;
}

export interface HotspotRow {
  id: string;
  location: unknown; // GEOGRAPHY(Point, 4326)
  radius_meters: number;
  level: HotspotLevel;
  report_count: number;
  last_incident_at: string;
  predicted_risk_score: number;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionRow {
  id: string;
  user_id: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
  current_period_start: string;
  current_period_end: string;
  canceled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WatchZoneRow {
  id: string;
  user_id: string;
  name: string;
  location: unknown; // GEOGRAPHY(Point, 4326)
  radius_meters: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RiskScoreRow {
  id: string;
  location: unknown; // GEOGRAPHY(Point, 4326)
  risk_score: number;
  level: HotspotLevel;
  time_slot: string;
  day_of_week: number;
  calculated_at: string;
  updated_at: string;
}

export interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh_key: string;
  auth_key: string;
  user_agent: string | null;
  created_at: string;
  updated_at: string;
}

// ── Insert Types (what you can pass to .insert()) ──────────

export interface ProfileInsert {
  id: string;
  full_name?: string | null;
  avatar_url?: string | null;
  phone?: string | null;
  role?: UserRole;
  onboarded?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ReportInsert {
  id?: string;
  user_id: string;
  category: ReportCategory;
  description: string;
  location: unknown;
  obfuscated_location: unknown;
  occurred_at: string;
  reported_at?: string;
  status?: ReportStatus;
  device_type?: string | null;
  police_report_id?: string | null;
  image_urls?: string[];
  upvotes?: number;
  created_at?: string;
  updated_at?: string;
}

export interface AlertInsert {
  id?: string;
  user_id: string;
  type: AlertType;
  severity?: AlertSeverity;
  title: string;
  message: string;
  location: unknown;
  radius_meters?: number;
  related_report_id?: string | null;
  read?: boolean;
  created_at?: string;
}

export interface HotspotInsert {
  id?: string;
  location: unknown;
  radius_meters?: number;
  level?: HotspotLevel;
  report_count?: number;
  last_incident_at: string;
  predicted_risk_score?: number;
  expires_at: string;
  created_at?: string;
  updated_at?: string;
}

export interface SubscriptionInsert {
  id?: string;
  user_id: string;
  tier?: SubscriptionTier;
  status?: SubscriptionStatus;
  stripe_subscription_id?: string | null;
  stripe_customer_id?: string | null;
  current_period_start?: string;
  current_period_end?: string;
  canceled_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface WatchZoneInsert {
  id?: string;
  user_id: string;
  name: string;
  location: unknown;
  radius_meters?: number;
  active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface RiskScoreInsert {
  id?: string;
  location: unknown;
  risk_score: number;
  level: HotspotLevel;
  time_slot: string;
  day_of_week: number;
  calculated_at?: string;
  updated_at?: string;
}

export interface PushSubscriptionInsert {
  id?: string;
  user_id?: string;
  endpoint: string;
  p256dh_key: string;
  auth_key: string;
  user_agent?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PushSubscriptionUpdate {
  endpoint?: string;
  p256dh_key?: string;
  auth_key?: string;
  user_agent?: string | null;
  updated_at?: string;
}

// ── Update Types (what you can pass to .update()) ──────────

export interface ProfileUpdate {
  full_name?: string | null;
  avatar_url?: string | null;
  phone?: string | null;
  role?: UserRole;
  onboarded?: boolean;
  updated_at?: string;
}

export interface ReportUpdate {
  category?: ReportCategory;
  description?: string;
  location?: unknown;
  obfuscated_location?: unknown;
  occurred_at?: string;
  status?: ReportStatus;
  device_type?: string | null;
  police_report_id?: string | null;
  image_urls?: string[];
  upvotes?: number;
  updated_at?: string;
}

export interface AlertUpdate {
  type?: AlertType;
  severity?: AlertSeverity;
  title?: string;
  message?: string;
  location?: unknown;
  radius_meters?: number;
  related_report_id?: string | null;
  read?: boolean;
}

export interface HotspotUpdate {
  location?: unknown;
  radius_meters?: number;
  level?: HotspotLevel;
  report_count?: number;
  last_incident_at?: string;
  predicted_risk_score?: number;
  expires_at?: string;
  updated_at?: string;
}

export interface SubscriptionUpdate {
  tier?: SubscriptionTier;
  status?: SubscriptionStatus;
  stripe_subscription_id?: string | null;
  stripe_customer_id?: string | null;
  current_period_start?: string;
  current_period_end?: string;
  canceled_at?: string | null;
  updated_at?: string;
}

export interface WatchZoneUpdate {
  name?: string;
  location?: unknown;
  radius_meters?: number;
  active?: boolean;
  updated_at?: string;
}

export interface RiskScoreUpdate {
  location?: unknown;
  risk_score?: number;
  level?: HotspotLevel;
  time_slot?: string;
  day_of_week?: number;
  updated_at?: string;
}

// ── Helper types for Supabase queries ──────────────────────

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
