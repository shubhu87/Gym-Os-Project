import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { slotsRepo, trainersRepo } from "@/lib/firebase/repos";
import type { Slot } from "@/lib/entities";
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

export const Route = createFileRoute("/admin/slots")({
  component: SlotsPage,
});

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function SlotsPage() {
  const { rows: slots, setRows: setSlots } = useCollectionData(slotsRepo);
  const { rows: trainers } = useCollectionData(trainersRepo);
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Slot | null>(null);

  async function saveSlot(form: FormData) {
    const day = String(form.get("day") || "Mon") as Slot["day"];
    const start = String(form.get("start") || "").trim();
    const end = String(form.get("end") || "").trim();
    const zone = String(form.get("zone") || "Floor A") as Slot["zone"];
    const capacity = Number(form.get("capacity") || 0);
    const booked = Number(form.get("booked") || 0);
    const trainerId = String(form.get("trainerId") || "");

    const next: Slot = {
      id: editing?.id ?? `SL-${String(slots.length + 1).padStart(2, "0")}`,
      day,
      start,
      end,
      zone,
      capacity,
      booked,
      trainerId: trainerId === "_none" ? undefined : trainerId,
    };

    setSlots((prev) => {
      const exists = prev.some((item) => item.id === next.id);
      return exists ? prev.map((item) => (item.id === next.id ? next : item)) : [...prev, next];
    });
    await slotsRepo.upsert(next);
    setOpen(false);
    setEditing(null);
    toast.success(editing ? "Slot updated" : "Slot added");
  }

  async function removeSlot() {
    if (!editing) return;
    setSlots((prev) => prev.filter((item) => item.id !== editing.id));
    await slotsRepo.remove(editing.id);
    setOpen(false);
    setEditing(null);
    toast.success("Slot removed");
  }

  return (
    <>
      <Topbar
        title="Slot management"
        subtitle="Time-boxed capacity across the floor, studio and pool"
        action={
          <Button
            size="sm"
            className="gap-1.5 ml-1"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New slot
          </Button>
        }
      />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {days.map((day) => {
            const daySlots = slots.filter((s) => s.day === day);
            return (
              <div key={day} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="px-3 py-2 border-b border-border bg-secondary/40 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  {day}
                </div>
                <ul className="divide-y divide-border min-h-[120px]">
                  {daySlots.length === 0 && (
                    <li className="px-3 py-6 text-center text-[11px] text-muted-foreground">—</li>
                  )}
                  {daySlots.map((s) => {
                    const fill = (s.booked / Math.max(1, s.capacity)) * 100;
                    const trainer = trainers.find((t) => t.id === s.trainerId);
                    return (
                      <li
                        key={s.id}
                        className="px-3 py-2.5 hover:bg-secondary/30 cursor-pointer"
                        onClick={() => {
                          setEditing(s);
                          setOpen(true);
                        }}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono">{s.start}</span>
                          <span className="text-muted-foreground">{s.zone}</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5 truncate">
                          {trainer?.name ?? "Open floor"}
                        </div>
                        <div className="mt-1.5 h-1 rounded-full bg-secondary overflow-hidden">
                          <div
                            className={cn(
                              "h-full",
                              fill >= 100 ? "bg-destructive" : fill >= 75 ? "bg-warning" : "bg-primary",
                            )}
                            style={{ width: `${fill}%` }}
                          />
                        </div>
                        <div className="mt-1 text-[10px] text-muted-foreground">
                          {s.booked}/{s.capacity}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      <Dialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) setEditing(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{editing ? "Edit slot" : "Add slot"}</DialogTitle>
            <DialogDescription>Manage training floor availability and trainer coverage.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void saveSlot(new FormData(e.currentTarget));
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Day</Label>
                <Select name="day" defaultValue={editing?.day ?? "Mon"}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {days.map((day) => (
                      <SelectItem key={day} value={day}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Zone</Label>
                <Select name="zone" defaultValue={editing?.zone ?? "Floor A"}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Floor A">Floor A</SelectItem>
                    <SelectItem value="Floor B">Floor B</SelectItem>
                    <SelectItem value="Studio">Studio</SelectItem>
                    <SelectItem value="Pool">Pool</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start</Label>
                <Input name="start" type="time" defaultValue={editing?.start} required />
              </div>
              <div className="space-y-1.5">
                <Label>End</Label>
                <Input name="end" type="time" defaultValue={editing?.end} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Capacity</Label>
                <Input name="capacity" type="number" min={1} defaultValue={editing?.capacity ?? 20} />
              </div>
              <div className="space-y-1.5">
                <Label>Booked</Label>
                <Input name="booked" type="number" min={0} defaultValue={editing?.booked ?? 0} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Trainer</Label>
              <Select name="trainerId" defaultValue={editing?.trainerId ?? "_none"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">Open floor</SelectItem>
                  {trainers.map((trainer) => (
                    <SelectItem key={trainer.id} value={trainer.id}>
                      {trainer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="justify-between">
              <div>
                {editing && (
                  <Button type="button" variant="ghost" className="text-destructive" onClick={() => void removeSlot()}>
                    <Trash2 className="h-4 w-4" /> Remove
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">{editing ? "Save slot" : "Add slot"}</Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
