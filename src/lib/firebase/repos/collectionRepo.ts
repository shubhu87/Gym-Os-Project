import { collection, doc, getDocs, onSnapshot, setDoc, deleteDoc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/client";
import { filterSystemSeedDocs } from "@/lib/firebase/systemDocs";

export function collectionRepo<T extends { id: string }>(collectionName: string) {
  return {
    async list() {
      const db = getFirebaseDb();
      if (!db) return [] as T[];
      const snap = await getDocs(collection(db, collectionName));
      return filterSystemSeedDocs(snap.docs.map((d) => d.data() as T));
    },
    subscribe(onData: (rows: T[]) => void) {
      const db = getFirebaseDb();
      if (!db) return () => {};
      return onSnapshot(collection(db, collectionName), (snap) => {
        onData(filterSystemSeedDocs(snap.docs.map((d) => d.data() as T)));
      });
    },
    async upsert(row: T) {
      const db = getFirebaseDb();
      if (!db) return;
      await setDoc(doc(db, collectionName, row.id), row, { merge: true });
    },
    async remove(id: string) {
      const db = getFirebaseDb();
      if (!db) return;
      await deleteDoc(doc(db, collectionName, id));
    },
  };
}
