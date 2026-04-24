import type { GymMember } from "@/lib/models/firestore";
import { checkinsRepo, membersRepo } from "@/lib/firebase/repos";

export type CheckInStatus = "In" | "Out";
export type CheckInMethod = "QR" | "Manual" | "Card";

export type CheckInRecord = {
  id: string;
  memberId: string;
  memberName: string;
  time: string;
  method: CheckInMethod;
  status: CheckInStatus;
  checkedInAt: string;
  checkedOutAt?: string;
};

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function toUiRecord(row: {
  id: string;
  memberId: string;
  memberName: string;
  checkedInAt: string;
  checkedOutAt?: string;
  method: "qr" | "card" | "manual" | "biometric";
  status: "in" | "out";
}): CheckInRecord {
  return {
    id: row.id,
    memberId: row.memberId,
    memberName: row.memberName,
    time: formatTime(row.status === "out" && row.checkedOutAt ? row.checkedOutAt : row.checkedInAt),
    method: row.method === "qr" ? "QR" : row.method === "card" ? "Card" : "Manual",
    status: row.status === "in" ? "In" : "Out",
    checkedInAt: row.checkedInAt,
    checkedOutAt: row.checkedOutAt,
  };
}

export async function getTodayCheckIns() {
  const members = await membersRepo.list();
  const memberById = new Map(members.map((member) => [member.id, member]));
  const rows = await checkinsRepo.list();
  const today = new Date().toISOString().slice(0, 10);
  return rows
    .filter((row) => row.checkedInAt.startsWith(today))
    .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))
    .map((row) =>
      toUiRecord({
        ...row,
        memberName: memberById.get(row.memberId)?.name ?? row.memberId,
      }),
    );
}

export async function findMemberById(memberId: string): Promise<GymMember | undefined> {
  const members = await membersRepo.list();
  return members.find((member) => member.id === memberId);
}

export async function toggleCheckInOut(
  memberId: string,
  method: CheckInMethod = "Manual",
): Promise<CheckInRecord | null> {
  const member = await findMemberById(memberId);

  if (!member) {
    throw new Error(`Member with ID ${memberId} not found`);
  }

  const rows = await checkinsRepo.list();
  const active = rows
    .filter((row) => row.memberId === memberId && row.status === "in")
    .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))[0];

  if (active) {
    const checkedOutAt = new Date().toISOString();
    const next = {
      ...active,
      status: "out" as const,
      checkedOutAt,
    };
    await checkinsRepo.upsert(next);
    return toUiRecord({
      ...next,
      memberName: member.name,
    });
  }

  const checkedInAt = new Date().toISOString();
  const methodValue: "qr" | "card" | "manual" =
    method === "QR" ? "qr" : method === "Card" ? "card" : "manual";
  const next = {
    id: `CHK-${Date.now()}`,
    gymId: member.gymId,
    memberId: member.id,
    checkedInAt,
    method: methodValue,
    status: "in" as const,
    createdAt: checkedInAt,
    updatedAt: checkedInAt,
  };
  await checkinsRepo.upsert(next);
  return toUiRecord({
    ...next,
    memberName: member.name,
  });
}

export async function getCheckInStats() {
  const rows = await checkinsRepo.list();
  const today = new Date().toISOString().slice(0, 10);
  const todayRows = rows.filter((row) => row.checkedInAt.startsWith(today));
  const current = todayRows.filter((row) => row.status === "in").length;
  const durations = todayRows
    .map((row) => {
      if (!row.checkedOutAt) return null;
      const start = new Date(row.checkedInAt).getTime();
      const end = new Date(row.checkedOutAt).getTime();
      return Math.max(0, Math.round((end - start) / 60000));
    })
    .filter((value): value is number => value !== null);
  const averageMinutes = durations.length
    ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length)
    : 0;

  return {
    current,
    today: todayRows.length,
    avgTime: averageMinutes ? `${averageMinutes} min` : "0 min",
  };
}
