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
import { members as seed, type Member } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/admin/members")({
  component: MembersPage,
});

const planTone: Record<string, string> = {
  Lite: "bg-secondary text-secondary-foreground",
  Standard: "bg-primary/10 text-primary",
  Elite: "bg-accent/15 text-accent",
};
const statusTone: Record<string, string> = {
  Active: "bg-success/10 text-success",
  Pending: "bg-warning/15 text-warning-foreground",
  Expired: "bg-destructive/10 text-destructive",
};

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
function plusYearISO() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}
function addMonthsISO(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}
function inferPlanFromAmount(amount: number): Member["plan"] {
  if (amount >= 130) return "Elite";
  if (amount >= 70) return "Standard";
  return "Lite";
}

function MembersPage() {
  const [list, setList] = React.useState<Member[]>(seed);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"All" | Member["status"]>("All");
  const [openForm, setOpenForm] = React.useState(false);
  const [editing, setEditing] = React.useState<Member | null>(null);
  const [confirmDel, setConfirmDel] = React.useState<Member | null>(null);
  const { upsertMemberAccount } = useAuth();

  const filtered = list.filter((m) => {
    const q = query.toLowerCase();
    const matchesText =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "All" || m.status === statusFilter;
    return matchesText && matchesStatus;
  });

  function openNew() {
    setEditing(null);
    setOpenForm(true);
  }
  function openEdit(m: Member) {
    setEditing(m);
    setOpenForm(true);
  }
  function handleSave(form: FormData) {
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const password = String(form.get("password") || "").trim();
    const months = Math.max(1, Number(form.get("months") || 1));
    const amount = Math.max(0, Number(form.get("amount") || 0));
    const plan = inferPlanFromAmount(amount);
    const status = String(form.get("status") || "Active") as Member["status"];
    if (!name || !email) {
      toast.error("Name and email are required");
      return;
    }
    if (editing) {
      if (password && password.length < 4) {
        toast.error("Password must be at least 4 characters");
        return;
      }
      setList((prev) =>
        prev.map((m) =>
          m.id === editing.id
            ? {
                ...m,
                name,
                email,
                phone,
                plan,
                status,
                renews: addMonthsISO(months),
                initials: initialsOf(name),
              }
            : m,
        ),
      );
      try {
        upsertMemberAccount({
          name,
          email,
          previousEmail: editing.email,
          password: password || undefined,
        });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to update member credentials");
        return;
      }
      toast.success("Member updated");
    } else {
      if (password.length < 4) {
        toast.error("Set a password of at least 4 characters");
        return;
      }
      const next: Member = {
        id: `M-${1100 + list.length}`,
        name,
        email,
        phone,
        plan,
        status,
        joined: todayISO(),
        renews: addMonthsISO(months),
        initials: initialsOf(name),
      };
      setList((prev) => [next, ...prev]);
      try {
        upsertMemberAccount({ name, email, password });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to create member login");
        return;
      }
      toast.success("Member added");
    }
    setOpenForm(false);
  }
  function handleDelete() {
    if (!confirmDel) return;
    setList((prev) => prev.filter((m) => m.id !== confirmDel.id));
    toast.success(`${confirmDel.name} removed`);
    setConfirmDel(null);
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
              placeholder="Search members…"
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
                  <th className="font-medium px-5 py-3">Plan</th>
                  <th className="font-medium px-5 py-3">Status</th>
                  <th className="font-medium px-5 py-3">Joined</th>
                  <th className="font-medium px-5 py-3">Renews</th>
                  <th className="font-medium px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr
                    key={m.id}
                    className="border-t border-border hover:bg-secondary/30 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-accent text-accent-foreground grid place-items-center text-xs font-medium">
                          {m.initials}
                        </div>
                        <div>
                          <div className="font-medium">{m.name}</div>
                          <div className="text-xs text-muted-foreground">{m.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground font-mono">{m.id}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={cn(
                          "text-xs px-2 py-0.5 rounded-full font-medium",
                          planTone[m.plan],
                        )}
                      >
                        {m.plan}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={cn(
                          "text-xs px-2 py-0.5 rounded-full font-medium",
                          statusTone[m.status],
                        )}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">{m.joined}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{m.renews}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => openEdit(m)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setConfirmDel(m)}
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
              handleSave(new FormData(e.currentTarget));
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
                placeholder={editing ? "Leave blank to keep current password" : "Set login password"}
                required={!editing}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="months" className="text-xs">
                  Months
                </Label>
                <Input id="months" name="months" type="number" min={1} defaultValue={12} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="amount" className="text-xs">
                  Amount
                </Label>
                <Input id="amount" name="amount" type="number" min={0} step="1" defaultValue={89} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Status</Label>
                <Select name="status" defaultValue={editing?.status ?? "Active"}>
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
              <div className="text-xs text-muted-foreground rounded-md border border-border px-3 py-2 self-end">
                Plan is auto-assigned from amount.
              </div>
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

      <AlertDialog open={!!confirmDel} onOpenChange={(v) => !v && setConfirmDel(null)}>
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
              onClick={handleDelete}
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
