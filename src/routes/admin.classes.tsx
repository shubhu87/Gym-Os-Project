import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { adminGymResolutionErrorMessage, ensureOperationalGymId } from "@/lib/firebase/bootstrap";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { classesRepo, membersRepo, slotsRepo, trainersRepo } from "@/lib/firebase/repos";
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
import type { ClassRecord, TrainerProfile } from "@/lib/models/firestore";
import { formatINR } from "@/lib/india";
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

export const Route = createFileRoute("/admin/classes")({
  component: ClassesPage,
});

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function ClassesPage() {
  const { user, repairCurrentUserProfile } = useAuth();
  const { rows: trainers, setRows: setTrainers } = useCollectionData(trainersRepo);
  const { rows: classes, setRows: setClasses } = useCollectionData(classesRepo);
  const { rows: members, setRows: setMembers } = useCollectionData(membersRepo);
  const { rows: slots, setRows: setSlots } = useCollectionData(slotsRepo);
  const [openTrainer, setOpenTrainer] = React.useState(false);
  const [openClass, setOpenClass] = React.useState(false);
  const [confirmDel, setConfirmDel] = React.useState<TrainerProfile | null>(null);

  async function saveTrainer(form: FormData) {
    let gymId = user?.gymId?.trim();
    const name = String(form.get("name") || "").trim();
    const specialty = String(form.get("specialty") || "").trim();
    const email = String(form.get("email") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const salary = Number(form.get("salary") || 0);

    if (!name || !email) {
      toast.error("Trainer name and email are required");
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
    const next: TrainerProfile = {
      id: `T-${String(trainers.length + 1).padStart(2, "0")}`,
      gymId,
      name,
      specialty: specialty || "General Fitness",
      load: 0,
      rating: 5,
      email,
      phone,
      joinedAt: now.slice(0, 10),
      salary,
      paid: 0,
      initials: initialsOf(name),
      status: "active",
      createdAt: now,
      updatedAt: now,
    };

    setTrainers((prev) => [next, ...prev]);
    await trainersRepo.upsert(next);
    setOpenTrainer(false);
    toast.success("Trainer added");
  }

  async function saveClass(form: FormData) {
    let gymId = user?.gymId?.trim();
    const name = String(form.get("name") || "").trim();
    const trainerId = String(form.get("trainerId") || "").trim();
    const slotId = String(form.get("slotId") || "").trim();
    const startsAt = String(form.get("startsAt") || "").trim();
    const endsAt = String(form.get("endsAt") || "").trim();
    const capacity = Number(form.get("capacity") || 0);

    if (!name || !trainerId || !startsAt || !endsAt || capacity <= 0) {
      toast.error("Fill in class name, trainer, time, and capacity");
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
    const next: ClassRecord = {
      id: `C-${String(classes.length + 1).padStart(2, "0")}`,
      gymId,
      name,
      trainerId,
      slotId: slotId === "_none" ? undefined : slotId,
      capacity,
      booked: 0,
      status: "scheduled",
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      createdAt: now,
      updatedAt: now,
    };

    setClasses((prev) => [next, ...prev]);
    await classesRepo.upsert(next);
    setOpenClass(false);
    toast.success("Class added");
  }

  async function removeTrainer() {
    if (!confirmDel) return;

    const trainerId = confirmDel.id;
    const updatedAt = new Date().toISOString();
    const linkedMembers = members.filter((member) => member.trainerId === trainerId);
    const linkedClasses = classes.filter((item) => item.trainerId === trainerId);
    const linkedSlots = slots.filter((slot) => slot.trainerId === trainerId);

    setTrainers((prev) => prev.filter((item) => item.id !== trainerId));
    setMembers((prev) =>
      prev.map((member) =>
        member.trainerId === trainerId ? { ...member, trainerId: undefined, updatedAt } : member,
      ),
    );
    setClasses((prev) => prev.filter((item) => item.trainerId !== trainerId));
    setSlots((prev) =>
      prev.map((slot) => (slot.trainerId === trainerId ? { ...slot, trainerId: undefined } : slot)),
    );

    await Promise.all([
      trainersRepo.remove(trainerId),
      ...linkedMembers.map((member) =>
        membersRepo.upsert({ ...member, trainerId: undefined, updatedAt }),
      ),
      ...linkedClasses.map((item) => classesRepo.remove(item.id)),
      ...linkedSlots.map((slot) => slotsRepo.upsert({ ...slot, trainerId: undefined })),
    ]);

    toast.success(`${confirmDel.name} removed`);
    setConfirmDel(null);
  }

  return (
    <>
      <Topbar
        title="Trainers & Classes"
        subtitle="Schedule, capacity, and trainer load"
        action={
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => setOpenTrainer(true)}
            >
              <Plus className="h-4 w-4" /> New trainer
            </Button>
            <Button size="sm" className="gap-1.5 ml-1" onClick={() => setOpenClass(true)}>
              <Plus className="h-4 w-4" /> New class
            </Button>
          </div>
        }
      />
      <div className="px-6 lg:px-10 py-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-1 space-y-4">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Trainers
          </div>
          <div className="space-y-3">
            {trainers.map((trainer) => (
              <div
                key={trainer.id}
                className="rounded-xl border border-border bg-card p-4 flex items-center gap-4"
              >
                <div className="h-11 w-11 rounded-full bg-accent text-accent-foreground grid place-items-center text-sm font-medium">
                  {trainer.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium">{trainer.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{trainer.specialty}</div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {formatINR(trainer.salary)} monthly
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-xs font-medium">
                    <Star className="h-3 w-3 fill-warning text-warning" /> {trainer.rating}
                  </div>
                  <div className="text-[11px] text-muted-foreground">{trainer.load} sessions</div>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={() => setConfirmDel(trainer)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-2 space-y-4">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            This week's classes
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {classes.map((classItem) => {
              const fill = Math.round((classItem.booked / classItem.capacity) * 100);
              const full = fill >= 100;
              const trainer = trainers.find((item) => item.id === classItem.trainerId);
              return (
                <div
                  key={classItem.id}
                  className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-display text-lg leading-tight">{classItem.name}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {trainer?.name ?? classItem.trainerId}
                      </div>
                    </div>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${full ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success"}`}
                    >
                      {full ? "Full" : "Open"}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(classItem.startsAt).toLocaleString("en-IN")}
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between text-xs mb-1.5">
                      <span className="text-muted-foreground">Capacity</span>
                      <span className="font-medium">
                        {classItem.booked}/{classItem.capacity}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className={`h-full ${full ? "bg-destructive" : "bg-accent"}`}
                        style={{ width: `${Math.min(fill, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <Dialog open={openTrainer} onOpenChange={setOpenTrainer}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add trainer</DialogTitle>
            <DialogDescription>
              Create a trainer profile for classes, assignments, and payroll.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void saveTrainer(new FormData(e.currentTarget));
            }}
          >
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input name="name" required />
            </div>
            <div className="space-y-1.5">
              <Label>Specialty</Label>
              <Input name="specialty" placeholder="Strength, Yoga, HIIT..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input name="email" type="email" required />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input name="phone" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Monthly salary</Label>
              <Input name="salary" type="number" min={0} defaultValue={25000} />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpenTrainer(false)}>
                Cancel
              </Button>
              <Button type="submit">Add trainer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={openClass} onOpenChange={setOpenClass}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add class</DialogTitle>
            <DialogDescription>
              Schedule a class with trainer, timing, and capacity.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void saveClass(new FormData(e.currentTarget));
            }}
          >
            <div className="space-y-1.5">
              <Label>Class name</Label>
              <Input name="name" required />
            </div>
            <div className="space-y-1.5">
              <Label>Trainer</Label>
              <Select name="trainerId">
                <SelectTrigger>
                  <SelectValue placeholder="Select trainer" />
                </SelectTrigger>
                <SelectContent>
                  {trainers.map((trainer) => (
                    <SelectItem key={trainer.id} value={trainer.id}>
                      {trainer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Slot</Label>
              <Select name="slotId" defaultValue="_none">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">No linked slot</SelectItem>
                  {slots.map((slot) => (
                    <SelectItem key={slot.id} value={slot.id}>
                      {slot.day} {slot.start}-{slot.end} {slot.zone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Starts at</Label>
                <Input name="startsAt" type="datetime-local" required />
              </div>
              <div className="space-y-1.5">
                <Label>Ends at</Label>
                <Input name="endsAt" type="datetime-local" required />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Capacity</Label>
              <Input name="capacity" type="number" min={1} defaultValue={20} />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpenClass(false)}>
                Cancel
              </Button>
              <Button type="submit">Add class</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDel} onOpenChange={(value) => !value && setConfirmDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {confirmDel?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the trainer, unassigns linked members and slots, and deletes classes
              assigned to them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void removeTrainer()}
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
