import * as React from "react";
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  type DocumentData,
} from "firebase/firestore";
import { collections } from "@/lib/firebase/collections";
import { getFirebaseDb } from "@/lib/firebase/client";
import { useFirebaseBackend } from "@/lib/firebase/config";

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

const plansSeed: Plan[] = [
  {
    id: "lite",
    name: "Lite",
    price: 49,
    cycle: "monthly",
    durationMonths: 1,
    description: "For casual members and basic access.",
    features: ["Gym floor access", "2 classes / week", "Basic support"],
  },
  {
    id: "standard",
    name: "Standard",
    price: 89,
    cycle: "monthly",
    durationMonths: 1,
    description: "Balanced plan for regular training.",
    features: ["Unlimited gym access", "5 classes / week", "Priority slots"],
  },
  {
    id: "elite",
    name: "Elite",
    price: 149,
    cycle: "monthly",
    durationMonths: 1,
    description: "Full experience with premium access.",
    features: ["Unlimited classes", "Guest passes", "Coach support"],
  },
];

const PlansContext = React.createContext<Ctx | null>(null);

export function PlansProvider({ children }: { children: React.ReactNode }) {
  const [plans, setPlans] = React.useState<Plan[]>(plansSeed);
  const [memberPlanByUserId, setMemberPlanByUserId] = React.useState<Record<string, string>>({});
  const [adminPlanId, setAdminPlanId] = React.useState("standard");

  React.useEffect(() => {
    if (!useFirebaseBackend) return;
    const db = getFirebaseDb();
    if (!db) return;

    const unsubPlans = onSnapshot(collection(db, collections.plans), (snap) => {
      const next = snap.docs.map((d) => d.data() as Plan);
      if (next.length) setPlans(next);
    });
    const unsubAdmin = onSnapshot(doc(db, collections.appSettings, "admin-subscription"), (snap) => {
      const data = snap.data() as { planId?: string } | undefined;
      if (data?.planId) setAdminPlanId(data.planId);
    });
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
      unsubAdmin();
      unsubMembers();
    };
  }, []);

  React.useEffect(() => {
    if (!useFirebaseBackend) return;
    const db = getFirebaseDb();
    if (!db) return;
    // Seed plans on empty project so first run works without manual console setup.
    const unsub = onSnapshot(collection(db, collections.plans), async (snap) => {
      if (!snap.empty) return;
      await Promise.all(plansSeed.map((plan) => setDoc(doc(db, collections.plans, plan.id), plan)));
    });
    return () => unsub();
  }, []);

  const updatePlan = React.useCallback((id: string, patch: Partial<Omit<Plan, "id">>) => {
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    if (useFirebaseBackend) {
      const db = getFirebaseDb();
      if (db) void setDoc(doc(db, collections.plans, id), { id, ...patch }, { merge: true });
    }
  }, []);

  const getPlanById = React.useCallback((id?: string) => plans.find((p) => p.id === id), [plans]);

  const getMemberPlanId = React.useCallback(
    (userId?: string) => {
      if (!userId) return "elite";
      return memberPlanByUserId[userId] ?? "elite";
    },
    [memberPlanByUserId],
  );

  const setMemberPlanId = React.useCallback((userId: string, planId: string) => {
    setMemberPlanByUserId((prev) => ({ ...prev, [userId]: planId }));
    if (useFirebaseBackend) {
      const db = getFirebaseDb();
      if (db) void setDoc(doc(db, collections.subscriptions, userId), { userId, planId }, { merge: true });
    }
  }, []);

  const setAdminPlanIdWithSync = React.useCallback((planId: string) => {
    setAdminPlanId(planId);
    if (useFirebaseBackend) {
      const db = getFirebaseDb();
      if (db)
        void setDoc(doc(db, collections.appSettings, "admin-subscription"), { planId }, { merge: true });
    }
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
    [plans, updatePlan, getPlanById, getMemberPlanId, setMemberPlanId, adminPlanId, setAdminPlanIdWithSync],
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
