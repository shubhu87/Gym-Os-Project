import { Member } from "./mock";

export type CheckInStatus = "In" | "Out";
export type CheckInMethod = "QR" | "Manual" | "Card";

export type CheckInRecord = {
  id: number;
  memberId: string;
  memberName: string;
  time: string;
  method: CheckInMethod;
  status: CheckInStatus;
};

// Import members at the top level to avoid circular dependencies
import { members } from "./mock";

// In-memory storage for check-in records (would be replaced with API calls)
let checkInRecords: CheckInRecord[] = [];
let currentId = 1;

// Initialize with some existing check-ins
export function initializeCheckIns() {
  const mockCheckIns = [
    {
      id: 1,
      memberId: "M-1042",
      memberName: "Alina Toren",
      time: "06:42",
      method: "QR" as CheckInMethod,
      status: "In" as CheckInStatus,
    },
    {
      id: 2,
      memberId: "M-1045",
      memberName: "Felix Aune",
      time: "06:55",
      method: "Card" as CheckInMethod,
      status: "In" as CheckInStatus,
    },
    {
      id: 3,
      memberId: "M-1044",
      memberName: "Dario Vass",
      time: "07:11",
      method: "QR" as CheckInMethod,
      status: "Out" as CheckInStatus,
    },
    {
      id: 4,
      memberId: "M-1047",
      memberName: "Gemma Holt",
      time: "07:23",
      method: "QR" as CheckInMethod,
      status: "In" as CheckInStatus,
    },
    {
      id: 5,
      memberId: "M-1043",
      memberName: "Ben Rivera",
      time: "07:48",
      method: "Manual" as CheckInMethod,
      status: "In" as CheckInStatus,
    },
    {
      id: 6,
      memberId: "M-1044",
      memberName: "Chiara Notte",
      time: "08:02",
      method: "QR" as CheckInMethod,
      status: "Out" as CheckInStatus,
    },
  ];

  checkInRecords = mockCheckIns;
  currentId = 7;
}

export function getTodayCheckIns(): CheckInRecord[] {
  return checkInRecords.filter((record) => {
    const today = new Date().toISOString().split("T")[0];
    const recordDate = new Date().toISOString().split("T")[0];
    return today === recordDate;
  });
}

export function findMemberById(memberId: string): Member | undefined {
  return members.find((member) => member.id === memberId);
}

export function checkInMember(
  memberId: string,
  method: CheckInMethod = "Manual",
): CheckInRecord | null {
  const member = findMemberById(memberId);

  if (!member) {
    throw new Error(`Member with ID ${memberId} not found`);
  }

  // Check if member is already checked in
  const existingCheckIn = checkInRecords.find(
    (record) => record.memberId === memberId && record.status === "In",
  );

  if (existingCheckIn) {
    throw new Error(`Member ${member.name} is already checked in`);
  }

  const now = new Date();
  const time = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  const newCheckIn: CheckInRecord = {
    id: currentId++,
    memberId,
    memberName: member.name,
    time,
    method,
    status: "In",
  };

  checkInRecords.push(newCheckIn);
  return newCheckIn;
}

export function checkOutMember(memberId: string): CheckInRecord | null {
  const member = findMemberById(memberId);

  if (!member) {
    throw new Error(`Member with ID ${memberId} not found`);
  }

  // Find the latest check-in for this member that's still "In"
  const latestCheckIn = checkInRecords
    .filter((record) => record.memberId === memberId && record.status === "In")
    .sort((a, b) => b.id - a.id)[0];

  if (!latestCheckIn) {
    throw new Error(`Member ${member.name} is not currently checked in`);
  }

  // Update the status to "Out"
  latestCheckIn.status = "Out";
  return latestCheckIn;
}

export function toggleCheckInOut(
  memberId: string,
  method: CheckInMethod = "Manual",
): CheckInRecord | null {
  // Try to check out first
  try {
    return checkOutMember(memberId);
  } catch (error) {
    // If check-out fails (member not checked in), try to check in
    return checkInMember(memberId, method);
  }
}

export function getCurrentlyCheckedInCount(): number {
  return checkInRecords.filter((record) => record.status === "In").length;
}

export function getTodayVisitsCount(): number {
  const today = new Date().toISOString().split("T")[0];
  return checkInRecords.filter((record) => {
    const recordDate = new Date().toISOString().split("T")[0];
    return today === recordDate;
  }).length;
}

export function getAverageSessionTime(): string {
  const checkIns = checkInRecords.filter((record) => record.status === "Out");
  if (checkIns.length === 0) return "0 min";

  // For simplicity, we'll just return a mock average
  return "58 min";
}
