import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, type Firestore } from "firebase/firestore";
import { firebaseConfig, hasFirebaseConfig, useFirebaseBackend } from "./config";

type FirebaseClientGlobals = {
  appInstance: ReturnType<typeof initializeApp> | null;
  dbInstance: Firestore | null;
};

const firebaseGlobals = globalThis as typeof globalThis & {
  __gymosFirebase?: FirebaseClientGlobals;
};

const shared = (firebaseGlobals.__gymosFirebase ??= {
  appInstance: null,
  dbInstance: null,
});

export function getFirebaseApp() {
  if (!useFirebaseBackend || !hasFirebaseConfig()) return null;
  if (shared.appInstance) return shared.appInstance;
  shared.appInstance = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return shared.appInstance;
}

export function getFirebaseAuth() {
  const app = getFirebaseApp();
  return app ? getAuth(app) : null;
}

export function getFirebaseDb() {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!shared.dbInstance) {
    // Auto long-polling avoids "client is offline" in restrictive networks/proxies/extensions.
    shared.dbInstance = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
      ignoreUndefinedProperties: true,
    });
  }
  return shared.dbInstance;
}
