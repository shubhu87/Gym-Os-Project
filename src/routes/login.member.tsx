import * as React from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/login/member")({
  head: () => ({
    meta: [
      { title: "Member sign in · GYM OS" },
      { name: "description", content: "Sign in to your GYM OS member portal." },
    ],
  }),
  component: MemberLogin,
});

function MemberLogin() {
  const { signIn, user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!authLoading && user?.role === "member") {
      navigate({ to: "/portal" });
    }
  }, [authLoading, navigate, user]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signIn({ email, password, role: "member" });
      navigate({ to: "/portal" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="GYM OS · Member portal"
      title={
        <>
          Train with <em className="text-accent not-italic">intention</em>.
        </>
      }
      subtitle="Book classes, track your check-ins, and manage your membership in one quiet place."
      footer={
        <>
          Studio staff?{" "}
          <Link to="/login/admin" className="text-foreground underline underline-offset-4">
            Open the operator dashboard
          </Link>
        </>
      }
      side={
        <div>
          <Sparkles className="h-7 w-7 text-accent mb-6" />
          <div className="font-display text-3xl leading-tight mb-4">
            Your studio, in your pocket.
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Reserve a spot in tomorrow's class, see your monthly streak, and pay your dues — without
            the noise.
          </p>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@email.com"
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
          Sign in to portal
          {!loading && <ArrowRight className="h-4 w-4" />}
        </Button>

        <div className="text-xs text-muted-foreground text-center">
          Use the credentials created by admin from the Members section.
        </div>
      </form>
    </AuthShell>
  );
}
