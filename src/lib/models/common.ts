export type AuditFields = {
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
};

export type Role = "admin" | "member";

export type UserProfile = AuditFields & {
  uid: string;
  email: string;
  name: string;
  role: Role;
  phone?: string;
  timezone: "Asia/Kolkata";
  locale: "en-IN";
};
