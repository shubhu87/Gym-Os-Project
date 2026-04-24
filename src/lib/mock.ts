// Mock data used by the UI until the backend is wired up.

export type Member = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  plan: "Lite" | "Standard" | "Elite";
  status: "Active" | "Pending" | "Expired";
  joined: string;
  renews: string;
  initials: string;
  trainerId?: string;
};

export const members: Member[] = [
  {
    id: "M-1042",
    name: "Alina Toren",
    email: "alina@forma.io",
    phone: "+1 415 555 0142",
    plan: "Elite",
    status: "Active",
    joined: "2024-03-12",
    renews: "2026-05-04",
    initials: "AT",
    trainerId: "T-01",
  },
  {
    id: "M-1043",
    name: "Ben Rivera",
    email: "ben.r@forma.io",
    phone: "+1 415 555 0143",
    plan: "Standard",
    status: "Active",
    joined: "2024-09-02",
    renews: "2026-04-30",
    initials: "BR",
    trainerId: "T-03",
  },
  {
    id: "M-1044",
    name: "Chiara Notte",
    email: "chiara@forma.io",
    phone: "+1 415 555 0144",
    plan: "Lite",
    status: "Pending",
    joined: "2025-11-18",
    renews: "2026-04-25",
    initials: "CN",
  },
  {
    id: "M-1045",
    name: "Dario Vass",
    email: "dario@forma.io",
    phone: "+1 415 555 0145",
    plan: "Elite",
    status: "Active",
    joined: "2023-06-21",
    renews: "2026-06-21",
    initials: "DV",
    trainerId: "T-04",
  },
  {
    id: "M-1046",
    name: "Esme Park",
    email: "esme@forma.io",
    phone: "+1 415 555 0146",
    plan: "Standard",
    status: "Expired",
    joined: "2022-11-04",
    renews: "2026-02-04",
    initials: "EP",
  },
  {
    id: "M-1047",
    name: "Felix Aune",
    email: "felix@forma.io",
    phone: "+1 415 555 0147",
    plan: "Standard",
    status: "Active",
    joined: "2025-01-09",
    renews: "2026-07-09",
    initials: "FA",
    trainerId: "T-02",
  },
  {
    id: "M-1048",
    name: "Gemma Holt",
    email: "gemma@forma.io",
    phone: "+1 415 555 0148",
    plan: "Lite",
    status: "Active",
    joined: "2025-08-14",
    renews: "2026-08-14",
    initials: "GH",
  },
];

export const checkInsToday = [
  { id: 1, member: "Alina Toren", time: "06:42", method: "QR", status: "In" },
  { id: 2, member: "Felix Aune", time: "06:55", method: "Card", status: "In" },
  { id: 3, member: "Dario Vass", time: "07:11", method: "QR", status: "Out" },
  { id: 4, member: "Gemma Holt", time: "07:23", method: "QR", status: "In" },
  { id: 5, member: "Ben Rivera", time: "07:48", method: "Manual", status: "In" },
  { id: 6, member: "Chiara Notte", time: "08:02", method: "QR", status: "Out" },
];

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

export const trainers: Trainer[] = [
  {
    id: "T-01",
    name: "Marco Aurel",
    specialty: "Strength & Conditioning",
    load: 18,
    rating: 4.9,
    email: "marco@forma.io",
    phone: "+1 415 555 0201",
    joined: "2022-04-10",
    salary: 4800,
    paid: 3200,
    initials: "MA",
  },
  {
    id: "T-02",
    name: "Yuki Sato",
    specialty: "Mobility / Yoga",
    load: 12,
    rating: 4.8,
    email: "yuki@forma.io",
    phone: "+1 415 555 0202",
    joined: "2023-01-22",
    salary: 4200,
    paid: 4200,
    initials: "YS",
  },
  {
    id: "T-03",
    name: "Sofia Larsen",
    specialty: "HIIT",
    load: 22,
    rating: 4.7,
    email: "sofia@forma.io",
    phone: "+1 415 555 0203",
    joined: "2021-09-03",
    salary: 5100,
    paid: 2550,
    initials: "SL",
  },
  {
    id: "T-04",
    name: "Idris Kane",
    specialty: "Olympic Lifts",
    load: 9,
    rating: 5.0,
    email: "idris@forma.io",
    phone: "+1 415 555 0204",
    joined: "2024-02-18",
    salary: 5400,
    paid: 0,
    initials: "IK",
  },
];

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

