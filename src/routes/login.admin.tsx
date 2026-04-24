import * as React from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/login/admin")({
  head: () => ({
    meta: [
      { title: "Admin sign in · GYM OS" },
      { name: "description", content: "Sign in to the GYM OS operations dashboard." },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const { signIn, user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!authLoading && (user?.role === "admin" || user?.role === "superadmin")) {
      navigate({ to: "/admin" });
    }
  }, [authLoading, navigate, user]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signIn({ email, password, role: "admin" });
      navigate({ to: "/admin" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="GYM OS · Operations"
      title={
        <>
          Welcome back, <em className="text-accent not-italic">operator</em>.
        </>
      }
      subtitle="Sign in to manage members, classes, check-ins, and billing across your gym."
      footer={
        <>
          New to GYM OS?{" "}
          <Link to="/login/admin" className="text-foreground underline underline-offset-4">
            Start free trial
          </Link>
        </>
      }
      side={
        <div>
          <ShieldCheck className="h-7 w-7 text-accent mb-6" />
          <div className="font-display text-3xl leading-tight mb-4">
            One powerful platform for every part of your gym.
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Members, billing, attendance, leads and WhatsApp automation. Built for ambitious
            operators.
          </p>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@gym.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <button type="button" className="text-xs text-muted-foreground hover:text-foreground">
              Forgot?
            </button>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error ? (
          <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">
            {error}
          </div>
        ) : null}

        <Button type="submit" size="lg" className="w-full gap-2" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Sign in to dashboard
          {!loading && <ArrowRight className="h-4 w-4" />}
        </Button>

        <Link to="/login/member" className="block">
          <Button type="button" variant="outline" size="lg" className="w-full">
            Go to member login
          </Button>
        </Link>

        <div className="text-xs text-muted-foreground text-center">Fast secure login for gym admins.</div>
      </form>
    </AuthShell>
  );
}
