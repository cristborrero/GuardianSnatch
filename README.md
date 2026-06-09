<div align="center">
  <img src="public/icon-512.png" alt="GuardianSnatch Logo" width="120" height="120" />
  <h1 align="true">GuardianSnatch</h1>
  <p><strong>Community-Powered Theft Prevention for London</strong></p>

  <p>
    <a href="#features">Features</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#architecture">Architecture</a> •
    <a href="#deployment">Deployment</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16.2-000000?logo=next.js" alt="Next.js 16.2" />
    <img src="https://img.shields.io/badge/Supabase-FF4438?logo=supabase" alt="Supabase" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Stripe-008CDD?logo=stripe" alt="Stripe" />
    <img src="https://img.shields.io/badge/Base_UI-7C3AED?logo=radix-ui" alt="Base UI" />
    <img src="https://img.shields.io/badge/Leaflet-199900?logo=leaflet" alt="Leaflet" />
  </p>
</div>

---

GuardianSnatch is a **London-focused** community platform that empowers residents and businesses to prevent theft through real-time alerts, collaborative watch zones, and AI-powered risk predictions. Built with **Next.js 16**, **Supabase**, and **Base UI** for a fast, accessible, and delightful experience.

## Features

### 🔍 Real-Time Theft Alerts
- Live report submissions with location, category, and description.
- Push notifications for alerts in your watch zones.
- Supabase Realtime subscriptions for instant updates.

### 🗺️ Interactive Map
- London-centric map powered by **Leaflet** with custom tile layers.
- Heatmap visualizations of theft hotspots.
- Marker clustering for dense alert areas.
- Draggable pins for precise report location.
- AI-driven risk prediction overlay.

### 👥 Community Watch Zones
- Create and manage personal watch zones (home, work, commute).
- Receive notifications when incidents occur nearby.
- Collaborative community zones for neighbourhoods and estates.

### 🤖 AI-Powered Risk Analysis
- On-device and server-side AI risk assessment for reported items.
- Predictive risk overlay showing high-theft areas and times.
- Smart alert prioritization based on proximity and severity.

### 👤 User Features
- Email-based authentication via Supabase.
- Personal dashboard with activity feed and statistics.
- User profiles with contribution tracking.
- Leaderboard of top community contributors.

### 💳 Subscription Tiers
- **Free**: Basic alerts and map access.
- **Pro** (Stripe): Unlimited watch zones, AI predictions, PDF reports, priority support.
- Stripe integration with webhook handling for subscription lifecycle.

### 📱 PWA Support
- Installable as a Progressive Web App.
- Offline-capable service worker.
- Push notification support.

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Framework** | [Next.js 16.2](https://nextjs.org/) (App Router) |
| **Language** | [TypeScript](https://www.typescriptlang.org/) |
| **Auth & Database** | [Supabase](https://supabase.com/) (PostgreSQL + Row Level Security) |
| **UI Components** | [Base UI](https://base-ui.com/) by MUI |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) |
| **Maps** | [Leaflet](https://leafletjs.com/) + [React Leaflet](https://react-leaflet.js.org/) |
| **Payments** | [Stripe](https://stripe.com/) |
| **PDF Generation** | [jsPDF](https://github.com/parallax/jsPDF) |
| **Push Notifications** | [Web Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) |
| **Package Manager** | [pnpm](https://pnpm.io/) |

## Architecture

```
src/
├── app/                    # Next.js App Router pages
│   ├── (auth)/            # Login, registration, callback
│   ├── (dashboard)/       # Dashboard pages (protected)
│   ├── api/               # API routes (Stripe webhook, push)
│   └── pricing/           # Public pricing page
├── actions/               # Server Actions (reports, Stripe, AI)
├── components/
│   ├── layout/            # Navbar, Footer, Sidebar, Providers
│   ├── map/               # Leaflet map layers & controls
│   ├── ui/                # Base UI primitives (Button, Card, etc.)
│   ├── reports/           # Report filters, PDF generator
│   ├── alerts/            # Alert badges, filters, items
│   └── subscription/      # Plan badge, upgrade gate
├── hooks/                 # Custom React hooks (alerts, reports, subscriptions)
├── lib/                   # Utilities, rate limiter, Stripe, AI prompts
├── supabase/
│   └── migrations/        # PostgreSQL schema migrations
└── types/                 # TypeScript type definitions
```

### Key Patterns

- **Server Actions** for data mutations (reports, subscriptions, AI analysis).
- **Row-Level Security (RLS)** on Supabase for data isolation.
- **Strict TDD** workflow enforced via Spec-Driven Development (SDD).
- **Rate limiting** on report submissions and AI requests.

## Getting Started

### Prerequisites

- **Node.js** ≥ 20.x
- **pnpm** (enable via `corepack enable pnpm`)
- **Supabase** project (local or hosted)
- **Stripe** account (for subscription features)

> **Note:** On Windows (win32/x64), Turbopack may not be available. Use the `--webpack` flag if you encounter SWC errors.

### 1. Clone & Install

```bash
git clone https://github.com/cristborrero/GuardianSnatch.git
cd GuardianSnatch
pnpm install
```

### 2. Environment Variables

Create a `.env.local` file in the root:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_pk
STRIPE_SECRET_KEY=your_stripe_sk
STRIPE_WEBHOOK_SECRET=your_webhook_secret

# Subscription Price IDs (from Stripe Dashboard)
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_xxx
```

### 3. Run Database Migrations

Apply the Supabase migrations from `supabase/migrations/`:
- `00001_initial_schema.sql` — Core tables (profiles, reports, watch zones)
- `00002_alerts_system.sql` — Alerts and notifications
- `00003_stripe_subscriptions.sql` — Subscription management
- `00004_rate_limiting.sql` — Rate limiting infrastructure

### 4. Start Development

```bash
npm run dev -- --webpack
# or
pnpm dev -- --webpack
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Deployment

### Vercel (Recommended)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/cristborrero/GuardianSnatch)

1. Push to GitHub.
2. Import the repo on [Vercel](https://vercel.com/).
3. Add all environment variables from `.env.local`.
4. Deploy — the platform auto-detects Next.js.

### Environment Variables on Vercel

Ensure all `NEXT_PUBLIC_*` variables are set in your Vercel project settings. The Stripe webhook endpoint URL will be your production URL + `/api/stripe/webhook`.

## Contributing

1. Fork the repository.
2. Create a feature branch (`git checkout -b feat/amazing-feature`).
3. Commit your changes (`git commit -m "feat: add amazing feature"`).
4. Push to the branch (`git push origin feat/amazing-feature`).
5. Open a Pull Request.

We follow **conventional commits** and **Spec-Driven Development** (SDD) for all changes.

## License

This project is **proprietary software**. All rights reserved. Unauthorized copying, distribution, or use is prohibited.

---

<div align="center">
  <sub>Built with ❤️ for London communities. Stay safe, look out for each other.</sub>
</div>
