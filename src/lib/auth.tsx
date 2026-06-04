import * as React from "react";
import { deleteApp, initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword as firebaseUpdatePassword,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase/client";
import { ensureFirestoreSchemaForUser } from "@/lib/firebase/bootstrap";
import { collections } from "@/lib/firebase/collections";
import {
  firebaseConfig,
  hasFirebaseConfig,
  isConfiguredSuperadminEmail,
  superadminEmails,
  useFirebaseBackend,
} from "@/lib/firebase/config";

// ─────────────────────────────────────────────────────────────────────────────
// Auth context shared across the app.
// The shape below is what every component already consumes, so keep it stable.
// ─────────────────────────────────────────────────────────────────────────────

export type Role = "admin" | "member" | "superadmin";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  gymId?: string;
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
    gymId?: string;
  }) => Promise<string | undefined>;
  deleteMemberAccountData: (input: { userId?: string; email: string }) => Promise<void>;
  repairCurrentUserProfile: (preferredRole?: Role) => Promise<AuthUser | null>;
  provisionAdminProfile: (input: {
    gymName?: string;
    name: string;
    email: string;
    password: string;
    subscriptionMonths: number;
    subscriptionAmount: number;
  }) => Promise<void>;
  revokeAdminAccess: (input: { uid?: string; email: string; gymId?: string }) => Promise<void>;
  sendAdminPasswordReset: (input: { email: string }) => Promise<void>;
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
          const profile = await getFirebaseProfileForBoot(fbUser);
          setUser(profile);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        } catch (error) {
          if (isAuthAccessRevokedError(error)) {
            clearStoredAuthUser();
            setUser(null);
            await firebaseSignOut(auth).catch(() => undefined);
            return;
          }
          if (!isOfflineFirestoreError(error)) {
            clearStoredAuthUser();
            setUser(null);
            return;
          }
          // Prevent auth boot from hanging when Firestore temporarily goes offline.
          // Keep session usable with a minimal fallback profile until backend recovers.
          if (fbUser) {
            const fallbackRole = getBootFallbackRole(fbUser);
            const fallback: AuthUser = {
              id: fbUser.uid,
              email: fbUser.email ?? "",
              name: fbUser.displayName ?? "User",
              role: fallbackRole,
              gymId: undefined,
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

  const signIn = React.useCallback<AuthState["signIn"]>(
    async ({ email, password, role, name }) => {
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
            cachedUser.role === role &&
            !(role === "admin" && !cachedUser.gymId)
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
                gymId: undefined,
              };
            } else {
              throw profileError;
            }
          }
          if (
            role === "superadmin" &&
            profile.role !== "superadmin" &&
            isConfiguredSuperadminEmail(normalized) &&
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
          if (profile.role !== role)
            throw new Error("Use the correct login portal for this account.");
          setUser(profile);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
          return profile;
        } catch (error) {
          if (isAuthAccessRevokedError(error)) {
            clearStoredAuthUser();
            setUser(null);
            await firebaseSignOut(auth).catch(() => undefined);
            throw error;
          }

          const code = getFirebaseAuthErrorCode(error);
          if (import.meta.env.DEV) {
            console.error("Firebase sign-in failed", {
              role,
              code: code || "unknown",
              projectId: firebaseConfig.projectId ?? "missing",
              authDomain: firebaseConfig.authDomain ?? "missing",
              email: normalized,
              expectedSuperadminEmails: getConfiguredSuperadminLabel(),
              error,
            });
          }

          if (role === "member") {
            if (code === "auth/user-not-found") {
              throw new Error(
                "Member account not found. Ask your gym admin to create your login in Firebase.",
              );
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
            if (code === "auth/user-disabled") {
              throw new Error(
                "The superadmin account exists in Firebase Authentication, but it is disabled.",
              );
            }
            if (code === "auth/invalid-api-key") {
              throw new Error(
                `The Firebase Web API key does not match project ${getFirebaseProjectLabel()}. Verify VITE_FIREBASE_API_KEY and the selected Firebase web app.`,
              );
            }
            if (code === "auth/app-not-authorized") {
              throw new Error(
                `This app is not authorized to use Firebase Authentication for project ${getFirebaseProjectLabel()}. Verify the web app config and authorized app setup.`,
              );
            }
            if (code === "auth/configuration-not-found") {
              throw new Error(
                "Email/Password sign-in is not configured for this Firebase project. Enable it in Authentication > Sign-in method.",
              );
            }
            if (code === "auth/operation-not-allowed") {
              throw new Error("Email/Password sign-in is disabled in Firebase Authentication.");
            }
            if (code === "auth/too-many-requests") {
              throw new Error("Too many failed attempts. Please wait and try again.");
            }
            throw new Error(
              `Superadmin login failed for Firebase project ${getFirebaseProjectLabel()}${code ? ` (${code})` : ""}. Verify VITE_FIREBASE_* keys, enable Email/Password in Firebase Authentication, and confirm ${getConfiguredSuperadminLabel()} exists in Firebase Auth.`,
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
    },
    [accounts, persistAccounts],
  );

  const signOut = React.useCallback(() => {
    if (useFirebaseBackend) {
      const auth = getFirebaseAuth();
      if (auth) void firebaseSignOut(auth);
    }
    clearStoredAuthUser();
    setUser(null);
  }, []);

  const updateProfile = React.useCallback(
    (input: { name: string; email: string }) => {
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
    },
    [accounts, persistAccounts],
  );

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
      gymId?: string;
    }) => {
      if (useFirebaseBackend) {
        const db = getFirebaseDb();
        if (!db) throw new Error("Firebase is not configured.");
        const email = normalizeEmail(input.email);
        const now = new Date().toISOString();
        const gymId = input.gymId?.trim();

        if (input.userId) {
          await setDoc(
            doc(db, collections.users, input.userId),
            {
              uid: input.userId,
              email,
              name: input.name.trim(),
              role: "member",
              gymId,
              locale: "en-IN",
              timezone: "Asia/Kolkata",
              status: "active",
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

        let localId: string;
        try {
          ({ localId } = await firebaseAuthSignUpRest({
            email,
            password: input.password.trim(),
          }));
        } catch (error) {
          if (
            error instanceof Error &&
            error.message === "An account with this email already exists in Firebase Auth."
          ) {
            localId = await recoverExistingFirebaseAuthUserId({
              email,
              password: input.password.trim(),
            });
          } else {
            throw error;
          }
        }

        await setDoc(doc(db, collections.users, localId), {
          uid: localId,
          email,
          name: input.name.trim(),
          role: "member",
          gymId,
          locale: "en-IN",
          timezone: "Asia/Kolkata",
          status: "active",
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
        const userQuery = query(
          collection(db, collections.users),
          where("email", "==", normalized),
        );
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

  const repairCurrentUserProfile = React.useCallback(
    async (preferredRole?: Role) => {
      if (!useFirebaseBackend) return user;
      const auth = getFirebaseAuth();
      const fbUser = auth?.currentUser;
      if (!fbUser) return null;
      const repaired = await getOrCreateFirebaseProfile(
        fbUser,
        preferredRole ?? user?.role ?? getBootFallbackRole(fbUser),
      );
      setUser(repaired);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(repaired));
      return repaired;
    },
    [user],
  );

  const revokeAdminAccess = React.useCallback(
    async (input: { uid?: string; email: string; gymId?: string }) => {
      const email = normalizeEmail(input.email);
      if (!email) throw new Error("Admin email is required.");

      if (useFirebaseBackend) {
        const db = getFirebaseDb();
        if (!db) throw new Error("Firebase is not configured.");

        let adminUid = input.uid?.trim();
        if (!adminUid) {
          const userQuery = query(collection(db, collections.users), where("email", "==", email));
          const snap = await getDocs(userQuery);
          adminUid = snap.docs[0]?.id;
        }
        if (!adminUid) throw new Error("Admin account not found.");

        const userRef = doc(db, collections.users, adminUid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) throw new Error("Admin profile not found.");

        const userData = userSnap.data() as { role?: Role; gymId?: string; status?: string };
        if (userData.role !== "admin") {
          throw new Error("Only admin accounts can be removed from this panel.");
        }
        if (!isActiveUserStatus(userData.status)) {
          throw new Error("This admin account has already been removed.");
        }

        const now = new Date().toISOString();
        const pendingRef = doc(db, collections.pendingAdmins, normalizedEmailId(email));
        const pendingSnap = await getDoc(pendingRef);
        const subscriptionsSnap = await getDocs(
          query(collection(db, collections.subscriptions), where("adminUid", "==", adminUid)),
        );

        const writes: Promise<unknown>[] = [
          setDoc(
            userRef,
            {
              status: "suspended",
              updatedAt: now,
            },
            { merge: true },
          ),
        ];

        if (pendingSnap.exists()) {
          writes.push(
            setDoc(
              pendingRef,
              {
                subscriptionActive: false,
                subscriptionEndsAt: now,
                status: "removed",
                updatedAt: now,
              },
              { merge: true },
            ),
          );
        }

        subscriptionsSnap.docs.forEach((subscriptionDoc) => {
          writes.push(
            setDoc(
              doc(db, collections.subscriptions, subscriptionDoc.id),
              {
                status: "cancelled",
                endsAt: now,
                autoRenew: false,
                updatedAt: now,
              },
              { merge: true },
            ),
          );
        });

        await Promise.all(writes);
        return;
      }

      const existing = accounts.find(
        (account) => account.role === "admin" && normalizeEmail(account.email) === email,
      );
      if (!existing) throw new Error("Admin account not found.");
      persistAccounts(accounts.filter((account) => account.id !== existing.id));
    },
    [accounts, persistAccounts],
  );

  const sendAdminPasswordReset = React.useCallback(
    async (input: { email: string }) => {
      const email = normalizeEmail(input.email);
      if (!email) throw new Error("Admin email is required.");

      if (useFirebaseBackend) {
        const auth = getFirebaseAuth();
        if (!auth) throw new Error("Firebase Auth is not configured.");
        await sendPasswordResetEmail(auth, email);
        return;
      }

      const existing = accounts.find(
        (account) => account.role === "admin" && normalizeEmail(account.email) === email,
      );
      if (!existing) throw new Error("Admin account not found.");
    },
    [accounts],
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
      repairCurrentUserProfile,
      revokeAdminAccess,
      sendAdminPasswordReset,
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
          const gymName = input.gymName?.trim() || "Unnamed Gym";
          const gymId = buildGymId(localId, email);

          await setDoc(doc(db, collections.users, localId), {
            uid: localId,
            email,
            name: input.name.trim(),
            role: "admin",
            gymId,
            gymName,
            locale: "en-IN",
            timezone: "Asia/Kolkata",
            status: "active",
            createdAt: now,
            updatedAt: now,
          });

          await setDoc(doc(db, collections.gyms, gymId), {
            id: gymId,
            name: gymName,
            slug: slugify(gymName),
            ownerAdminUid: localId,
            status: "active",
            contactEmail: email,
            country: "IN",
            timezone: "Asia/Kolkata",
            currency: "INR",
            createdAt: now,
            updatedAt: now,
          });

          await setDoc(
            doc(db, collections.pendingAdmins, normalizedEmailId(email)),
            {
              uid: localId,
              gymId,
              gymName,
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
      repairCurrentUserProfile,
      revokeAdminAccess,
      sendAdminPasswordReset,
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
      gymId: undefined,
    } satisfies AuthUser;
  }
  const ref = doc(db, collections.users, fbUser.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data() as {
      email: string;
      name: string;
      role: Role;
      gymId?: string;
      status?: string;
    };
    assertProfileAccess(data);
    if (data.role !== fallbackRole) {
      throw new Error("Use the correct login portal for this account.");
    }
    if (
      isConfiguredSuperadminEmail(fbUser.email) &&
      data.role !== "superadmin"
    ) {
      await setDoc(
        ref,
        {
          role: "superadmin",
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );
      const repaired = await ensureFirestoreSchemaForUser({
        uid: fbUser.uid,
        email: data.email,
        name: data.name,
        role: "superadmin",
        gymId: data.gymId,
      });
      return {
        id: fbUser.uid,
        email: repaired.email,
        name: repaired.name,
        role: "superadmin",
        gymId: repaired.gymId,
      } satisfies AuthUser;
    }
    const repaired = await ensureFirestoreSchemaForUser({
      uid: fbUser.uid,
      email: data.email,
      name: data.name,
      role: data.role,
      gymId: data.gymId,
    });
    return {
      id: fbUser.uid,
      email: repaired.email,
      name: repaired.name,
      role: repaired.role as Role,
      gymId: repaired.gymId,
    } satisfies AuthUser;
  }
  const repaired = await ensureFirestoreSchemaForUser({
    uid: fbUser.uid,
    email: fbUser.email ?? "",
    name: fallbackName ?? fbUser.displayName ?? "User",
    role: isConfiguredSuperadminEmail(fbUser.email) ? "superadmin" : fallbackRole,
  });
  return {
    id: fbUser.uid,
    email: repaired.email,
    name: repaired.name,
    role: repaired.role as Role,
    gymId: repaired.gymId,
  } satisfies AuthUser;
}

async function getFirebaseProfileForBoot(fbUser: User) {
  const db = getFirebaseDb();
  if (!db) {
    return {
      id: fbUser.uid,
      email: fbUser.email ?? "",
      name: fbUser.displayName ?? "User",
      role: getBootFallbackRole(fbUser),
      gymId: undefined,
    } satisfies AuthUser;
  }

  const ref = doc(db, collections.users, fbUser.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return getOrCreateFirebaseProfile(fbUser, getBootFallbackRole(fbUser));
  }

  const data = snap.data() as {
    email?: string;
    name?: string;
    role?: Role;
    gymId?: string;
    status?: string;
  };
  assertProfileAccess(data);
  const role =
    isConfiguredSuperadminEmail(fbUser.email) ? "superadmin" : (data.role ?? getBootFallbackRole(fbUser));
  const repaired = await ensureFirestoreSchemaForUser({
    uid: fbUser.uid,
    email: data.email ?? fbUser.email ?? "",
    name: data.name ?? fbUser.displayName ?? "User",
    role,
    gymId: data.gymId,
  });

  return {
    id: fbUser.uid,
    email: repaired.email,
    name: repaired.name,
    role: repaired.role as Role,
    gymId: repaired.gymId,
  } satisfies AuthUser;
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

function getFirebaseAuthErrorCode(error: unknown) {
  return typeof error === "object" &&
    error &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
    ? (error as { code: string }).code
    : "";
}

function getFirebaseProjectLabel() {
  return firebaseConfig.projectId ?? firebaseConfig.authDomain ?? "unknown";
}

function buildGymId(uid: string, email: string) {
  return `gym_${slugify(email.split("@")[0] || uid).slice(0, 24) || uid.slice(0, 12)}`;
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

function isActiveUserStatus(status?: string) {
  return !status || status === "active";
}

function assertProfileAccess(data: { role?: Role; status?: string }) {
  if (isActiveUserStatus(data.status)) return;
  throw createAuthAccessRevokedError(data.role);
}

function createAuthAccessRevokedError(role?: Role) {
  const accountLabel = role === "admin" ? "admin" : "account";
  const error = new Error(
    `This ${accountLabel} has been removed or disabled. Contact the superadmin.`,
  );
  error.name = "AuthAccessRevokedError";
  return error;
}

function isAuthAccessRevokedError(error: unknown) {
  return error instanceof Error && error.name === "AuthAccessRevokedError";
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

function getBootFallbackRole(fbUser: User): Role {
  const cached = getCachedAuthUser();
  if (
    cached &&
    (cached.id === fbUser.uid ||
      (!!cached.email &&
        !!fbUser.email &&
        cached.email.toLowerCase() === fbUser.email.toLowerCase()))
  ) {
    return cached.role;
  }
  if (isConfiguredSuperadminEmail(fbUser.email)) {
    return "superadmin";
  }
  return "member";
}

function getConfiguredSuperadminLabel() {
  if (!superadminEmails.length) return "the configured superadmin email";
  if (superadminEmails.length === 1) return superadminEmails[0];
  return `one of the configured superadmin emails (${superadminEmails.join(", ")})`;
}

function clearStoredAuthUser() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(LEGACY_STORAGE_KEY);
}

async function recoverExistingFirebaseAuthUserId(input: { email: string; password: string }) {
  const appName = `gymos-recovery-${Date.now()}`;
  const app = initializeApp(firebaseConfig, appName);
  const auth = getAuth(app);

  try {
    const creds = await signInWithEmailAndPassword(auth, input.email, input.password);
    return creds.user.uid;
  } catch (error) {
    const code = getFirebaseAuthErrorCode(error);
    if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
      throw new Error(
        "This email already exists in Firebase Auth. Enter the existing member password to restore the Firestore profile.",
      );
    }
    throw error instanceof Error
      ? error
      : new Error("Unable to recover the existing Firebase account.");
  } finally {
    await auth.signOut().catch(() => undefined);
    await deleteApp(app).catch(() => undefined);
  }
}
