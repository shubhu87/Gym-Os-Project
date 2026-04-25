import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { collection, onSnapshot } from "firebase/firestore";
import { Topbar } from "@/components/Topbar";
import { StatCard } from "@/components/StatCard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { getFirebaseDb } from "@/lib/firebase/client";
import { collections } from "@/lib/firebase/collections";
import { useFirebaseBackend } from "@/lib/firebase/config";
import { isSystemSeedDoc } from "@/lib/firebase/systemDocs";
import { formatINR, formatISTDate } from "@/lib/india";
import type { FirestoreUser, PendingAdmin } from "@/lib/models/firestore";
import { toast } from "sonner";

export const Route = createFileRoute("/superadmin/")({
  component: SuperadminHome,
});

type ManagedAdminRow = {
  uid?: string;
  name: string;
  email: string;
  gymId?: string;
  gymName?: string;
  accountStatus?: FirestoreUser["status"];
  clientStatus?: PendingAdmin["status"];
  subscriptionActive: boolean;
  subscriptionAmount: number;
  subscriptionEndsAt?: string;
};

function SuperadminHome() {
  const { provisionAdminProfile, revokeAdminAccess, sendAdminPasswordReset, user, signOut } =
    useAuth();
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
  const [busyAction, setBusyAction] = React.useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = React.useState<ManagedAdminRow | null>(null);

  React.useEffect(() => {
    if (!useFirebaseBackend) return;
    const db = getFirebaseDb();
    if (!db) return;

    const unsubPending = onSnapshot(collection(db, collections.pendingAdmins), (snap) => {
      setPendingAdmins(snap.docs.map((doc) => doc.data() as PendingAdmin));
    });
    const unsubUsers = onSnapshot(collection(db, collections.users), (snap) => {
      setAdminUsers(snap.docs.map((doc) => doc.data() as FirestoreUser));
    });
    const unsubMembers = onSnapshot(collection(db, collections.members), (snap) => {
      setMembersCount(snap.docs.filter((doc) => !isSystemSeedDoc(doc.data())).length);
    });
    const unsubInvoices = onSnapshot(collection(db, collections.invoices), (snap) => {
      setInvoicesCount(snap.docs.filter((doc) => !isSystemSeedDoc(doc.data())).length);
    });

    return () => {
      unsubPending();
      unsubUsers();
      unsubMembers();
      unsubInvoices();
    };
  }, []);

  async function onCreateAdmin(event: React.FormEvent) {
    event.preventDefault();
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
      toast.success("Admin created - they can sign in now");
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

  const activePendingAdmins = React.useMemo(
    () => pendingAdmins.filter((client) => client.status !== "removed"),
    [pendingAdmins],
  );

  const activeAdminUsers = React.useMemo(
    () =>
      adminUsers.filter(
        (candidate) => candidate.role === "admin" && (candidate.status ?? "active") === "active",
      ),
    [adminUsers],
  );

  const managedAdmins = React.useMemo(() => {
    const pendingByEmail = new Map(
      activePendingAdmins.map((client) => [normalizeManagedAdminEmail(client.email), client]),
    );

    const rows: ManagedAdminRow[] = activeAdminUsers.map((admin) => {
      const emailKey = normalizeManagedAdminEmail(admin.email);
      const pending = pendingByEmail.get(emailKey);
      pendingByEmail.delete(emailKey);

      return {
        uid: admin.uid,
        name: admin.name,
        email: admin.email,
        gymId: admin.gymId,
        gymName: pending?.gymName ?? admin.gymName ?? admin.gymId,
        accountStatus: admin.status,
        clientStatus: pending?.status,
        subscriptionActive: pending?.subscriptionActive ?? false,
        subscriptionAmount: pending?.subscriptionAmount ?? 0,
        subscriptionEndsAt: pending?.subscriptionEndsAt,
      };
    });

    pendingByEmail.forEach((pending) => {
      rows.push({
        uid: pending.uid,
        name: pending.name,
        email: pending.email,
        gymId: pending.gymId,
        gymName: pending.gymName ?? pending.gymId,
        clientStatus: pending.status,
        subscriptionActive: pending.subscriptionActive,
        subscriptionAmount: pending.subscriptionAmount ?? 0,
        subscriptionEndsAt: pending.subscriptionEndsAt,
      });
    });

    return rows.sort((left, right) => left.name.localeCompare(right.name));
  }, [activeAdminUsers, activePendingAdmins]);

  const activeClients = activePendingAdmins.filter((client) => client.subscriptionActive).length;
  const totalRevenue = activePendingAdmins.reduce(
    (sum, client) => sum + (client.subscriptionAmount || 0),
    0,
  );
  const expiringSoon = activePendingAdmins.filter((client) => {
    if (!client.subscriptionActive || !client.subscriptionEndsAt) return false;
    const end = new Date(client.subscriptionEndsAt).getTime();
    const now = Date.now();
    const days = (end - now) / (1000 * 60 * 60 * 24);
    return days >= 0 && days <= 30;
  }).length;

  async function onSendPasswordReset(admin: ManagedAdminRow) {
    const actionKey = `reset:${admin.email}`;
    setBusyAction(actionKey);
    try {
      await sendAdminPasswordReset({ email: admin.email });
      toast.success(
        useFirebaseBackend
          ? `Password reset email sent to ${admin.email}`
          : "Admin password reset action completed.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reset admin password");
    } finally {
      setBusyAction(null);
    }
  }

  async function onRemoveAdmin() {
    if (!removeTarget) return;
    const actionKey = `remove:${removeTarget.email}`;
    setBusyAction(actionKey);
    try {
      await revokeAdminAccess({
        uid: removeTarget.uid,
        email: removeTarget.email,
        gymId: removeTarget.gymId,
      });
      toast.success(`${removeTarget.name} was removed from admin access`);
      setRemoveTarget(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove admin");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <>
      <Topbar
        title="Superadmin Control Center"
        subtitle="Create gym admins, manage access, and track network performance"
        action={
          <Button variant="outline" size="sm" onClick={signOut}>
            Sign out
          </Button>
        }
      />
      <div className="space-y-6 px-6 py-8 lg:px-10">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total clients"
            value={String(activePendingAdmins.length)}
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
            value={String(activeAdminUsers.length)}
            hint="active admin access"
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
                  onChange={(event) => setGymName(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="client-name">Client name</Label>
                <Input
                  id="client-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="client-email">Admin email</Label>
                <Input
                  id="client-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="client-password">Temporary password</Label>
                <Input
                  id="client-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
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
                    onChange={(event) =>
                      setSubscriptionMonths(Math.max(1, Number(event.target.value) || 1))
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
                    onChange={(event) =>
                      setSubscriptionAmount(Math.max(1, Number(event.target.value) || 1))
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
            <h2 className="font-display text-xl">Admin management</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Reset passwords by sending a Firebase reset email, or remove an admin to revoke
              their GymOS access.
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-border">
              <div className="grid grid-cols-[1.15fr_1fr_1.35fr_.9fr_.9fr_.8fr_1.45fr] gap-3 border-b border-border px-4 py-3 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                <span>Gym</span>
                <span>Admin</span>
                <span>Email</span>
                <span>Plan amount</span>
                <span>Ends</span>
                <span>Status</span>
                <span>Actions</span>
              </div>
              <div className="max-h-[360px] overflow-y-auto">
                {managedAdmins.length === 0 ? (
                  <div className="px-4 py-6 text-sm text-muted-foreground">
                    No active admins provisioned yet.
                  </div>
                ) : (
                  managedAdmins.map((admin) => {
                    const resetActionKey = `reset:${admin.email}`;
                    const rowStatus =
                      admin.clientStatus ??
                      (admin.subscriptionActive ? "active" : admin.accountStatus ?? "inactive");

                    return (
                      <div
                        key={admin.uid ?? admin.email}
                        className="grid grid-cols-[1.15fr_1fr_1.35fr_.9fr_.9fr_.8fr_1.45fr] gap-3 border-b border-border px-4 py-3 text-sm last:border-b-0"
                      >
                        <span className="truncate">{admin.gymName ?? admin.gymId ?? "-"}</span>
                        <span className="font-medium">{admin.name}</span>
                        <span className="truncate">{admin.email}</span>
                        <span>{formatINR(admin.subscriptionAmount ?? 0)}</span>
                        <span>
                          {admin.subscriptionEndsAt ? formatISTDate(admin.subscriptionEndsAt) : "-"}
                        </span>
                        <span className="capitalize">{rowStatus}</span>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyAction !== null}
                            onClick={() => void onSendPasswordReset(admin)}
                          >
                            {busyAction === resetActionKey ? "Sending..." : "Reset password"}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={busyAction !== null}
                            onClick={() => setRemoveTarget(admin)}
                          >
                            Remove admin
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Removed admins are blocked from signing into the admin portal. Password reset sends a
              standard Firebase email to the admin address.
            </p>
          </section>
        </div>
      </div>

      <AlertDialog open={!!removeTarget} onOpenChange={(open) => !open && setRemoveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove admin access?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget
                ? `${removeTarget.name} will lose GymOS admin access for ${removeTarget.gymName ?? removeTarget.gymId ?? removeTarget.email}.`
                : "This action revokes the selected admin access."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busyAction !== null}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={busyAction !== null}
              onClick={() => void onRemoveAdmin()}
            >
              {removeTarget && busyAction === `remove:${removeTarget.email}`
                ? "Removing..."
                : "Remove admin"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function normalizeManagedAdminEmail(email: string) {
  return email.trim().toLowerCase();
}
