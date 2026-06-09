import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* ── Experimental features ─────────────────── */

  /* ── Security headers via Vercel/edge ──────── */

  /* ── Image optimization ────────────────────── */
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com", // Google avatars
      },
    ],
  },

  /* ── Build & compilation ───────────────────── */
  typescript: {
    // Dangerously allow production builds to complete
    // even if there are type errors. Disable in CI.
    ignoreBuildErrors: false,
  },

  /* ── Bundle analysis (uncomment when needed) ─ */
  // productionBrowserSourceMaps: true,
};

export default nextConfig;
