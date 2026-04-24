export type MemberPlan = "Lite" | "Standard" | "Elite";
export type MemberStatus = "Active" | "Pending" | "Expired";

export type Member = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  plan: MemberPlan;
  billingAmount: number;
  status: MemberStatus;
  joined: string;
  renews: string;
  initials: string;
  trainerId?: string;
};

export type Trainer = {
  id: string;
  name: string;
  specialty: string;
  load: number;
  rating: number;
  email: string;
  phone: string;
  joined: string;
  salary: number;
  paid: number;
  initials: string;
};

export type StaffMember = {
  id: string;
  name: string;
  role: "Front Desk" | "Manager" | "Cleaner" | "Coach";
  email: string;
  phone: string;
  shift: string;
  salary: number;
  initials: string;
};

export type Slot = {
  id: string;
  day: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
  start: string;
  end: string;
  zone: "Floor A" | "Floor B" | "Studio" | "Pool";
  capacity: number;
  booked: number;
  trainerId?: string;
};

export type InventoryItem = {
  id: string;
  name: string;
  category: "Equipment" | "Supplements" | "Apparel" | "Consumables";
  stock: number;
  reorderAt: number;
  unitCost: number;
  supplier: string;
};

export type Notification = {
  id: string;
  audience: "admin" | "member";
  recipientName?: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  kind: "billing" | "system" | "class" | "member";
};
