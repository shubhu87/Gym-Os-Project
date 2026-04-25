import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  type Firestore,
  type Query,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/client";
import { filterSystemSeedDocs } from "@/lib/firebase/systemDocs";

const STORAGE_KEY = "gymos.auth.user";
const LEGACY_STORAGE_KEY = "forma.auth.user";
const DOC_ID_FIELD = "__docId";

const gymScopedCollections = new Set([
  "members",
  "memberships",
  "invoices",
  "payments",
  "revenue",
  "trainers",
  "staff",
  "classes",
  "classBookings",
  "checkins",
  "inventory",
  "inventoryMovements",
  "assignments",
  "salaryRecords",
]);

export function collectionRepo<T extends { id: string }>(collectionName: string) {
  return {
    async list() {
      const db = getFirebaseDb();
      if (!db) return [] as T[];
      const scopedQuery = getScopedCollectionQuery(db, collectionName);
      if (!scopedQuery) return [] as T[];
      try {
        const snap = await getDocs(scopedQuery);
        return filterSystemSeedDocs(snap.docs.map((docSnap) => hydrateRow<T>(docSnap.id, docSnap.data())));
      } catch (error) {
        console.error(`Failed to list Firestore collection "${collectionName}"`, error);
        return [] as T[];
      }
    },
    subscribe(onData: (rows: T[]) => void) {
      const db = getFirebaseDb();
      if (!db) return () => {};
      const scopedQuery = getScopedCollectionQuery(db, collectionName);
      if (!scopedQuery) {
        onData([]);
        return () => {};
      }
      return onSnapshot(
        scopedQuery,
        (snap) => {
          onData(
            filterSystemSeedDocs(
              snap.docs.map((docSnap) => hydrateRow<T>(docSnap.id, docSnap.data())),
            ),
          );
        },
        (error) => {
          console.error(`Failed to subscribe to Firestore collection "${collectionName}"`, error);
          onData([]);
        },
      );
    },
    async upsert(row: T) {
      const db = getFirebaseDb();
      if (!db) return;
      const documentKey = getDocumentKey(row);
      await setDoc(doc(db, collectionName, documentKey), stripDocMetadata(row), { merge: true });
    },
    async remove(target: string | T) {
      const db = getFirebaseDb();
      if (!db) return;
      await deleteDoc(doc(db, collectionName, getDocumentKey(target)));
    },
  };
}

function getScopedCollectionQuery(db: Firestore, collectionName: string): Query {
  const collectionRef = collection(db, collectionName);
  if (!gymScopedCollections.has(collectionName)) {
    return collectionRef;
  }

  const authUser = getStoredAuthUser();
  if (!authUser || authUser.role === "superadmin") {
    return collectionRef;
  }

  const gymId = authUser.gymId?.trim();
  if (!gymId) {
    console.warn(`Skipping Firestore collection "${collectionName}" query because gymId is missing.`);
    return query(collectionRef, where("gymId", "==", "__missing_gym__"));
  }

  return query(collectionRef, where("gymId", "==", gymId));
}

function getStoredAuthUser(): { role?: string; gymId?: string } | null {
  if (typeof localStorage === "undefined") return null;

  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as { role?: string; gymId?: string };
  } catch {
    return null;
  }
}

function hydrateRow<T extends { id: string }>(docId: string, data: unknown) {
  const row = (data ?? {}) as Partial<T>;
  return {
    ...row,
    id: typeof row.id === "string" && row.id.trim() ? row.id : docId,
    [DOC_ID_FIELD]: docId,
  } as unknown as T;
}

function getDocumentKey<T extends { id: string }>(target: string | T) {
  if (typeof target === "string") {
    return target;
  }

  const row = target as T & { __docId?: string };
  return row.__docId?.trim() || row.id;
}

function stripDocMetadata<T extends { id: string }>(row: T) {
  const payload = { ...(row as T & { __docId?: string }) };
  delete payload.__docId;
  return payload as T;
}
