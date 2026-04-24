import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNotifications } from "@/lib/notifications";
import { Receipt, Users, Calendar, Settings as SettingsIcon, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { membersRepo } from "@/lib/firebase/repos";

export const Route = createFileRoute("/admin/notifications")({
  component: () => (
    <NotificationsPage
      audience="admin"
      title="Notifications"
      subtitle="System alerts, billing and member events"
      canSend
    />
  ),
});

const kindIcon = { billing: Receipt, member: Users, class: Calendar, system: SettingsIcon };

export function NotificationsPage({
  audience,
  title,
  subtitle,
  canSend = false,
}: {
  audience: "admin" | "member";
  title: string;
  subtitle: string;
  canSend?: boolean;
}) {
  const { user } = useAuth();
  const { items, unread, markAllRead, toggleRead, push } = useNotifications();
  const { rows: members } = useCollectionData(membersRepo);
  const list = items.filter(
    (i) =>
      i.audience === audience &&
      (audience === "admin" || !i.recipientName || i.recipientName === user?.name),
  );
  const count = unread(audience, user?.name);

  const [open, setOpen] = React.useState(false);
  const [target, setTarget] = React.useState<"member" | "admin">("member");
  const [targetScope, setTargetScope] = React.useState<"all" | "specific">("all");
  const [targetMember, setTargetMember] = React.useState<string>("");
  const [kind, setKind] = React.useState<"billing" | "member" | "class" | "system">("system");
  const [titleInput, setTitleInput] = React.useState("");
  const [body, setBody] = React.useState("");

  function handleSend() {
    if (!titleInput.trim() || !body.trim()) {
      toast.error("Title and message are required");
      return;
    }
    if (target === "member" && targetScope === "specific" && !targetMember) {
      toast.error("Select a member for specific delivery.");
      return;
    }
    push({
      audience: target,
      recipientName: target === "member" && targetScope === "specific" ? targetMember : undefined,
      kind,
      title: titleInput.trim(),
      body: body.trim(),
    });
    toast.success(
      target === "admin"
        ? "Notification sent to admins"
        : targetScope === "all"
          ? "Notification sent to all members"
          : `Notification sent to ${targetMember}`,
    );
    setTitleInput("");
    setBody("");
    setTargetMember("");
    setOpen(false);
  }

  return (
    <>
      <Topbar
        title={title}
        subtitle={`${count} unread · ${list.length} total`}
        action={
          <div className="flex items-center gap-2">
            {canSend && (
              <Button size="sm" onClick={() => setOpen((v) => !v)}>
                <Send className="h-4 w-4" />
                Send notification
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => markAllRead(audience, user?.name)}
              disabled={count === 0}
            >
              Mark all read
            </Button>
          </div>
        }
      />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        {canSend && open && (
          <div className="rounded-xl border border-border bg-card p-5 max-w-3xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-sm font-medium">New notification</div>
                <div className="text-xs text-muted-foreground">
                  Push an in-app alert to your audience
                </div>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Audience</Label>
                <Select value={target} onValueChange={(v) => setTarget(v as "member" | "admin")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="member">All members</SelectItem>
                    <SelectItem value="admin">Admin team</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {target === "member" && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Delivery</Label>
                  <Select
                    value={targetScope}
                    onValueChange={(v) => setTargetScope(v as "all" | "specific")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All members</SelectItem>
                      <SelectItem value="specific">Specific member</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              {target === "member" && targetScope === "specific" && (
                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs">Member</Label>
                  <Select value={targetMember} onValueChange={setTargetMember}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select member" />
                    </SelectTrigger>
                    <SelectContent>
                      {members.map((m) => (
                        <SelectItem key={m.id} value={m.name}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1.5">
                <Label className="text-xs">Category</Label>
                <Select value={kind} onValueChange={(v) => setKind(v as typeof kind)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="system">System</SelectItem>
                    <SelectItem value="billing">Billing</SelectItem>
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="class">Class</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-xs">Title</Label>
                <Input
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="e.g. Holiday hours update"
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-xs">Message</Label>
                <Textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a short, clear message…"
                  rows={3}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSend}>
                <Send className="h-4 w-4" />
                Send
              </Button>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-border bg-card overflow-hidden max-w-3xl">
          <ul className="divide-y divide-border">
            {list.map((n) => {
              const Icon = kindIcon[n.kind];
              return (
                <li key={n.id}>
                  <button
                    onClick={() => toggleRead(n.id)}
                    className={cn(
                      "w-full text-left px-5 py-4 flex gap-4 hover:bg-secondary/40 transition-colors",
                      !n.read && "bg-primary/[0.03]",
                    )}
                  >
                    <div className="h-9 w-9 rounded-md bg-secondary text-secondary-foreground grid place-items-center shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="text-sm font-medium">{n.title}</div>
                        {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">{n.body}</div>
                      <div className="text-[11px] text-muted-foreground mt-1.5">{n.time}</div>
                    </div>
                  </button>
                </li>
              );
            })}
            {list.length === 0 && (
              <li className="px-5 py-12 text-center text-sm text-muted-foreground">
                You're all caught up.
              </li>
            )}
          </ul>
        </div>
      </div>
    </>
  );
}
