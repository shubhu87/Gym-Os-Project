import * as React from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword as firebaseUpdatePassword,
  type User,
} from "firebase/auth";
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase/client";
import { collections } from "@/lib/firebase/collections";
import { firebaseConfig, hasFirebaseConfig, superadminEmail, useFirebaseBackend } from "@/lib/firebase/config";

// ─────────────────────────────────────────────────────────────────────────────
// Mock auth context. Replace the body of `signIn` / `signOut` with real
// backend calls when wiring your API. The shape below is what every
// component already consumes — keep it stable.
// ─────────────────────────────────────────────────────────────────────────────

export type Role = "admin" | "member" | "superadmin";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

type Account = {
  id: string;
  email: string;
  name: string;
  role: Role;
  password: string;
};

type AuthState = {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (input: {
    email: string;
    password: string;
    role: Role;
    name?: string;
  }) => Promise<AuthUser>;
  signOut: () => void;
  updateProfile: (input: { name: string; email: string }) => void;
  updatePassword: (input: { currentPassword: string; newPassword: string }) => void;
  upsertMemberAccount: (input: {
    userId?: string;
    name: string;
    email: string;
    password?: string;
    previousEmail?: string;
  }) => Promise<string | undefined>;
  deleteMemberAccountData: (input: { userId?: string; email: string }) => Promise<void>;
  provisionAdminProfile: (input: {
    gymName?: string;
    name: string;
    email: string;
    password: string;
    subscriptionMonths: number;
    subscriptionAmount: number;
  }) => Promise<void>;
};

const AuthContext = React.createContext<AuthState | null>(null);

