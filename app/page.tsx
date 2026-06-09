import Link from "next/link";
import {
  Shield,
  MapPin,
  Bell,
  Zap,
  Users,
  BrainCircuit,
  Smartphone,
  Bike,
  ChevronRight,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function HomePage() {
  return (
    <>
      {/* ── Hero Section ─────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-background via-background to-muted/30">
        {/* Background decoration */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute -top-40 right-0 h-[500px] w-[500px] rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute -bottom-40 left-0 h-[400px] w-[400px] rounded-full bg-primary/5 blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl px-4 pb-16 pt-20 sm:px-6 sm:pb-24 sm:pt-32 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            {/* Beta badge */}
            <Badge
              variant="outline"
              className="mb-6 border-primary/20 bg-primary/5 px-4 py-1.5 text-sm text-primary"
            >
              <Zap className="mr-1.5 h-3.5 w-3.5" />
              Beta — Join the waitlist
            </Badge>

            {/* Headline */}
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
              Real-time theft alerts
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                powered by community.
              </span>
            </h1>

            {/* Tagline */}
            <p className="mt-6 text-lg leading-8 text-muted-foreground sm:text-xl">
              <span lang="es" className="italic">
                &ldquo;Protege lo tuyo. Protegemos la ciudad.&rdquo;
              </span>
              <br />
              Join thousands of Londoners protecting each other from phone
              snatching and bike theft.
            </p>

            {/* CTA Buttons */}
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/register">
                <Button size="lg" className="w-full sm:w-auto">
                  Join the Waitlist
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="#how-it-works">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto"
                >
                  <Shield className="mr-2 h-4 w-4" />
                  See How It Works
                </Button>
              </Link>
            </div>

            {/* Social proof */}
            <div className="mt-12 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <div className="flex -space-x-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-medium"
                  >
                    {String.fromCharCode(64 + i)}
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">500+</span>{" "}
                people on the waitlist &middot; Launching in London{" "}
                <span className="font-semibold">Q3 2026</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Bar ────────────────────────────── */}
      <section className="border-y border-border/40 bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {[
              { value: "2,847", label: "Phone snatches (Jan '26)" },
              { value: "1,203", label: "Bike thefts (Jan '26)" },
              { value: "64%", label: "Increase YoY" },
              { value: "12min", label: "Avg police response" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-2xl font-bold text-destructive sm:text-3xl">
                  {stat.value}
                </p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Source: Metropolitan Police Crime Data (London, Jan 2026)
          </p>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────── */}
      <section id="how-it-works" className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              How GuardianSnatch Works
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              From report to protection in seconds. Here&apos;s how the
              community keeps each other safe.
            </p>
          </div>

          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <div key={step.title} className="relative text-center">
                {/* Step number */}
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
                  {index + 1}
                </div>
                <step.icon className="mx-auto mt-4 h-8 w-8 text-primary" />
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────── */}
      <section className="bg-muted/30 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need to stay safe
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Real-time intel, AI predictions, and community vigilance — all in
              one app.
            </p>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card
                key={feature.title}
                className="border-border/50 transition-all hover:border-primary/30 hover:shadow-md"
              >
                <CardContent className="p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="mt-4 font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── Coverage ─────────────────────────────── */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Starting in London, scaling nationwide
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              London has the highest rate of phone snatching in the UK. We&apos;re
              starting where it&apos;s needed most.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {coverage.map((area) => (
              <div
                key={area.name}
                className="rounded-xl border border-border/50 p-6"
              >
                <Badge
                  variant={
                    area.status === "active" ? "default" : "secondary"
                  }
                  className="mb-3"
                >
                  {area.status === "active" ? "🔴 Active" : "🟡 Coming Soon"}
                </Badge>
                <h3 className="font-semibold">{area.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {area.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing Preview ───────────────────────── */}
      <section className="bg-muted/30 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Free to start. Premium when you need more.
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Everyone deserves to be safe. Our basic tier is always free.
            </p>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2">
            {/* Free Tier */}
            <Card className="border-border/50">
              <CardContent className="p-8">
                <h3 className="text-lg font-semibold">Free</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Basic community protection
                </p>
                <p className="mt-4 text-3xl font-bold">
                  £0
                  <span className="text-base font-normal text-muted-foreground">
                    /mo
                  </span>
                </p>
                <ul className="mt-6 space-y-3 text-sm">
                  {freeFeatures.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Shield className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/register">
                  <Button className="mt-8 w-full" variant="outline">
                    Join Waitlist — Free
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Premium Tier */}
            <Card className="relative border-primary/30 bg-gradient-to-b from-primary/5 to-background">
              <Badge className="absolute -top-3 right-6 bg-primary text-primary-foreground">
                Coming Soon
              </Badge>
              <CardContent className="p-8">
                <h3 className="text-lg font-semibold">Premium</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Advanced AI protection & alerts
                </p>
                <p className="mt-4 text-3xl font-bold">
                  £4.99
                  <span className="text-base font-normal text-muted-foreground">
                    /mo
                  </span>
                </p>
                <ul className="mt-6 space-y-3 text-sm">
                  {premiumFeatures.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Star className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/register">
                  <Button className="mt-8 w-full">
                    Join Waitlist
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ── Final CTA ────────────────────────────── */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-background px-6 py-16 text-center sm:px-16">
            <div className="absolute inset-0 -z-10">
              <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-primary/10 blur-3xl" />
              <div className="absolute -bottom-20 -left-20 h-60 w-60 rounded-full bg-primary/10 blur-3xl" />
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to protect your city?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              Join hundreds of Londoners already on the waitlist. We&apos;ll
              notify you the moment we launch.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/register">
                <Button size="lg" className="w-full sm:w-auto">
                  Join the Waitlist
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

// ── Data ──────────────────────────────────────

const steps = [
  {
    icon: Smartphone,
    title: "Report in 10 seconds",
    description:
      "Saw a snatch or theft? Tap, describe, and pin it on the map. Anonymous by default.",
  },
  {
    icon: MapPin,
    title: "Live heat map",
    description:
      "See theft hotspots in real-time. Know which streets to avoid before you walk.",
  },
  {
    icon: Bell,
    title: "Instant alerts",
    description:
      "Get notified when a theft happens near you. Stay vigilant, stay safe.",
  },
  {
    icon: Users,
    title: "Community-powered",
    description:
      "The more people report, the smarter the system gets. We protect each other.",
  },
];

const features = [
  {
    icon: MapPin,
    title: "Live Theft Map",
    description:
      "Real-time map of reported incidents near you. Filter by phone snatch, bike theft, or suspicious activity.",
  },
  {
    icon: BrainCircuit,
    title: "AI Risk Scoring",
    description:
      "Our ML models predict theft hotspots based on time, location, weather, and historical patterns.",
  },
  {
    icon: Bell,
    title: "Smart Alerts",
    description:
      "Set watch zones and get notified instantly when a theft is reported in your area.",
  },
  {
    icon: Bike,
    title: "Bike & E-Bike Focus",
    description:
      "Dedicated reporting for bike and e-bike theft. Track serial numbers and get recovery alerts.",
  },
  {
    icon: Shield,
    title: "Find My Integration",
    description:
      "Link your Apple Find My or Google Find My Device. Enable community recovery alerts.",
  },
  {
    icon: Smartphone,
    title: "PWA & Mobile First",
    description:
      "Works in your browser. No app store needed. Full offline support for the tube.",
  },
];

const coverage = [
  {
    name: "Central London",
    status: "active" as const,
    description:
      "Westminster, Camden, Islington, Hackney — the highest snatch zones.",
  },
  {
    name: "Greater London",
    status: "active" as const,
    description:
      "Expanding to all 32 boroughs. South and East London coming next.",
  },
  {
    name: "UK Cities",
    status: "coming" as const,
    description:
      "Manchester, Birmingham, Liverpool, Glasgow — planned for 2027.",
  },
];

const freeFeatures = [
  "Report thefts and suspicious activity",
  "View live theft map",
  "Receive alerts in your area",
  "Set 3 watch zones",
  "Community forum access",
];

const premiumFeatures = [
  "AI-predicted risk scores & hotspot forecasts",
  "Unlimited watch zones",
  "Find My device linking & recovery alerts",
  "Priority police report integration",
  "Weekly safety reports for your area",
  "Ad-free experience & early access features",
];
