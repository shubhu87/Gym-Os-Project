import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
import { Plus, Filter, Search, Trash2, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { adminGymResolutionErrorMessage, ensureOperationalGymId } from "@/lib/firebase/bootstrap";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { membersRepo } from "@/lib/firebase/repos";
import type { GymMember } from "@/lib/models/firestore";
import type { Member, MemberStatus } from "@/lib/entities";
import { useInvoices } from "@/lib/invoicesStore";
import { formatINR } from "@/lib/india";
import { usePlans } from "@/lib/plansStore";

export const Route = createFileRoute("/admin/members")({
  component: MembersPage,
});

const statusTone: Record<string, string> = {
  Active: "bg-success/10 text-success",
  Pending: "bg-warning/15 text-warning-foreground",
  Expired: "bg-destructive/10 text-destructive",
};

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function addMonthsISO(months: number) {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date.toISOString().slice(0, 10);
}

function toUiMember(member: GymMember): Member {
  return {
    id: member.id,
    name: member.name,
    email: member.email,
    phone: member.phone,
    plan: "Lite",
    billingAmount: member.billingAmount ?? 0,
    status:
      member.status === "active" ? "Active" : member.status === "expired" ? "Expired" : "Pending",
    joined: member.joinedAt,
    renews: member.renewsAt ?? member.joinedAt,
    initials: member.initials,
    trainerId: member.trainerId,
  };
}

function MembersPage() {
  const { user, upsertMemberAccount, deleteMemberAccountData, repairCurrentUserProfile } =
    useAuth();
  const { rows, setRows } = useCollectionData(membersRepo);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"All" | Member["status"]>("All");
  const [openForm, setOpenForm] = React.useState(false);
  const [editing, setEditing] = React.useState<Member | null>(null);
  const [confirmDel, setConfirmDel] = React.useState<Member | null>(null);
  const [selectedPlanId, setSelectedPlanId] = React.useState("custom");
  const [selectedStatus, setSelectedStatus] = React.useState<MemberStatus>("Active");
  const { syncMemberInvoice, removeMemberBillingRecords } = useInvoices();
  const { plans } = usePlans();
  const list = React.useMemo(() => rows.map(toUiMember), [rows]);

  React.useEffect(() => {
    if (!openForm) return;
    const current = rows.find((item) => item.id === editing?.id);
    setSelectedPlanId(current?.planId ?? "custom");
    setSelectedStatus(editing?.status ?? "Active");
  }, [editing?.id, editing?.status, openForm, rows]);

  const filtered = list.filter((member) => {
    const normalized = query.toLowerCase();
    const matchesText =
      !normalized ||
      member.name.toLowerCase().includes(normalized) ||
      member.email.toLowerCase().includes(normalized) ||
      member.id.toLowerCase().includes(normalized);
    const matchesStatus = statusFilter === "All" || member.status === statusFilter;
    return matchesText && matchesStatus;
  });

  function openNew() {
    setEditing(null);
    setOpenForm(true);
  }

  function openEdit(member: Member) {
    setEditing(member);
    setOpenForm(true);
  }

  async function handleSave(form: FormData) {
    let gymId = user?.gymId?.trim();
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const password = String(form.get("password") || "").trim();
    const billingAmount = Number(form.get("billingAmount") || 0);
    const planId = String(form.get("planId") || "custom");
    const status = String(form.get("status") || "Active") as MemberStatus;
    const selectedPlan = plans.find((plan) => plan.id === planId);

    if (!name || !email) {
      toast.error("Name and email are required");
      return;
    }
    if (!gymId) {
      const repaired = await repairCurrentUserProfile("admin").catch(() => null);
      gymId = repaired?.gymId?.trim();
    }
    if (!gymId) {
      gymId =
        (await ensureOperationalGymId({
          uid: user?.id,
          email: user?.email,
          name: user?.name,
          role: "admin",
        }).catch(() => undefined)) || undefined;
    }
    if (!gymId) {
      toast.error(adminGymResolutionErrorMessage);
      return;
    }
    if (billingAmount < 0) {
      toast.error("Amount paid must be zero or more");
      return;
    }

    if (editing) {
      if (password && password.length < 4) {
        toast.error("Password must be at least 4 characters");
        return;
      }

      const existing = rows.find((item) => item.id === editing.id);
      if (!existing) {
        toast.error("Member record not found");
        return;
      }

      const next: GymMember = {
        ...existing,
        gymId: existing.gymId || gymId,
        name,
        email,
        phone,
        billingAmount,
        planId: selectedPlan?.id,
        planName: selectedPlan?.name ?? "Custom billing",
        status: status === "Active" ? "active" : status === "Expired" ? "expired" : "trial",
        renewsAt: existing.renewsAt ?? existing.joinedAt ?? addMonthsISO(1),
        initials: initialsOf(name),
        updatedAt: new Date().toISOString(),
      };

      try {
        const userId = await upsertMemberAccount({
          userId: next.userId,
          name,
          email,
          previousEmail: editing.email,
          password: password || undefined,
          gymId: next.gymId,
        });
        const persisted = { ...next, userId: userId ?? next.userId };
        setRows((prev) => prev.map((item) => (item.id === editing.id ? persisted : item)));
        await membersRepo.upsert(persisted);
        await syncMemberInvoice(persisted);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to update member");
        return;
      }

      toast.success("Member updated");
    } else {
      if (password.length < 4) {
        toast.error("Set a password of at least 4 characters");
        return;
      }

      const now = new Date().toISOString();
      const renewsAt = addMonthsISO(1);
      const next: GymMember = {
        id: `M-${Date.now()}`,
        gymId,
        name,
        email,
        phone,
        memberCode: `M-${Date.now()}`,
        billingAmount,
        planId: selectedPlan?.id,
        planName: selectedPlan?.name ?? "Custom billing",
        status: status === "Active" ? "active" : status === "Expired" ? "expired" : "trial",
        joined: todayISO(),
        renews: renewsAt,
        joinedAt: todayISO(),
        renewsAt,
        initials: initialsOf(name),
        createdAt: now,
        updatedAt: now,
      };

      try {
        const userId = await upsertMemberAccount({ name, email, password, gymId });
        const persisted = { ...next, userId };
        setRows((prev) => [persisted, ...prev]);
        await membersRepo.upsert(persisted);
        await syncMemberInvoice(persisted);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to create member");
        return;
      }

      toast.success("Member added");
    }

    setOpenForm(false);
  }

  async function handleDelete() {
    if (!confirmDel) return;
    const member = rows.find((item) => item.id === confirmDel.id);
    try {
      setRows((prev) => prev.filter((item) => item.id !== confirmDel.id));
      await membersRepo.remove(member ?? confirmDel.id);
      await removeMemberBillingRecords({ memberId: confirmDel.id, userId: member?.userId });
      await deleteMemberAccountData({
        userId: member?.userId,
        email: confirmDel.email,
      });
      toast.success(`${confirmDel.name} removed`);
      setConfirmDel(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to remove member");
    }
  }

  return (
    <>
      <Topbar
        title="Members"
        subtitle={`${list.length.toLocaleString()} members`}
        action={
          <Button size="sm" className="gap-1.5 ml-1" onClick={openNew}>
            <Plus className="h-4 w-4" /> New member
          </Button>
        }
      />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search members..."
              className="pl-9 bg-card"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() =>
              setStatusFilter((prev) =>
                prev === "All"
                  ? "Active"
                  : prev === "Active"
                    ? "Pending"
                    : prev === "Pending"
                      ? "Expired"
                      : "All",
              )
            }
          >
            <Filter className="h-4 w-4" /> {statusFilter === "All" ? "Filters" : statusFilter}
          </Button>
        </div>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/40 text-muted-foreground">
                <tr className="text-left">
                  <th className="font-medium px-5 py-3">Member</th>
                  <th className="font-medium px-5 py-3">ID</th>
                  <th className="font-medium px-5 py-3">Billing</th>
                  <th className="font-medium px-5 py-3">Status</th>
                  <th className="font-medium px-5 py-3">Joined</th>
                  <th className="font-medium px-5 py-3">Renews</th>
                  <th className="font-medium px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((member) => (
                  <tr
                    key={member.id}
                    className="border-t border-border hover:bg-secondary/30 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-accent text-accent-foreground grid place-items-center text-xs font-medium">
                          {member.initials}
                        </div>
                        <div>
                          <div className="font-medium">{member.name}</div>
                          <div className="text-xs text-muted-foreground">{member.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground font-mono">{member.id}</td>
                    <td className="px-5 py-3.5 font-medium">{formatINR(member.billingAmount)}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={cn(
                          "text-xs px-2 py-0.5 rounded-full font-medium",
                          statusTone[member.status],
                        )}
                      >
                        {member.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">{member.joined}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{member.renews}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => openEdit(member)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setConfirmDel(member)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center text-sm text-muted-foreground"
                    >
                      No members match "{query}"
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Dialog open={openForm} onOpenChange={setOpenForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              {editing ? "Edit member" : "New member"}
            </DialogTitle>
            <DialogDescription>
              {editing ? "Update member details below." : "Add a member to your gym."}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSave(new FormData(e.currentTarget));
            }}
            className="space-y-3"
          >
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs">
                Full name
              </Label>
              <Input id="name" name="name" defaultValue={editing?.name} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs">
                  Email
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={editing?.email}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs">
                  Phone
                </Label>
                <Input id="phone" name="phone" defaultValue={editing?.phone} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs">
                {editing ? "Member password (optional reset)" : "Member password"}
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder={
                  editing ? "Leave blank to keep current password" : "Set login password"
                }
                required={!editing}
              />
            </div>
            <input type="hidden" name="planId" value={selectedPlanId} />
            <input type="hidden" name="status" value={selectedStatus} />
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Plan</Label>
                <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="custom">Custom billing</SelectItem>
                    {plans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="billingAmount" className="text-xs">
                  Amount paid
                </Label>
                <Input
                  id="billingAmount"
                  name="billingAmount"
                  type="number"
                  min={0}
                  defaultValue={editing?.billingAmount ?? 0}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Status</Label>
                <Select
                  value={selectedStatus}
                  onValueChange={(value) => setSelectedStatus(value as MemberStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Expired">Expired</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="text-xs text-muted-foreground rounded-md border border-border px-3 py-2">
              Member billing and invoices will stay synced automatically from this amount.
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="ghost" onClick={() => setOpenForm(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? "Save changes" : "Add member"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDel} onOpenChange={(value) => !value && setConfirmDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {confirmDel?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the member from the directory. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleDelete()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
