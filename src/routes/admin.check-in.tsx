import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScanLine, UserCheck, QrCode, AlertCircle, CheckCircle } from "lucide-react";
import { useState, useEffect } from "react";
import {
  CheckInRecord,
  CheckInMethod,
  initializeCheckIns,
  getTodayCheckIns,
  toggleCheckInOut,
  getCurrentlyCheckedInCount,
  getTodayVisitsCount,
  getAverageSessionTime,
  findMemberById,
} from "@/lib/checkin";

export const Route = createFileRoute("/admin/check-in")({
  component: CheckInPage,
});

function CheckInPage() {
  const [memberId, setMemberId] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [statusType, setStatusType] = useState<"success" | "error" | "info">("info");
  const [isLoading, setIsLoading] = useState(false);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [stats, setStats] = useState({
    current: 0,
    today: 0,
    avgTime: "58 min",
  });

  useEffect(() => {
    initializeCheckIns();
    updateCheckIns();
    updateStats();
  }, []);

  const updateCheckIns = () => {
    setCheckIns(getTodayCheckIns());
  };

  const updateStats = () => {
    setStats({
      current: getCurrentlyCheckedInCount(),
      today: getTodayVisitsCount(),
      avgTime: getAverageSessionTime(),
    });
  };

  const handleCheckIn = async (method: CheckInMethod = "Manual") => {
    if (!memberId.trim()) {
      setStatusMessage("Please enter a member ID");
      setStatusType("error");
      return;
    }

    setIsLoading(true);
    setStatusMessage("");

    try {
      const result = toggleCheckInOut(memberId.trim().toUpperCase(), method);

      if (result) {
        const action = result.status === "In" ? "checked in" : "checked out";
        setStatusMessage(`${result.memberName} has been ${action} successfully`);
        setStatusType("success");

        // Update the display
        updateCheckIns();
        updateStats();
        setMemberId("");
      }
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "An error occurred");
      setStatusType("error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleCheckIn("Manual");
    }
  };

  const handleScan = async () => {
    const fallbackId = "M-1042";
    const scannedId = memberId.trim() ? memberId.trim().toUpperCase() : fallbackId;

    if (!findMemberById(scannedId)) {
      setStatusMessage(`Scanned QR for ${scannedId}, but no member was found.`);
      setStatusType("error");
      return;
    }

    setMemberId(scannedId);
    await handleCheckIn("QR");
  };

  return (
    <>
      <Topbar title="Check-in" subtitle="Live floor view · scan or enter member ID" />
      <div className="px-6 lg:px-10 py-8 space-y-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Currently in gym"
            value={stats.current.toString()}
            hint="capacity 220"
            accent
          />
          <StatCard label="Today's visits" value={stats.today.toString()} delta={11.8} />
          <StatCard label="Avg session" value={stats.avgTime} delta={3.1} />
        </section>

        <section className="grid gap-5 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-6 lg:col-span-1">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-4">
              Manual check-in
            </div>

            {statusMessage && (
              <div
                className={`flex items-center gap-2 px-3 py-2 mb-4 rounded-lg text-sm ${
                  statusType === "success"
                    ? "bg-success/10 text-success"
                    : statusType === "error"
                      ? "bg-destructive/10 text-destructive"
                      : "bg-accent/10 text-accent"
                }`}
              >
                {statusType === "success" ? (
                  <CheckCircle className="h-4 w-4" />
                ) : statusType === "error" ? (
                  <AlertCircle className="h-4 w-4" />
                ) : (
                  <ScanLine className="h-4 w-4" />
                )}
                {statusMessage}
              </div>
            )}

            <div className="flex flex-col items-center text-center py-6">
              <div className="h-20 w-20 rounded-2xl bg-accent/10 grid place-items-center mb-4">
                <ScanLine className="h-9 w-9 text-accent" />
              </div>
              <div className="font-display text-xl">Scan or enter ID</div>
              <p className="text-sm text-muted-foreground mt-1.5 max-w-xs">
                Point the scanner at a member's QR or type their ID below.
              </p>
              <div className="w-full mt-5 flex gap-2">
                <Input
                  placeholder="M-1042"
                  className="bg-background"
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isLoading}
                />
                <Button
                  className="gap-1.5"
                  onClick={() => handleCheckIn("Manual")}
                  disabled={isLoading}
                >
                  <UserCheck className="h-4 w-4" />
                  {isLoading ? "Processing..." : "Check in/out"}
                </Button>
              </div>

              <div className="w-full mt-4 flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={handleScan}
                  disabled={isLoading}
                >
                  <QrCode className="h-4 w-4" />
                  Scan QR
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div className="font-display text-lg">Today's activity</div>
              <span className="text-xs text-muted-foreground">{checkIns.length} entries</span>
            </div>
            <ul className="divide-y divide-border -mx-2 max-h-96 overflow-y-auto">
              {checkIns.length === 0 ? (
                <li className="px-2 py-8 text-center text-muted-foreground">
                  No check-in activity today yet.
                </li>
              ) : (
                checkIns.map((c) => (
                  <li key={c.id} className="flex items-center justify-between px-2 py-3 text-sm">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-secondary grid place-items-center text-xs font-medium">
                        {c.memberName
                          .split(" ")
                          .map((p) => p[0])
                          .join("")}
                      </div>
                      <div>
                        <div className="font-medium">{c.memberName}</div>
                        <div className="text-xs text-muted-foreground">
                          {c.method} · {c.time}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                        c.status === "In"
                          ? "bg-success/10 text-success"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {c.status === "In" ? "Checked in" : "Checked out"}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