export const staff: StaffMember[] = [
  {
    id: "S-01",
    name: "Reza Calder",
    role: "Manager",
    email: "reza@forma.io",
    phone: "+1 415 555 0301",
    shift: "Mon–Fri · 09–18",
    salary: 5800,
    initials: "RC",
  },
  {
    id: "S-02",
    name: "Mira Lin",
    role: "Front Desk",
    email: "mira@forma.io",
    phone: "+1 415 555 0302",
    shift: "Mon–Fri · 06–14",
    salary: 3200,
    initials: "ML",
  },
  {
    id: "S-03",
    name: "Ollie Bram",
    role: "Front Desk",
    email: "ollie@forma.io",
    phone: "+1 415 555 0303",
    shift: "Tue–Sat · 14–22",
    salary: 3100,
    initials: "OB",
  },
  {
    id: "S-04",
    name: "Pia Vega",
    role: "Cleaner",
    email: "pia@forma.io",
    phone: "+1 415 555 0304",
    shift: "Mon–Sun · 22–02",
    salary: 2400,
    initials: "PV",
  },
];

export const classes = [
  {
    id: "C-1",
    name: "Power Hour",
    trainer: "Marco Aurel",
    time: "Mon · 06:30",
    capacity: 16,
    booked: 14,
  },
  {
    id: "C-2",
    name: "Flow & Restore",
    trainer: "Yuki Sato",
    time: "Mon · 18:00",
    capacity: 20,
    booked: 11,
  },
  {
    id: "C-3",
    name: "Burnout HIIT",
    trainer: "Sofia Larsen",
    time: "Tue · 07:00",
    capacity: 14,
    booked: 14,
  },
  {
    id: "C-4",
    name: "Snatch Lab",
    trainer: "Idris Kane",
    time: "Wed · 19:00",
    capacity: 8,
    booked: 6,
  },
  {
    id: "C-5",
    name: "Mobility 101",
    trainer: "Yuki Sato",
    time: "Thu · 12:00",
    capacity: 18,
    booked: 9,
  },
];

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

export const slots: Slot[] = [
  {
    id: "SL-01",
    day: "Mon",
    start: "06:00",
    end: "07:30",
    zone: "Floor A",
    capacity: 24,
    booked: 21,
    trainerId: "T-01",
  },
  {
    id: "SL-02",
    day: "Mon",
    start: "18:00",
    end: "19:30",
    zone: "Studio",
    capacity: 20,
    booked: 11,
    trainerId: "T-02",
  },
  {
    id: "SL-03",
    day: "Tue",
    start: "07:00",
    end: "08:00",
    zone: "Floor B",
    capacity: 14,
    booked: 14,
    trainerId: "T-03",
  },
  {
    id: "SL-04",
    day: "Wed",
    start: "19:00",
    end: "20:00",
    zone: "Floor A",
    capacity: 8,
    booked: 6,
    trainerId: "T-04",
  },
  {
    id: "SL-05",
    day: "Thu",
    start: "12:00",
    end: "13:00",
    zone: "Studio",
    capacity: 18,
    booked: 9,
    trainerId: "T-02",
  },
  {
    id: "SL-06",
    day: "Fri",
    start: "06:30",
    end: "07:30",
    zone: "Floor A",
    capacity: 24,
    booked: 19,
    trainerId: "T-01",
  },
  { id: "SL-07", day: "Sat", start: "09:00", end: "10:30", zone: "Pool", capacity: 12, booked: 4 },
];

export const invoices = [
  {
    id: "INV-2046",
    member: "Alina Toren",
    amount: 149,
    issued: "2026-04-04",
    due: "2026-04-18",
    status: "Paid",
  },
  {
    id: "INV-2047",
    member: "Ben Rivera",
    amount: 89,
    issued: "2026-04-04",
    due: "2026-04-18",
    status: "Paid",
  },
  {
    id: "INV-2048",
    member: "Chiara Notte",
    amount: 49,
    issued: "2026-04-12",
    due: "2026-04-26",
    status: "Pending",
  },
  {
    id: "INV-2049",
    member: "Esme Park",
    amount: 89,
    issued: "2026-03-04",
    due: "2026-03-18",
    status: "Overdue",
  },
  {
    id: "INV-2050",
    member: "Felix Aune",
    amount: 89,
    issued: "2026-04-09",
    due: "2026-04-23",
    status: "Pending",
  },
  {
    id: "INV-2051",
    member: "Dario Vass",
    amount: 149,
    issued: "2026-04-21",
    due: "2026-05-05",
    status: "Pending",
  },
];

export type InventoryItem = {
  id: string;
  name: string;
  category: "Equipment" | "Supplements" | "Apparel" | "Consumables";
  stock: number;
  reorderAt: number;
  unitCost: number;
  supplier: string;
};

