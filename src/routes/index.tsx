import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Dumbbell, ScanLine, Users, Receipt, Sparkles, TrendingUp, Building2, MessageSquare, CreditCard, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import heroImg from "@/assets/hero-gym.jpg";
import dashImg from "@/assets/dashboard-preview.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GYM OS — The Operating System for Modern Gyms" },
      { name: "description", content: "Manage members, billing, attendance, leads and WhatsApp automation in one platform. 7-day free trial." },
      { property: "og:title", content: "GYM OS — The Operating System for Modern Gyms" },
      { property: "og:description", content: "Run your gym on autopilot. Multi-branch, multi-trainer, multi-payment. 7-day free trial." },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Users, title: "Members & Plans", body: "Memberships, freezes, transfers, family plans, QR IDs and document vault — all built-in." },
  { icon: CreditCard, title: "Billing & Payments", body: "Invoices, partial payments, GST, refunds, and auto-renewal via Stripe, Razorpay or Cashfree." },
  { icon: QrCode, title: "Attendance", body: "QR check-in, RFID, peak-hour analytics and automatic renewal prompts at the door." },
  { icon: MessageSquare, title: "WhatsApp Automation", body: "Trigger reminders for expiry, dues, birthdays and win-back campaigns. Templates managed centrally." },
  { icon: TrendingUp, title: "Leads & CRM", body: "Capture from website, Meta and walk-ins. Funnel stages, follow-up tasks, lost-reason analytics." },
  { icon: Building2, title: "Multi-Branch", body: "Central owner dashboard, branch-level permissions, transfers and consolidated reporting." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background grain">
      <SiteHeader />
      <Hero />
      <FeatureGrid />
      <Stats />
      <CTA />
      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/70 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary-glow shadow-[0_0_20px_-4px_var(--primary)] transition-transform group-hover:scale-105">
            <Dumbbell className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <span className="font-display text-lg font-bold tracking-tight">GYM OS</span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm">
          <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">
            Features
          </a>
          <a href="#pricing" className="text-muted-foreground hover:text-foreground transition-colors">
            Pricing
          </a>
          <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">Customers</a>
          <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">Docs</a>
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link to="/login/admin"><Button variant="ghost" size="sm" className="hidden sm:inline-flex">Sign in</Button></Link>
          <Link to="/login/admin"><Button variant="hero" size="sm">Start free trial</Button></Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-40" />
      <div className="absolute inset-x-0 top-0 h-[600px] bg-[radial-gradient(ellipse_at_top,_var(--primary)_0%,_transparent_55%)] opacity-[0.18]" />

      <div className="container relative mx-auto px-6 pt-20 pb-32 md:pt-28">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-surface/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>7-day free trial · No credit card required</span>
          </div>

          <h1 className="mt-8 font-display text-5xl font-bold tracking-tight md:text-7xl">
            The operating system <br />
            for <span className="text-gradient-primary">modern gyms</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl">
            Members, billing, attendance, leads and WhatsApp automation —
            in one fast, beautiful platform built for multi-branch operators.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/login/admin">
              <Button variant="hero" size="xl">
                Start 7-day free trial
                <ArrowRight />
              </Button>
            </Link>
            <Button variant="outline" size="xl">Book a demo</Button>
          </div>

          <p className="mt-6 text-xs text-muted-foreground">
            Trusted by 1,200+ gyms across 14 countries
          </p>
        </div>

        {/* Hero visual */}
        <div className="relative mx-auto mt-20 max-w-6xl">
          <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 via-primary/10 to-primary/20 blur-3xl opacity-60 animate-pulse-glow" />
          <div className="relative overflow-hidden rounded-2xl border border-border/60 shadow-[0_30px_80px_-20px_oklch(0_0_0/0.7)]">
            <img
              src={heroImg}
              alt="Member checking in at a modern gym kiosk"
              width={1600}
              height={1200}
              className="w-full h-auto"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureGrid() {
  return (
    <section id="features" className="py-28">
      <div className="container mx-auto px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary mb-3">Everything you need</p>
          <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
            One platform. <span className="text-gradient-primary">Every workflow.</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Stop juggling spreadsheets, WhatsApp groups and three different apps.
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <div
              key={f.title}
              className="group relative overflow-hidden rounded-2xl border border-border/60 bg-surface p-7 transition-all hover:border-primary/40 hover:bg-surface-elevated hover:-translate-y-1"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                  <f.icon className="h-5 w-5" strokeWidth={2} />
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const stats = [
    { value: "1,200+", label: "Active gyms" },
    { value: "₹420M+", label: "Processed annually" },
    { value: "94%", label: "Average renewal rate" },
    { value: "14", label: "Countries served" },
  ];
  return (
    <section id="pricing" className="py-20 border-y border-border/40 bg-surface/30">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <div className="font-display text-4xl md:text-5xl font-bold text-gradient-primary">
                {s.value}
              </div>
              <div className="mt-2 text-sm text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="py-28">
      <div className="container mx-auto px-6">
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-surface to-surface-elevated p-12 md:p-20 text-center">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--primary)_0%,_transparent_60%)] opacity-15" />
          <div className="absolute inset-0 bg-grid opacity-30" />
          <div className="relative">
            <h2 className="font-display text-4xl md:text-6xl font-bold tracking-tight">
              Run your gym on <span className="text-gradient-primary">autopilot</span>
            </h2>
            <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto">
              Try every feature free for 7 days. Setup takes less than 10 minutes.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/login/admin">
                <Button variant="hero" size="xl">
                  Start free trial <ArrowRight />
                </Button>
              </Link>
              <Button variant="outline" size="xl">Talk to sales</Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-primary" /> 10-min setup</span>
              <span className="inline-flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5 text-primary" /> Bank-grade security</span>
              <span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5 text-primary" /> Works worldwide</span>
              <span className="inline-flex items-center gap-1.5"><MessageSquare className="h-3.5 w-3.5 text-primary" /> Live analytics</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border px-6 lg:px-10 py-6 text-xs text-muted-foreground flex items-center justify-between">
      <span>© GYM OS {new Date().getFullYear()}</span>
      <span>The Operating System for Modern Gyms</span>
    </footer>
  );
}
