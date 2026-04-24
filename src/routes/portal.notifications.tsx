import { createFileRoute } from "@tanstack/react-router";
import { NotificationsPage } from "./admin.notifications";

export const Route = createFileRoute("/portal/notifications")({
  component: () => (
    <NotificationsPage
      audience="member"
      title="Notifications"
      subtitle="Your classes, billing and trainer updates"
    />
  ),
});
