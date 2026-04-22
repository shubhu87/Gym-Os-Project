import * as React from "react";

// ─────────────────────────────────────────────────────────────────────────────
// Mock auth context. Replace the body of `signIn` / `signOut` with real
// backend calls when wiring your API. The shape below is what every
// component already consumes — keep it stable.
// ─────────────────────────────────────────────────────────────────────────────

export type Role = "admin" | "member";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

type AuthState = {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (input: { email: string; password: string; role: Role }) => Promise<AuthUser>;
  signOut: () => void;
};

const AuthContext = React.createContext<AuthState | null>(null);

const STORAGE_KEY = "forma.auth.user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [isLoading, setLoading] = React.useState(true);

  React.useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) setUser(JSON.parse(raw) as AuthUser);
    } catch {
      // ignore corrupt storage
    }
    setLoading(false);
  }, []);

  const signIn = React.useCallback<AuthState["signIn"]>(async ({ email, password, role }) => {
    // ⚠️ Mock only — wire to your backend here.
    await new Promise((r) => setTimeout(r, 450));
    if (!email || password.length < 4) {
      throw new Error("Enter a valid email and a password of 4+ characters.");
    }
    const next: AuthUser = {
      id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      email,
      name: email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      role,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setUser(next);
    return next;
  }, []);

  const signOut = React.useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }, []);

  const value = React.useMemo(
    () => ({ user, isLoading, signIn, signOut }),
    [user, isLoading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
