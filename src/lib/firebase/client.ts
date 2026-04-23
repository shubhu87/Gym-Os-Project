import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, type Firestore } from "firebase/firestore";
import { firebaseConfig, hasFirebaseConfig, useFirebaseBackend } from "./config";

let appInstance: ReturnType<typeof initializeApp> | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseApp() {
  if (!useFirebaseBackend || !hasFirebaseConfig()) return null;
  if (!appInstance) appInstance = initializeApp(firebaseConfig);
  return appInstance;
}

export function getFirebaseAuth() {
  const app = getFirebaseApp();
  return app ? getAuth(app) : null;
}

export function getFirebaseDb() {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!dbInstance) {
    // Auto long-polling avoids "client is offline" in restrictive networks/proxies/extensions.
    dbInstance = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
      ignoreUndefinedProperties: true,
    });
  }
  return dbInstance;
}