const STORAGE_KEY = "gymos.auth.user";
const LEGACY_STORAGE_KEY = "forma.auth.user";
const ACCOUNTS_KEY = "gymos.auth.accounts";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function toUser(account: Account): AuthUser {
  return {
    id: account.id,
    email: account.email,
    name: account.name,
    role: account.role,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [isLoading, setLoading] = React.useState(true);
  const [accounts, setAccounts] = React.useState<Account[]>([]);

  React.useEffect(() => {
    if (useFirebaseBackend) {
      const auth = getFirebaseAuth();
      if (!auth) {
        setLoading(false);
        return;
      }
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        try {
          if (!fbUser) {
            setUser(null);
            return;
          }
          const profile = await getOrCreateFirebaseProfile(fbUser);
          setUser(profile);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        } catch {
          // Prevent auth boot from hanging when Firestore profile read fails.
          // Keep session usable with a minimal fallback profile until backend recovers.
          if (fbUser) {
            const fallback: AuthUser = {
              id: fbUser.uid,
              email: fbUser.email ?? "",
              name: fbUser.displayName ?? "User",
              role:
                superadminEmail && (fbUser.email ?? "").toLowerCase() === superadminEmail
                  ? "superadmin"
                  : "admin",
            };
            setUser(fallback);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
          }
        } finally {
          setLoading(false);
        }
      });
      return () => unsub();
    }

    try {
      const raw =
        typeof window !== "undefined"
          ? localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY)
          : null;
      if (raw) {
        const parsed = JSON.parse(raw) as AuthUser;
        setUser(parsed);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      }
      const rawAccounts = typeof window !== "undefined" ? localStorage.getItem(ACCOUNTS_KEY) : null;
      if (rawAccounts) {
        const parsedAccounts = JSON.parse(rawAccounts) as Account[];
        setAccounts(parsedAccounts);
      }
    } catch {
      // ignore corrupt storage
    }
    setLoading(false);
  }, []);

  const persistAccounts = React.useCallback((next: Account[]) => {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
    setAccounts(next);
  }, []);

  const signIn = React.useCallback<AuthState["signIn"]>(async ({ email, password, role, name }) => {
    if (useFirebaseBackend) {
      const auth = getFirebaseAuth();
      if (!auth) throw new Error("Firebase Auth is not configured.");
      const db = getFirebaseDb();
      const normalized = normalizeEmail(email);

      try {
        const creds = await signInWithEmailAndPassword(auth, normalized, password);
        const cachedUser = getCachedAuthUser();
        if (
          cachedUser &&
          cachedUser.email.toLowerCase() === normalized &&
          cachedUser.role === role
        ) {
          setUser(cachedUser);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedUser));
          // Refresh profile in background without blocking navigation.
          if (db) {
            void getOrCreateFirebaseProfile(creds.user, role, name)
              .then((fresh) => {
                setUser(fresh);
                localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
              })
              .catch(() => undefined);
          }
          return cachedUser;
        }

        let profile: AuthUser;
        try {
          profile = await getOrCreateFirebaseProfile(creds.user, role, name);
        } catch (profileError) {
          if (isOfflineFirestoreError(profileError)) {
            profile = {
              id: creds.user.uid,
              email: normalized,
              name: name?.trim() || (role === "superadmin" ? "Superadmin" : "User"),
              role,
            };
          } else {
            throw profileError;
          }
        }
        if (
          role === "superadmin" &&
          profile.role !== "superadmin" &&
          superadminEmail &&
          normalized === superadminEmail &&
          db
        ) {
          const patched: AuthUser = { ...profile, role: "superadmin" };
          await setDoc(
            doc(db, collections.users, profile.id),
            {
              role: "superadmin",
              updatedAt: new Date().toISOString(),
            },
            { merge: true },
          );
          profile = patched;
        }
        if (profile.role !== role) throw new Error("Use the correct login portal for this account.");
        setUser(profile);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        return profile;
      } catch (error) {
        const code =
          typeof error === "object" &&
          error &&
          "code" in error &&
          typeof (error as { code?: unknown }).code === "string"
            ? (error as { code: string }).code
            : "";

        if (role === "member") {
          if (code === "auth/user-not-found") {
            throw new Error("Member account not found. Ask your gym admin to create your login in Firebase.");
          }
          if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
            throw new Error("Incorrect email or password.");
          }
          if (code === "auth/network-request-failed") {
            throw new Error("Network error. Check your connection and try again.");
          }
          throw new Error("Member account not found or invalid credentials.");
        }

        if (role === "superadmin") {
          if (code === "auth/network-request-failed" || isOfflineFirestoreError(error)) {
            throw new Error(
              "Network/Firestore is temporarily offline. Auth may succeed, but profile lookup failed. Check internet/firestore access and retry.",
            );
          }
          if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
            throw new Error(
              "Superadmin password is incorrect for this Firebase project. Reset or re-set the password in Firebase Auth.",
            );
          }
          if (code === "auth/user-not-found") {
            throw new Error(
              "Superadmin email is not registered in this Firebase project. Create it in Firebase Authentication first.",
            );
          }
          if (code === "auth/operation-not-allowed") {
            throw new Error("Email/Password sign-in is disabled in Firebase Authentication.");
          }
          if (code === "auth/too-many-requests") {
            throw new Error("Too many failed attempts. Please wait and try again.");
          }
          throw new Error(
            "Superadmin login failed due to Firebase configuration mismatch. Verify project keys and auth provider setup.",
          );
        }

        if (role === "admin") {
          if (code === "auth/user-not-found") {
            throw new Error(
              "No admin account exists for this email yet. Ask your superadmin to create the admin in the control center first.",
            );
          }
          if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
            throw new Error("Incorrect email or password.");
          }
          if (code === "auth/network-request-failed") {
            throw new Error("Network error. Check your connection and try again.");
          }
          if (code === "auth/operation-not-allowed") {
            throw new Error("Email/Password sign-in is disabled in Firebase Authentication.");
          }
          if (code === "auth/too-many-requests") {
            throw new Error("Too many failed attempts. Please wait and try again.");
          }
          throw new Error("Admin sign-in failed. Check your email/password and try again.");
        }

        throw error instanceof Error ? error : new Error("Sign in failed.");
      }
    }

    // ⚠️ Mock only — wire to your backend here.
    await new Promise((r) => setTimeout(r, 80));
    if (!email || password.length < 4) {
      throw new Error("Enter a valid email and a password of 4+ characters.");
    }
    const normalized = normalizeEmail(email);
    const existing = accounts.find((a) => normalizeEmail(a.email) === normalized);

    if (existing) {
      if (existing.role !== role) {
        throw new Error("Use the correct login portal for this account.");
      }
      if (existing.password !== password) {
        throw new Error("Incorrect password.");
      }
      const next = toUser(existing);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setUser(next);
      return next;
    }

      if (role === "member") {
      throw new Error("Member account not found. Ask admin to create your login.");
    }
      if (role === "superadmin") {
        throw new Error("Superadmin account not found or invalid credentials.");
      }

    const created: Account = {
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : String(Date.now() + Math.random()),
      email: normalized,
      name:
        name?.trim() ||
        normalized
          .split("@")[0]
          .replace(/[._-]/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()),
      role,
      password,
    };
    const nextAccounts = [created, ...accounts];
    persistAccounts(nextAccounts);
    const next = toUser(created);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setUser(next);
    return next;
  }, [accounts, persistAccounts]);

  const signOut = React.useCallback(() => {
    if (useFirebaseBackend) {
      const auth = getFirebaseAuth();
      if (auth) void firebaseSignOut(auth);
    }
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    setUser(null);
  }, []);

  const updateProfile = React.useCallback((input: { name: string; email: string }) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, name: input.name.trim(), email: normalizeEmail(input.email) };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      if (useFirebaseBackend) {
        const db = getFirebaseDb();
        if (db) {
          void setDoc(
            doc(db, collections.users, prev.id),
            {
              name: next.name,
              email: next.email,
              updatedAt: new Date().toISOString(),
            },
            { merge: true },
          );
        }
      }
      const nextAccounts = accounts.map((a) =>
        a.id === prev.id ? { ...a, name: next.name, email: next.email } : a,
      );
      persistAccounts(nextAccounts);
      return next;
    });
  }, [accounts, persistAccounts]);

  const updatePassword = React.useCallback(
    (input: { currentPassword: string; newPassword: string }) => {
      if (!user) throw new Error("Not signed in.");
      if (input.newPassword.length < 4) {
        throw new Error("New password must be at least 4 characters.");
      }
      if (useFirebaseBackend) {
        const auth = getFirebaseAuth();
        if (!auth?.currentUser) throw new Error("Session expired. Sign in again.");
        void firebaseUpdatePassword(auth.currentUser, input.newPassword);
        return;
      }
      const current = accounts.find((a) => a.id === user.id);
      if (!current || current.password !== input.currentPassword) {
        throw new Error("Current password is incorrect.");
      }
      const nextAccounts = accounts.map((a) =>
        a.id === user.id ? { ...a, password: input.newPassword } : a,
      );
      persistAccounts(nextAccounts);
    },
    [accounts, persistAccounts, user],
  );

  const upsertMemberAccount = React.useCallback(
    async (input: {
      userId?: string;
      name: string;
      email: string;
      password?: string;
      previousEmail?: string;
    }) => {
      if (useFirebaseBackend) {
        const db = getFirebaseDb();
        if (!db) throw new Error("Firebase is not configured.");
        const email = normalizeEmail(input.email);
        const now = new Date().toISOString();

        if (input.userId) {
          await setDoc(
            doc(db, collections.users, input.userId),
            {
              uid: input.userId,
              email,
              name: input.name.trim(),
              role: "member",
              locale: "en-IN",
              timezone: "Asia/Kolkata",
              updatedAt: now,
            },
            { merge: true },
          );
          return input.userId;
        }

        if (!input.password || input.password.trim().length < 4) {
          throw new Error("Set a member password of at least 4 characters.");
        }

        if (!hasFirebaseConfig() || !firebaseConfig.apiKey) {
          throw new Error("Missing VITE_FIREBASE_API_KEY — cannot create member accounts.");
        }

        const { localId } = await firebaseAuthSignUpRest({
          email,
          password: input.password.trim(),
        });

        await setDoc(doc(db, collections.users, localId), {
          uid: localId,
          email,
          name: input.name.trim(),
          role: "member",
          locale: "en-IN",
          timezone: "Asia/Kolkata",
          createdAt: now,
          updatedAt: now,
        });

        return localId;
      }
      const normalized = normalizeEmail(input.email);
      const previous = input.previousEmail ? normalizeEmail(input.previousEmail) : undefined;
      const existing = accounts.find(
        (a) => a.role === "member" && normalizeEmail(a.email) === (previous ?? normalized),
      );

      if (existing) {
        const nextAccounts = accounts.map((a) =>
          a.id === existing.id
            ? {
                ...a,
                name: input.name.trim(),
                email: normalized,
                password: input.password?.trim() ? input.password : a.password,
              }
            : a,
        );
        persistAccounts(nextAccounts);
        return existing.id;
      }

      if (!input.password || input.password.trim().length < 4) {
        throw new Error("Set a member password of at least 4 characters.");
      }

      const created: Account = {
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : String(Date.now() + Math.random()),
        email: normalized,
        name: input.name.trim(),
        role: "member",
        password: input.password,
      };
      persistAccounts([created, ...accounts]);
      return created.id;
    },
    [accounts, persistAccounts],
  );

  const deleteMemberAccountData = React.useCallback(
    async (input: { userId?: string; email: string }) => {
      if (useFirebaseBackend) {
        const db = getFirebaseDb();
        if (!db) throw new Error("Firebase is not configured.");

        if (input.userId) {
          await deleteDoc(doc(db, collections.users, input.userId));
          await deleteDoc(doc(db, collections.subscriptions, input.userId));
          return;
        }

        const normalized = normalizeEmail(input.email);
        const userQuery = query(collection(db, collections.users), where("email", "==", normalized));
        const snap = await getDocs(userQuery);
        await Promise.all(
          snap.docs.flatMap((item) => [
            deleteDoc(doc(db, collections.users, item.id)),
            deleteDoc(doc(db, collections.subscriptions, item.id)),
          ]),
        );
        return;
      }

      const normalized = normalizeEmail(input.email);
      const nextAccounts = accounts.filter(
        (account) => !(account.role === "member" && normalizeEmail(account.email) === normalized),
      );
      persistAccounts(nextAccounts);
    },
    [accounts, persistAccounts],
  );

  const value = React.useMemo(
    () => ({
      user,
      isLoading,
      signIn,
      signOut,
      updateProfile,
      updatePassword,
      upsertMemberAccount,
      deleteMemberAccountData,
      provisionAdminProfile: async (input: {
        gymName?: string;
        name: string;
        email: string;
        password: string;
        subscriptionMonths: number;
        subscriptionAmount: number;
      }) => {
        const trimmedPassword = input.password.trim();
        if (trimmedPassword.length < 4) throw new Error("Password must be at least 4 characters.");
        if (useFirebaseBackend) {
          const email = normalizeEmail(input.email);
          const db = getFirebaseDb();
          if (!db) throw new Error("Firebase is not configured.");
          if (!hasFirebaseConfig() || !firebaseConfig.apiKey) {
            throw new Error("Missing VITE_FIREBASE_API_KEY — cannot create admin accounts.");
          }

          const { localId } = await firebaseAuthSignUpRest({
            email,
            password: trimmedPassword,
          });

          const now = new Date().toISOString();
          const subscriptionEndsAt = calculateEndDateIso(input.subscriptionMonths);

          await setDoc(doc(db, collections.users, localId), {
            uid: localId,
            email,
            name: input.name.trim(),
            role: "admin",
            gymName: input.gymName?.trim() || "Unnamed Gym",
            locale: "en-IN",
            timezone: "Asia/Kolkata",
            createdAt: now,
            updatedAt: now,
          });

          await setDoc(
            doc(db, collections.pendingAdmins, normalizedEmailId(email)),
            {
              uid: localId,
              gymName: input.gymName?.trim() || "Unnamed Gym",
              name: input.name.trim(),
              email,
              role: "admin",
              subscriptionActive: true,
              subscriptionMonths: input.subscriptionMonths,
              subscriptionAmount: input.subscriptionAmount,
              subscriptionStartedAt: now,
              subscriptionEndsAt,
              status: "active",
              onboardedAt: now,
              createdAt: now,
              updatedAt: now,
            },
            { merge: true },
          );
          return;
        }
        const created: Account = {
          id:
            typeof crypto !== "undefined" && crypto.randomUUID
              ? crypto.randomUUID()
              : String(Date.now() + Math.random()),
          email: normalizeEmail(input.email),
          name: input.name.trim(),
          role: "admin",
          password: trimmedPassword,
        };
        persistAccounts([created, ...accounts]);
      },
    }),
    [
      user,
      isLoading,
      signIn,
      signOut,
      updateProfile,
      updatePassword,
      upsertMemberAccount,
      deleteMemberAccountData,
      persistAccounts,
      accounts,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

async function getOrCreateFirebaseProfile(
  fbUser: User,
  fallbackRole: Role = "member",
  fallbackName?: string,
) {
  const db = getFirebaseDb();
  if (!db) {
    return {
      id: fbUser.uid,
      email: fbUser.email ?? "",
      name: fallbackName ?? fbUser.displayName ?? "User",
      role: fallbackRole,
    } satisfies AuthUser;
  }
  const ref = doc(db, collections.users, fbUser.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data() as { email: string; name: string; role: Role };
    if (data.role !== fallbackRole) {
      throw new Error("Use the correct login portal for this account.");
    }
    if (superadminEmail && (fbUser.email ?? "").toLowerCase() === superadminEmail && data.role !== "superadmin") {
      await setDoc(
        ref,
        {
          role: "superadmin",
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );
      return { id: fbUser.uid, email: data.email, name: data.name, role: "superadmin" } satisfies AuthUser;
    }
    return { id: fbUser.uid, email: data.email, name: data.name, role: data.role } satisfies AuthUser;
  }
  const next = {
    id: fbUser.uid,
    email: fbUser.email ?? "",
    name: fallbackName ?? fbUser.displayName ?? "User",
    role:
      superadminEmail && (fbUser.email ?? "").toLowerCase() === superadminEmail
        ? ("superadmin" as Role)
        : fallbackRole,
  } satisfies AuthUser;
  await setDoc(ref, {
    uid: next.id,
    email: next.email,
    name: next.name,
    role: next.role,
    locale: "en-IN",
    timezone: "Asia/Kolkata",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  return next;
}

type FirebaseAuthRestError = { error?: { message?: string; errors?: { message?: string }[] } };

async function firebaseAuthSignUpRest(input: { email: string; password: string }) {
  const apiKey = firebaseConfig.apiKey;
  if (!apiKey) throw new Error("Missing Firebase Web API key.");

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: input.email,
        password: input.password,
        returnSecureToken: true,
      }),
    },
  );

  const json = (await res.json()) as { localId?: string; error?: FirebaseAuthRestError["error"] };
  if (!res.ok || !json.localId) {
    const message = json.error?.message ?? "UNKNOWN_ERROR";
    if (message === "EMAIL_EXISTS") {
      throw new Error("An account with this email already exists in Firebase Auth.");
    }
    if (message === "WEAK_PASSWORD") {
      throw new Error("Password is too weak for Firebase. Choose a stronger password.");
    }
    if (message === "INVALID_EMAIL") {
      throw new Error("Invalid email address.");
    }
    throw new Error(`Could not create admin in Firebase Auth (${message}).`);
  }

  return { localId: json.localId };
}

function normalizedEmailId(email: string) {
  return email.replace(/[^a-z0-9]/gi, "_");
}

function calculateEndDateIso(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + Math.max(1, months));
  return d.toISOString();
}

function isOfflineFirestoreError(error: unknown) {
  if (!(error instanceof Error)) return false;
  return (
    error.message.includes("client is offline") ||
    error.message.includes("Failed to get document because the client is offline")
  );
}

function getCachedAuthUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}
