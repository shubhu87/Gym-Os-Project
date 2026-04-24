import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { formatINR, formatISTDate } from "@/lib/india";
import { collection, onSnapshot } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/client";
import { collections } from "@/lib/firebase/collections";
import { isSystemSeedDoc } from "@/lib/firebase/systemDocs";
import type { PendingAdmin, FirestoreUser } from "@/lib/models/firestore";
import { StatCard } from "@/components/StatCard";
import { useFirebaseBackend } from "@/lib/firebase/config";

export const Route = createFileRoute("/superadmin/")({
  component: SuperadminHome,
});

function SuperadminHome() {
  const { provisionAdminProfile, user, signOut } = useAuth();
  const [gymName, setGymName] = React.useState("");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [subscriptionMonths, setSubscriptionMonths] = React.useState(12);
  const [subscriptionAmount, setSubscriptionAmount] = React.useState(29999);
  const [loading, setLoading] = React.useState(false);
  const [pendingAdmins, setPendingAdmins] = React.useState<PendingAdmin[]>([]);
  const [adminUsers, setAdminUsers] = React.useState<FirestoreUser[]>([]);
  const [membersCount, setMembersCount] = React.useState(0);
  const [invoicesCount, setInvoicesCount] = React.useState(0);

  React.useEffect(() => {
    if (!useFirebaseBackend) return;
    const db = getFirebaseDb();
    if (!db) return;
    const unsubPending = onSnapshot(collection(db, collections.pendingAdmins), (snap) => {
      setPendingAdmins(snap.docs.map((d) => d.data() as PendingAdmin));
    });
    const unsubUsers = onSnapshot(collection(db, collections.users), (snap) => {
      const users = snap.docs.map((d) => d.data() as FirestoreUser);
      setAdminUsers(users.filter((u) => u.role === "admin"));
    });
    const unsubMembers = onSnapshot(collection(db, collections.members), (snap) => {
      setMembersCount(snap.docs.filter((d) => !isSystemSeedDoc(d.data())).length);
    });
    const unsubInvoices = onSnapshot(collection(db, collections.invoices), (snap) => {
      setInvoicesCount(snap.docs.filter((d) => !isSystemSeedDoc(d.data())).length);
    });
    return () => {
      unsubPending();
      unsubUsers();
      unsubMembers();
      unsubInvoices();
    };
  }, []);

  async function onCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await provisionAdminProfile({
        gymName,
        name,
        email,
        password,
        subscriptionMonths,
        subscriptionAmount,
      });
      toast.success("Admin created — they can sign in now");
      setGymName("");
      setName("");
      setEmail("");
      setPassword("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create admin");
    } finally {
      setLoading(false);
    }
  }

  const activeClients = pendingAdmins.filter((c) => c.subscriptionActive).length;
  const totalRevenue = pendingAdmins.reduce((sum, c) => sum + (c.subscriptionAmount || 0), 0);
  const expiringSoon = pendingAdmins.filter((c) => {
    if (!c.subscriptionEndsAt) return false;
    const end = new Date(c.subscriptionEndsAt).getTime();
    const now = Date.now();
    const days = (end - now) / (1000 * 60 * 60 * 24);
    return days >= 0 && days <= 30;
  }).length;

  return (
    <>
      <Topbar
        title="Superadmin Control Center"
        subtitle="Create gym admins, monitor subscriptions, and track network performance"
        action={
          <Button variant="outline" size="sm" onClick={signOut}>
            Sign out
          </Button>
        }
      />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total clients"
            value={String(pendingAdmins.length)}
            hint="onboarded gyms"
            accent
          />
          <StatCard
            label="Active subscriptions"
            value={String(activeClients)}
            hint="currently active"
          />
          <StatCard
            label="Total revenue"
            value={formatINR(totalRevenue)}
            hint="across client subscriptions"
          />
          <StatCard label="Expiring in 30 days" value={String(expiringSoon)} hint="renewal risk" />
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Admin accounts live"
            value={String(adminUsers.length)}
            hint="role = admin"
          />
          <StatCard
            label="Members in network"
            value={String(membersCount)}
            hint="from Firestore members"
          />
          <StatCard
            label="Invoices in system"
            value={String(invoicesCount)}
            hint="billing records"
          />
          <StatCard
            label="Current user"
            value={user?.name ?? "Superadmin"}
            hint={user?.email ?? ""}
          />
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-xl">Create gym admin</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Creates a real Firebase login for the gym owner, plus billing metadata for your
              records.
            </p>
            <form className="mt-5 space-y-3" onSubmit={onCreateAdmin}>
              <div className="space-y-1.5">
                <Label htmlFor="gym-name">Gym name</Label>
                <Input
                  id="gym-name"
                  value={gymName}
                  onChange={(e) => setGymName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="client-name">Client name</Label>
                <Input
                  id="client-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="client-email">Admin email</Label>
                <Input
                  id="client-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="client-password">Temporary password</Label>
                <Input
                  id="client-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="client-months">Subscription months</Label>
                  <Input
                    id="client-months"
                    type="number"
                    min={1}
                    value={String(subscriptionMonths)}
                    onChange={(e) =>
                      setSubscriptionMonths(Math.max(1, Number(e.target.value) || 1))
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="client-amount">Subscription amount (INR)</Label>
                  <Input
                    id="client-amount"
                    type="number"
                    min={1}
                    value={String(subscriptionAmount)}
                    onChange={(e) =>
                      setSubscriptionAmount(Math.max(1, Number(e.target.value) || 1))
                    }
                    required
                  />
                </div>
              </div>
              <Button type="submit" size="sm" disabled={loading}>
                {loading ? "Creating..." : "Create admin account"}
              </Button>
            </form>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-xl">Clients analysis</h2>
            <div className="mt-4 rounded-xl border border-border overflow-hidden">
              <div className="grid grid-cols-6 gap-3 px-4 py-3 text-xs uppercase tracking-[0.12em] text-muted-foreground border-b border-border">
                <span>Gym</span>
                <span>Client</span>
                <span>Email</span>
                <span>Plan amount</span>
                <span>Ends</span>
                <span>Status</span>
              </div>
              <div className="max-h-[360px] overflow-y-auto">
                {pendingAdmins.length === 0 ? (
                  <div className="px-4 py-6 text-sm text-muted-foreground">
                    No clients provisioned yet.
                  </div>
                ) : (
                  pendingAdmins.map((client, idx) => (
                    <div
                      key={`${client.email}-${idx}`}
                      className="grid grid-cols-6 gap-3 px-4 py-3 text-sm border-b border-border last:border-b-0"
                    >
                      <span className="truncate">{client.gymName ?? "—"}</span>
                      <span className="font-medium">{client.name}</span>
                      <span className="truncate">{client.email}</span>
                      <span>{formatINR(client.subscriptionAmount ?? 0)}</span>
                      <span>
                        {client.subscriptionEndsAt ? formatISTDate(client.subscriptionEndsAt) : "—"}
                      </span>
                      <span className="capitalize">
                        {client.status ?? (client.subscriptionActive ? "active" : "pending")}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
