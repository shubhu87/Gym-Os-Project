import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { Plus, Mail, Phone, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { adminGymResolutionErrorMessage, ensureOperationalGymId } from "@/lib/firebase/bootstrap";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { staffRepo } from "@/lib/firebase/repos";
import { formatINR } from "@/lib/india";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { GymStaff, StaffRole } from "@/lib/models/firestore";

export const Route = createFileRoute("/admin/staff")({
  component: StaffPage,
});

const roleTone: Record<StaffRole, string> = {
  manager: "bg-primary/10 text-primary",
  front_desk: "bg-accent/15 text-accent",
  trainer: "bg-success/10 text-success",
  nutritionist: "bg-warning/15 text-warning-foreground",
  cleaner: "bg-secondary text-secondary-foreground",
  sales: "bg-accent/20 text-accent",
  owner: "bg-primary/15 text-primary",
  other: "bg-secondary text-secondary-foreground",
};

const roleLabel: Record<StaffRole, string> = {
  manager: "Manager",
  front_desk: "Front Desk",
  trainer: "Trainer",
  nutritionist: "Nutritionist",
  cleaner: "Cleaner",
  sales: "Sales",
  owner: "Owner",
  other: "Other",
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

function StaffPage() {
  const { user, repairCurrentUserProfile } = useAuth();
  const { rows: staff, setRows: setStaff } = useCollectionData(staffRepo);
  const [openForm, setOpenForm] = React.useState(false);
  const [viewing, setViewing] = React.useState<GymStaff | null>(null);
  const [editing, setEditing] = React.useState<GymStaff | null>(null);
  const [confirmDel, setConfirmDel] = React.useState<GymStaff | null>(null);
  const totalPayroll = staff.reduce((sum, member) => sum + member.salary, 0);

  async function saveStaff(form: FormData) {
    let gymId = user?.gymId?.trim();
    const name = String(form.get("name") || "").trim();
    const role = String(form.get("role") || editing?.role || "front_desk") as StaffRole;
    const email = String(form.get("email") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const shift = String(form.get("shift") || "").trim();
    const salary = Number(form.get("salary") || 0);

    if (!name || !email) {
      toast.error("Staff name and email are required");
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

    const now = new Date().toISOString();

    if (editing) {
      const next: GymStaff = {
        ...editing,
        name,
        role,
        email,
        phone,
        shift: shift || "Morning",
        salary,
        initials: initialsOf(name),
        updatedAt: now,
      };

      setStaff((prev) => prev.map((item) => (item.id === next.id ? next : item)));
      await staffRepo.upsert(next);
      toast.success("Staff updated");
    } else {
      const id = `S-${String(staff.length + 1).padStart(2, "0")}`;
      const next: GymStaff = {
        id,
        gymId,
        staffCode: id,
        name,
        role,
        email,
        phone,
        shift: shift || "Morning",
        salary,
        initials: initialsOf(name),
        status: "active",
        joinedAt: now.slice(0, 10),
        salaryType: "monthly",
        createdAt: now,
        updatedAt: now,
      };

      setStaff((prev) => [next, ...prev]);
      await staffRepo.upsert(next);
      toast.success("Staff added");
    }

    setEditing(null);
    setOpenForm(false);
  }

  async function removeStaff() {
    if (!confirmDel) return;
    setStaff((prev) => prev.filter((item) => item.id !== confirmDel.id));
    await staffRepo.remove(confirmDel.id);
    toast.success(`${confirmDel.name} removed`);
    setConfirmDel(null);
  }

  return (
    <>
      <Topbar
        title="Staff"
        subtitle={`${staff.length} active · ${formatINR(totalPayroll)} monthly payroll`}
        action={
          <Button
            size="sm"
            className="gap-1.5 ml-1"
            onClick={() => {
              setEditing(null);
              setOpenForm(true);
            }}
          >
            <Plus className="h-4 w-4" /> New staff
          </Button>
        }
      />
      <div className="px-6 lg:px-10 py-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {staff.map((member) => (
          <article key={member.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <div className="h-12 w-12 rounded-full bg-accent text-accent-foreground grid place-items-center text-sm font-medium">
                {member.initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-display text-lg leading-tight">{member.name}</div>
                <span
                  className={cn(
                    "text-[11px] mt-1 inline-block px-2 py-0.5 rounded-full font-medium",
                    roleTone[member.role] ?? roleTone.other,
                  )}
                >
                  {roleLabel[member.role] ?? member.role}
                </span>
              </div>
            </div>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="h-3.5 w-3.5" />{" "}
                <span className="text-foreground">{member.email}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-3.5 w-3.5" />{" "}
                <span className="text-foreground">{member.phone}</span>
              </div>
            </dl>
            <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-muted-foreground">Shift</div>
                <div className="font-medium mt-0.5">{member.shift}</div>
              </div>
              <div className="text-right">
                <div className="text-muted-foreground">Salary</div>
                <div className="font-display text-base mt-0.5">{formatINR(member.salary)}</div>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => setViewing(member)}
              >
                View
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditing(member);
                  setOpenForm(true);
                }}
              >
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={() => setConfirmDel(member)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </article>
        ))}
      </div>

      <Dialog
        open={openForm}
        onOpenChange={(value) => {
          setOpenForm(value);
          if (!value) setEditing(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              {editing ? "Edit staff" : "Add staff"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the staff profile details below."
                : "Create a staff profile for operations, payroll, and shift tracking."}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void saveStaff(new FormData(e.currentTarget));
            }}
          >
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input name="name" defaultValue={editing?.name} required />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select name="role" defaultValue={editing?.role ?? "front_desk"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(roleLabel).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input name="email" type="email" defaultValue={editing?.email} required />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input name="phone" defaultValue={editing?.phone} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Shift</Label>
                <Input name="shift" defaultValue={editing?.shift ?? "Morning"} />
              </div>
              <div className="space-y-1.5">
                <Label>Monthly salary</Label>
                <Input
                  name="salary"
                  type="number"
                  min={0}
                  defaultValue={editing?.salary ?? 18000}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setEditing(null);
                  setOpenForm(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit">{editing ? "Save changes" : "Add staff"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewing} onOpenChange={(value) => !value && setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{viewing?.name}</DialogTitle>
            <DialogDescription>Staff profile details and payroll snapshot.</DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="h-12 w-12 rounded-full bg-accent text-accent-foreground grid place-items-center text-sm font-medium">
                  {viewing.initials}
                </div>
                <div>
                  <div className="font-medium">{roleLabel[viewing.role] ?? viewing.role}</div>
                  <div className="text-sm text-muted-foreground">{viewing.staffCode}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-muted-foreground">Email</div>
                  <div>{viewing.email}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Phone</div>
                  <div>{viewing.phone || "Not set"}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Shift</div>
                  <div>{viewing.shift}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Salary</div>
                  <div>{formatINR(viewing.salary)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Joined</div>
                  <div>{viewing.joinedAt}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Status</div>
                  <div className="capitalize">{viewing.status}</div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setViewing(null)}>
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setEditing(viewing);
                    setViewing(null);
                    setOpenForm(true);
                  }}
                >
                  Edit staff
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDel} onOpenChange={(value) => !value && setConfirmDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {confirmDel?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the staff member from the directory.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void removeStaff()}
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
