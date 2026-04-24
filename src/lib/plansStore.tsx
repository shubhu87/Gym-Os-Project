import * as React from "react";
import { collection, doc, onSnapshot, setDoc, type DocumentData } from "firebase/firestore";
import { collections } from "@/lib/firebase/collections";
import { getFirebaseDb } from "@/lib/firebase/client";
import { plansRepo } from "@/lib/firebase/repos";
import { filterSystemSeedDocs } from "@/lib/firebase/systemDocs";

export type Plan = {
  id: string;
  name: string;
  price: number;
  cycle: "monthly" | "yearly" | "custom";
  durationMonths: number;
  description: string;
  features: string[];
};

type Ctx = {
  plans: Plan[];
  updatePlan: (id: string, patch: Partial<Omit<Plan, "id">>) => void;
  getPlanById: (id?: string) => Plan | undefined;
  getMemberPlanId: (userId?: string) => string;
  setMemberPlanId: (userId: string, planId: string) => void;
  adminPlanId: string;
  setAdminPlanId: (planId: string) => void;
};

const PlansContext = React.createContext<Ctx | null>(null);

export function PlansProvider({ children }: { children: React.ReactNode }) {
  const [plans, setPlans] = React.useState<Plan[]>([]);
  const [memberPlanByUserId, setMemberPlanByUserId] = React.useState<Record<string, string>>({});
  const [adminPlanId, setAdminPlanId] = React.useState("standard");

  React.useEffect(() => {
    const db = getFirebaseDb();
    if (!db) return;

    void plansRepo.list().then((next) => {
      setPlans(next);
    });
    const unsubPlansRepo = plansRepo.subscribe((next) => {
      setPlans(next);
    });
    const unsubPlans = onSnapshot(collection(db, collections.plans), (snap) => {
      const next = filterSystemSeedDocs(snap.docs.map((d) => d.data() as Plan));
      setPlans(next);
    });
    const unsubAdmin = onSnapshot(
      doc(db, collections.appSettings, "admin-subscription"),
      (snap) => {
        const data = snap.data() as { planId?: string } | undefined;
        if (data?.planId) setAdminPlanId(data.planId);
      },
    );
    const unsubMembers = onSnapshot(collection(db, collections.subscriptions), (snap) => {
      const mapping: Record<string, string> = {};
      snap.docs.forEach((d) => {
        const data = d.data() as DocumentData;
        if (typeof data.userId === "string" && typeof data.planId === "string") {
          mapping[data.userId] = data.planId;
        }
      });
      setMemberPlanByUserId(mapping);
    });
    return () => {
      unsubPlans();
      unsubPlansRepo();
      unsubAdmin();
      unsubMembers();
    };
  }, []);

  const updatePlan = React.useCallback((id: string, patch: Partial<Omit<Plan, "id">>) => {
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    const db = getFirebaseDb();
    if (db) void setDoc(doc(db, collections.plans, id), { id, ...patch }, { merge: true });
  }, []);

  const getPlanById = React.useCallback((id?: string) => plans.find((p) => p.id === id), [plans]);

  const getMemberPlanId = React.useCallback(
    (userId?: string) => {
      if (!userId) return plans[0]?.id ?? "";
      return memberPlanByUserId[userId] ?? plans[0]?.id ?? "";
    },
    [memberPlanByUserId, plans],
  );

  const setMemberPlanId = React.useCallback((userId: string, planId: string) => {
    setMemberPlanByUserId((prev) => ({ ...prev, [userId]: planId }));
    const db = getFirebaseDb();
    if (db)
      void setDoc(doc(db, collections.subscriptions, userId), { userId, planId }, { merge: true });
  }, []);

  const setAdminPlanIdWithSync = React.useCallback((planId: string) => {
    setAdminPlanId(planId);
    const db = getFirebaseDb();
    if (db)
      void setDoc(
        doc(db, collections.appSettings, "admin-subscription"),
        { planId },
        { merge: true },
      );
  }, []);

  const value = React.useMemo(
    () => ({
      plans,
      updatePlan,
      getPlanById,
      getMemberPlanId,
      setMemberPlanId,
      adminPlanId,
      setAdminPlanId: setAdminPlanIdWithSync,
    }),
    [
      plans,
      updatePlan,
      getPlanById,
      getMemberPlanId,
      setMemberPlanId,
      adminPlanId,
      setAdminPlanIdWithSync,
    ],
  );

  return <PlansContext.Provider value={value}>{children}</PlansContext.Provider>;
}

export function usePlans() {
  const ctx = React.useContext(PlansContext);
  if (!ctx) throw new Error("usePlans must be used inside <PlansProvider>");
  return ctx;
}

export function planDurationLabel(plan: Plan) {
  if (plan.cycle === "yearly") return "year";
  if (plan.durationMonths <= 1) return "month";
  return `${plan.durationMonths} months`;
}
