export const useFirebaseBackend = import.meta.env.VITE_USE_FIREBASE_BACKEND === "true";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function parseConfiguredSuperadminEmails(value?: string) {
  return Array.from(
    new Set(
      (value ?? "")
        .split(",")
        .map((email) => normalizeEmail(email))
        .filter(Boolean),
    ),
  );
}

export const superadminEmails = parseConfiguredSuperadminEmails(
  import.meta.env.VITE_SUPERADMIN_EMAIL as string | undefined,
);
export const superadminEmail = superadminEmails[0];

export function isConfiguredSuperadminEmail(email?: string | null) {
  if (!email) return false;
  return superadminEmails.includes(normalizeEmail(email));
}

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string | undefined,
};

export function hasFirebaseConfig() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId,
  );
}
