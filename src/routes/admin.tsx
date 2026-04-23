import { createFileRoute, Outlet, Navigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AppSidebar } from "@/components/AppSidebar";
import { MobileNav } from "@/components/MobileNav";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin · GYM OS" },
      { name: "description", content: "Operations dashboard for GYM OS." },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen grid place-items-center bg-background text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (!user || user.role !== "admin") {
    return <Navigate to="/login/admin" />;
  }

  return (
    <div className="min-h-screen flex bg-background">
      <AppSidebar variant="admin" />
      <main className="flex-1 min-w-0 pb-20 md:pb-0">
        <Outlet />
      </main>
      <MobileNav variant="admin" />
    </div>
  );
}
