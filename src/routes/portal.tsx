import { createFileRoute, Outlet, Navigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AppSidebar } from "@/components/AppSidebar";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/portal")({
  head: () => ({
    meta: [{ title: "Member portal · Forma" }, { name: "description", content: "Your Forma membership." }],
  }),
  component: PortalLayout,
});

function PortalLayout() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen grid place-items-center bg-background text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (!user || user.role !== "member") {
    return <Navigate to="/login/member" />;
  }

  return (
    <div className="min-h-screen flex bg-background">
      <AppSidebar variant="member" />
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
