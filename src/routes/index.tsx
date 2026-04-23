import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  ChevronRight,
  CirclePlay,
  Clock3,
  CreditCard,
  Dumbbell,
  Building2,
  MessageSquare,
  QrCode,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import heroImg from "@/assets/hero-dashboard.png";
import { planDurationLabel, type Plan, usePlans } from "@/lib/plansStore";
import { formatINR } from "@/lib/india";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GYM OS — The Operating System for Modern Gyms" },
      {
        name: "description",
        content:
          "Manage members, billing, attendance, leads and WhatsApp automation in one platform. 7-day free trial.",
      },
      { property: "og:title", content: "GYM OS — The Operating System for Modern Gyms" },
      {
        property: "og:description",
        content:
          "Run your gym on autopilot. Multi-branch, multi-trainer, multi-payment. 7-day free trial.",
      },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: Users,
    title: "Members & Plans",
    body: "Memberships, freezes, transfers, family plans, QR IDs and document vault — all built-in.",
  },
  {
    icon: CreditCard,
    title: "Billing & Payments",
    body: "Invoices, partial payments, GST, refunds, and auto-renewal via Stripe, Razorpay or Cashfree.",
  },
  {
    icon: QrCode,
    title: "Attendance",
    body: "QR check-in, RFID, peak-hour analytics and automatic renewal prompts at the door.",
  },
  {
    icon: MessageSquare,
    title: "WhatsApp Automation",
    body: "Trigger reminders for expiry, dues, birthdays and win-back campaigns. Templates managed centrally.",
  },
  {
    icon: TrendingUp,
    title: "Leads & CRM",
    body: "Capture from website, Meta and walk-ins. Funnel stages, follow-up tasks, lost-reason analytics.",
  },
  {
    icon: Building2,
    title: "Multi-Branch",
    body: "Central owner dashboard, branch-level permissions, transfers and consolidated reporting.",
  },
];

const quickValue = [
  { icon: Clock3, title: "10-min setup", body: "Go live quickly with guided onboarding." },
  { icon: BellRing, title: "Automation ready", body: "Reminders and updates run on autopilot." },
  { icon: BarChart3, title: "Clear analytics", body: "Track revenue, attendance, and retention." },
];

function Landing() {
  const { plans } = usePlans();

  return (
    <div className="landing-surface min-h-screen grain">
      <SiteHeader />
      <Hero />
      <QuickValue />
      <FeatureGrid />
      <Pricing plans={plans} />
      <Stats />
      <CTA />
      <SiteFooter />
    </div>
  );
}

