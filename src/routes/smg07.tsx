import * as React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import {
  isConfiguredSuperadminEmail,
  superadminEmail,
  superadminEmails,
} from "@/lib/firebase/config";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/smg07")({
  component: SecretSuperadminLogin,
});

function SecretSuperadminLogin() {
  const { signIn, user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = React.useState(superadminEmail ?? "");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!authLoading && user?.role === "superadmin") {
      navigate({ to: "/superadmin" });
    }
  }, [authLoading, navigate, user]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (superadminEmails.length > 0 && !isConfiguredSuperadminEmail(normalizedEmail)) {
      setError(`Use one of the configured superadmin emails: ${superadminEmails.join(", ")}`);
      return;
    }
    setLoading(true);
    try {
      await signIn({
        email: normalizedEmail,
        password,
        role: "superadmin",
        name: buildSuperadminName(normalizedEmail),
      });
      navigate({ to: "/superadmin" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Restricted route"
      title={
        <>
          Superadmin <em className="text-accent not-italic">access</em>.
        </>
      }
      subtitle="This route is intentionally hidden and accessible only via direct URL."
      side={
        <div>
          <ShieldCheck className="h-7 w-7 text-accent mb-6" />
          <div className="font-display text-3xl leading-tight mb-4">
            Provision gyms, subscriptions and admin capabilities.
          </div>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="super-email">Email</Label>
          <Input
            id="super-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {superadminEmail ? (
            <div className="text-xs text-muted-foreground">
              Configured superadmin email{superadminEmails.length > 1 ? "s" : ""}:{" "}
              {superadminEmails.join(", ")}
            </div>
          ) : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="super-password">Password</Label>
          <Input
            id="super-password"
            type="password"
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
          Sign in as superadmin
          {!loading && <ArrowRight className="h-4 w-4" />}
        </Button>
      </form>
    </AuthShell>
  );
}

function buildSuperadminName(email: string) {
  const localPart = email.split("@")[0]?.trim();
  if (!localPart) return "Superadmin";
  return localPart
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