export const inventory: InventoryItem[] = [
  {
    id: "I-001",
    name: "Olympic Barbell · 20kg",
    category: "Equipment",
    stock: 12,
    reorderAt: 4,
    unitCost: 320,
    supplier: "Rogue",
  },
  {
    id: "I-002",
    name: "Bumper Plate Set",
    category: "Equipment",
    stock: 6,
    reorderAt: 3,
    unitCost: 540,
    supplier: "Eleiko",
  },
  {
    id: "I-003",
    name: "Whey Protein 2kg",
    category: "Supplements",
    stock: 38,
    reorderAt: 15,
    unitCost: 42,
    supplier: "Optimum",
  },
  {
    id: "I-004",
    name: "Pre-Workout 300g",
    category: "Supplements",
    stock: 9,
    reorderAt: 12,
    unitCost: 28,
    supplier: "C4",
  },
  {
    id: "I-005",
    name: "GYM OS Tee · M",
    category: "Apparel",
    stock: 24,
    reorderAt: 10,
    unitCost: 14,
    supplier: "Local",
  },
  {
    id: "I-006",
    name: "Resistance Band Set",
    category: "Equipment",
    stock: 3,
    reorderAt: 6,
    unitCost: 24,
    supplier: "TheraBand",
  },
  {
    id: "I-007",
    name: "Spray Bottle 500ml",
    category: "Consumables",
    stock: 64,
    reorderAt: 20,
    unitCost: 3,
    supplier: "BulkCo",
  },
  {
    id: "I-008",
    name: "Gym Towel · White",
    category: "Consumables",
    stock: 18,
    reorderAt: 25,
    unitCost: 6,
    supplier: "BulkCo",
  },
];

export const revenue30d = [
  { d: "Mar 22", v: 2100 },
  { d: "Mar 24", v: 2480 },
  { d: "Mar 26", v: 2310 },
  { d: "Mar 28", v: 2890 },
  { d: "Mar 30", v: 3050 },
  { d: "Apr 01", v: 2640 },
  { d: "Apr 03", v: 3210 },
  { d: "Apr 05", v: 3380 },
  { d: "Apr 07", v: 3120 },
  { d: "Apr 09", v: 3540 },
  { d: "Apr 11", v: 3690 },
  { d: "Apr 13", v: 3460 },
  { d: "Apr 15", v: 3820 },
  { d: "Apr 17", v: 4010 },
  { d: "Apr 19", v: 3950 },
  { d: "Apr 21", v: 4220 },
];

export const checkInsByHour = [
  { h: "5a", v: 12 },
  { h: "6a", v: 38 },
  { h: "7a", v: 64 },
  { h: "8a", v: 41 },
  { h: "9a", v: 22 },
  { h: "10a", v: 18 },
  { h: "11a", v: 21 },
  { h: "12p", v: 32 },
  { h: "1p", v: 28 },
  { h: "2p", v: 19 },
  { h: "3p", v: 24 },
  { h: "4p", v: 35 },
  { h: "5p", v: 58 },
  { h: "6p", v: 71 },
  { h: "7p", v: 66 },
  { h: "8p", v: 44 },
  { h: "9p", v: 19 },
];

export const planMix = [
  { name: "Elite", value: 412 },
  { name: "Standard", value: 684 },
  { name: "Lite", value: 248 },
];

export const retention12m = [
  { m: "May", v: 92 },
  { m: "Jun", v: 91 },
  { m: "Jul", v: 93 },
  { m: "Aug", v: 94 },
  { m: "Sep", v: 92 },
  { m: "Oct", v: 90 },
  { m: "Nov", v: 89 },
  { m: "Dec", v: 91 },
  { m: "Jan", v: 93 },
  { m: "Feb", v: 94 },
  { m: "Mar", v: 95 },
  { m: "Apr", v: 94 },
];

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

export const notificationsSeed: Notification[] = [
  {
    id: "N-1",
    audience: "admin",
    title: "New member joined",
    body: "Gemma Holt signed up for Lite plan.",
    time: "12m ago",
    read: false,
    kind: "member",
  },
  {
    id: "N-2",
    audience: "admin",
    title: "Invoice overdue",
    body: "INV-2049 for Esme Park is now 5 days overdue.",
    time: "1h ago",
    read: false,
    kind: "billing",
  },
  {
    id: "N-3",
    audience: "admin",
    title: "Low stock alert",
    body: "Resistance Band Set is below reorder threshold.",
    time: "3h ago",
    read: true,
    kind: "system",
  },
  {
    id: "N-4",
    audience: "admin",
    title: "Trainer salary due",
    body: "Idris Kane salary cycle starts tomorrow.",
    time: "Yesterday",
    read: true,
    kind: "billing",
  },
  {
    id: "N-5",
    audience: "member",
    title: "Class confirmed",
    body: "Power Hour · Mon 06:30 with Marco Aurel.",
    time: "20m ago",
    read: false,
    kind: "class",
  },
  {
    id: "N-6",
    audience: "member",
    title: "Payment received",
    body: "We received your $149 payment. Thank you!",
    time: "2d ago",
    read: true,
    kind: "billing",
  },
  {
    id: "N-7",
    audience: "member",
    title: "New trainer assigned",
    body: "Sofia Larsen is now your assigned coach.",
    time: "3d ago",
    read: true,
    kind: "member",
  },
];