function Pricing({
  plans,
}: {
  plans: Plan[];
}) {
  return (
    <section id="pricing" className="py-20 scroll-mt-24">
      <div className="container mx-auto px-6">
        <div className="max-w-2xl mx-auto text-center">
          <p className="mb-3 text-sm font-semibold text-primary">Pricing</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight">
            Choose the right plan
          </h2>
          <p className="mt-4 text-muted-foreground">
            Flexible plans for every stage of your gym journey.
          </p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className="rounded-2xl border border-border/70 bg-card p-6 shadow-[var(--shadow-soft)]"
            >
              <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                {plan.id}
              </div>
              <h3 className="mt-2 font-display text-2xl">{plan.name}</h3>
              <div className="mt-3 font-display text-3xl">{formatINR(plan.price)}</div>
              <div className="text-xs text-muted-foreground">/ {planDurationLabel(plan)}</div>
              <p className="mt-3 text-sm text-muted-foreground">{plan.description}</p>
              <ul className="mt-4 space-y-1.5 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link to="/contact" className="block mt-5">
                <Button variant="outline" className="w-full">
                  Contact us
                </Button>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function openSalesEmail(subject: string) {
  const query = new URLSearchParams({
    subject,
    body: "Hi team, I'd like to know more about GYM OS.",
  });
  window.location.href = `mailto:sales@gymos.app?${query.toString()}`;
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto flex min-h-16 items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <Link to="/" className="flex items-center gap-2 group tap-animate">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary-glow shadow-[0_0_20px_-4px_var(--primary)] transition-transform group-hover:scale-105">
            <Dumbbell className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <span className="font-display text-lg font-bold tracking-tight">GYM OS</span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm">
          <a
            href="#features"
            className="tap-animate text-muted-foreground hover:text-foreground transition-colors"
          >
            Features
          </a>
          <a
            href="#pricing"
            className="tap-animate text-muted-foreground hover:text-foreground transition-colors"
          >
            Pricing
          </a>
          <a
            href="#customers"
            className="tap-animate text-muted-foreground hover:text-foreground transition-colors"
          >
            Customers
          </a>
          <a
            href="#docs"
            className="tap-animate text-muted-foreground hover:text-foreground transition-colors"
          >
            Docs
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <Link to="/login/member">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex tap-animate">
              Member sign in
            </Button>
          </Link>
          <Link to="/login/admin">
            <Button variant="ghost" size="sm" className="hidden lg:inline-flex tap-animate">
              Admin sign in
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden scroll-mt-24" id="home">
      <div className="landing-grid absolute inset-0 opacity-60" />
      <div className="absolute inset-x-0 top-0 h-[600px] bg-[radial-gradient(ellipse_at_top,_var(--primary)_0%,_transparent_55%)] opacity-[0.18]" />

      <div className="container relative mx-auto grid gap-10 px-6 pb-20 pt-16 md:grid-cols-2 md:items-center md:pt-24">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-surface/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>7-day free trial · No credit card required</span>
          </div>

          <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
            The operating system for modern gyms
          </h1>

          <p className="mt-5 text-base text-muted-foreground sm:text-lg">
            Manage members, billing, attendance, classes, and communication from one clean dashboard
            built for single and multi-branch fitness teams.
          </p>

          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <Link to="/login/admin">
              <Button variant="hero" size="xl" className="tap-animate">
                Start free trial
                <ArrowRight />
              </Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline" size="xl" className="tap-animate">
                <CirclePlay className="h-4 w-4" />
                Contact us
              </Button>
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-border/70 bg-card/80 px-3 py-2">
              <div className="font-semibold text-foreground">1,200+ gyms</div>
              <div className="text-xs text-muted-foreground">using GYM OS daily</div>
            </div>
            <div className="rounded-lg border border-border/70 bg-card/80 px-3 py-2">
              <div className="font-semibold text-foreground">94% retention</div>
              <div className="text-xs text-muted-foreground">average across customers</div>
            </div>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-2xl md:justify-self-end">
          <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 via-primary/10 to-primary/20 blur-3xl opacity-60 animate-pulse-glow" />
          <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_30px_80px_-20px_oklch(0_0_0/0.45)]">
            <img
              src={heroImg}
              alt="Member checking in at a modern gym kiosk"
              width={1600}
              height={1200}
              className="w-full h-auto"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/90 to-transparent p-4">
              <div className="rounded-lg border border-border/70 bg-background/80 px-3 py-2 text-xs text-foreground backdrop-blur">
                Live check-ins + billing insights in one screen
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function QuickValue() {
  return (
    <section className="pb-8">
      <div className="container mx-auto px-6">
        <div className="grid gap-3 sm:grid-cols-3">
          {quickValue.map((item) => (
            <article
              key={item.title}
              className="rounded-xl border border-border/70 bg-card px-4 py-4 shadow-[var(--shadow-soft)]"
            >
              <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <item.icon className="h-4 w-4" />
              </div>
              <h3 className="font-semibold text-foreground">{item.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{item.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureGrid() {
  return (
    <section id="features" className="py-20 scroll-mt-24">
      <div className="container mx-auto px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-3 text-sm font-semibold text-primary">Everything you need</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground md:text-5xl">
            One platform. Every workflow.
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Stop juggling spreadsheets, WhatsApp groups and three different apps.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-7 shadow-[var(--shadow-soft)] transition-all hover:-translate-y-1 hover:border-primary/40"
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
    <section
      id="customers"
      className="py-16 border-y border-border/40 bg-gradient-to-b from-background/10 to-surface/70 scroll-mt-24"
    >
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-2 gap-4 text-center md:grid-cols-4 md:gap-6 scroll-mt-24">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-border/70 bg-card px-4 py-5">
              <div className="font-display text-3xl font-bold text-foreground md:text-4xl">
                {s.value}
              </div>
              <div className="mt-1.5 text-sm text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="py-20">
      <div className="container mx-auto px-6">
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-card p-8 text-center shadow-[var(--shadow-elegant)] md:p-12">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--primary)_0%,_transparent_65%)] opacity-10" />
          <div className="relative mx-auto max-w-3xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground md:text-5xl">
              Run your gym on autopilot
            </h2>
            <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto">
              Try every feature free for 7 days. Setup takes less than 10 minutes.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/login/admin">
                <Button variant="hero" size="xl" className="tap-animate">
                  Start free trial <ArrowRight />
                </Button>
              </Link>
              <Button
                variant="outline"
                size="xl"
                className="tap-animate"
                onClick={() => openSalesEmail("Talk to sales")}
              >
                Talk to sales
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background px-3 py-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> 10-min setup
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background px-3 py-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-primary" /> Bank-grade security
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background px-3 py-1.5">
                <Building2 className="h-3.5 w-3.5 text-primary" /> Works worldwide
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background px-3 py-1.5">
                <CreditCard className="h-3.5 w-3.5 text-primary" /> Payments + invoicing
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer
      id="docs"
      className="border-t border-border px-6 py-6 text-xs text-muted-foreground lg:px-10"
    >
      <div className="container mx-auto flex flex-col items-center justify-between gap-3 sm:flex-row">
        <span>© GYM OS {new Date().getFullYear()}</span>
        <a
          href="mailto:sales@gymos.app"
          className="tap-animate inline-flex items-center gap-1.5 text-foreground hover:text-primary"
        >
          Contact sales <ChevronRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </footer>
  );
}
