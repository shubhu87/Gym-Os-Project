import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Search, Trash2, Pencil, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { adminGymResolutionErrorMessage, ensureOperationalGymId } from "@/lib/firebase/bootstrap";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { inventoryRepo } from "@/lib/firebase/repos";
import type { InventoryRecord } from "@/lib/models/firestore";
import { formatINR } from "@/lib/india";

export const Route = createFileRoute("/admin/inventory")({
  component: InventoryPage,
});

const catTone: Record<string, string> = {
  Equipment: "bg-primary/10 text-primary",
  Supplements: "bg-accent/15 text-accent",
  Apparel: "bg-secondary text-secondary-foreground",
  Consumables: "bg-success/10 text-success",
};

function InventoryPage() {
  const { user, repairCurrentUserProfile } = useAuth();
  const { rows: list, setRows: setList } = useCollectionData(inventoryRepo);
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<InventoryRecord | null>(null);

  const filtered = list.filter(
    (i) =>
      !query ||
      i.name.toLowerCase().includes(query.toLowerCase()) ||
      i.supplier.toLowerCase().includes(query.toLowerCase()),
  );
  const lowStock = list.filter((i) => i.stock <= i.reorderAt);
  const totalValue = list.reduce((s, i) => s + i.stock * i.unitCost, 0);

  async function save(form: FormData) {
    let gymId = user?.gymId?.trim();
    const name = String(form.get("name") || "").trim();
    const category = String(form.get("category") || "Equipment") as InventoryRecord["category"];
    const stock = Number(form.get("stock") || 0);
    const reorderAt = Number(form.get("reorderAt") || 0);
    const unitCost = Number(form.get("unitCost") || 0);
    const supplier = String(form.get("supplier") || "").trim();

    if (!name) {
      toast.error("Name required");
      return;
    }
    if (!editing && !gymId) {
      const repaired = await repairCurrentUserProfile("admin").catch(() => null);
      gymId = repaired?.gymId?.trim();
    }
    if (!editing && !gymId) {
      gymId =
        (await ensureOperationalGymId({
          uid: user?.id,
          email: user?.email,
          name: user?.name,
          role: "admin",
        }).catch(() => undefined)) || undefined;
    }
    if (!editing && !gymId) {
      toast.error(adminGymResolutionErrorMessage);
      return;
    }
    if (editing) {
      const next = { ...editing, name, category, stock, reorderAt, unitCost, supplier };
      setList((p) => p.map((i) => (i.id === editing.id ? next : i)));
      void inventoryRepo.upsert(next);
      toast.success("Item updated");
    } else {
      const now = new Date().toISOString();
      const next: InventoryRecord = {
        id: `I-${String(100 + list.length).padStart(3, "0")}`,
        gymId: gymId!,
        name,
        category,
        stock,
        reorderAt,
        unitCost,
        supplier,
        status: stock <= reorderAt ? "low_stock" : "in_stock",
        createdAt: now,
        updatedAt: now,
      };
      setList((p) => [next, ...p]);
      void inventoryRepo.upsert(next);
      toast.success("Item added");
    }
    setOpen(false);
    setEditing(null);
  }
  function remove(id: string) {
    setList((p) => p.filter((i) => i.id !== id));
    void inventoryRepo.remove(id);
    toast.success("Item removed");
  }

  return (
    <>
      <Topbar
        title="Inventory"
        subtitle={`${list.length} SKUs · ${formatINR(totalValue)} on hand · ${lowStock.length} low stock`}
        action={
          <Button
            size="sm"
            className="gap-1.5 ml-1"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New item
          </Button>
        }
      />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        {lowStock.length > 0 && (
          <div className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 flex items-center gap-3">
            <AlertTriangle className="h-4 w-4 text-warning-foreground" />
            <div className="text-sm">
              <span className="font-medium">
                {lowStock.length} item{lowStock.length > 1 ? "s" : ""} below reorder threshold
              </span>
              <span className="text-muted-foreground ml-2">
                —{" "}
                {lowStock
                  .slice(0, 2)
                  .map((i) => i.name)
                  .join(", ")}
                {lowStock.length > 2 ? "…" : ""}
              </span>
            </div>
          </div>
        )}

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search items or supplier…"
            className="pl-9 bg-card"
          />
        </div>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/40 text-muted-foreground">
                <tr className="text-left">
                  <th className="font-medium px-5 py-3">Item</th>
                  <th className="font-medium px-5 py-3">Category</th>
                  <th className="font-medium px-5 py-3">Supplier</th>
                  <th className="font-medium px-5 py-3 text-right">Stock</th>
                  <th className="font-medium px-5 py-3 text-right">Reorder at</th>
                  <th className="font-medium px-5 py-3 text-right">Unit cost</th>
                  <th className="font-medium px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((i) => {
                  const low = i.stock <= i.reorderAt;
                  return (
                    <tr key={i.id} className="border-t border-border hover:bg-secondary/30">
                      <td className="px-5 py-3.5">
                        <div className="font-medium">{i.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">{i.id}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={cn(
                            "text-xs px-2 py-0.5 rounded-full font-medium",
                            catTone[i.category],
                          )}
                        >
                          {i.category}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground">{i.supplier}</td>
                      <td
                        className={cn(
                          "px-5 py-3.5 text-right font-medium",
                          low && "text-destructive",
                        )}
                      >
                        {i.stock}
                      </td>
                      <td className="px-5 py-3.5 text-right text-muted-foreground">
                        {i.reorderAt}
                      </td>
                      <td className="px-5 py-3.5 text-right">{formatINR(i.unitCost)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditing(i);
                              setOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => remove(i.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setEditing(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              {editing ? "Edit item" : "New inventory item"}
            </DialogTitle>
            <DialogDescription>Track stock and reorder thresholds.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(new FormData(e.currentTarget));
            }}
            className="space-y-3"
          >
            <div className="space-y-1.5">
              <Label className="text-xs">Name</Label>
              <Input name="name" defaultValue={editing?.name} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Category</Label>
                <Select name="category" defaultValue={editing?.category ?? "Equipment"}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Equipment">Equipment</SelectItem>
                    <SelectItem value="Supplements">Supplements</SelectItem>
                    <SelectItem value="Apparel">Apparel</SelectItem>
                    <SelectItem value="Consumables">Consumables</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Supplier</Label>
                <Input name="supplier" defaultValue={editing?.supplier} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Stock</Label>
                <Input name="stock" type="number" min={0} defaultValue={editing?.stock ?? 0} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Reorder at</Label>
                <Input
                  name="reorderAt"
                  type="number"
                  min={0}
                  defaultValue={editing?.reorderAt ?? 0}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Unit cost</Label>
                <Input
                  name="unitCost"
                  type="number"
                  min={0}
                  defaultValue={editing?.unitCost ?? 0}
                />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? "Save" : "Add item"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
