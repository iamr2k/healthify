import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import { getUser, createUser, updateUser } from "@/lib/firestore";
import type { AppUser } from "@/lib/types";

const BOOTSTRAP_ADMIN_EMAIL = "rahulbabu101@gmail.com";

interface AuthContextType {
  firebaseUser: User | null;
  appUser: AppUser | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshAppUser: () => Promise<void>;
  authError: string | null;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadAppUser = async (user: User) => {
    try {
      let profile = await getUser(user.uid);
      if (!profile) {
        const isAdmin = user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
        profile = {
          uid: user.uid,
          name: user.displayName ?? "",
          phone: "",
          email: user.email ?? "",
          photoURL: user.photoURL ?? undefined,
          role: isAdmin ? "admin" : "patient",
          status: isAdmin ? "approved" : "pending",
          createdAt: new Date().toISOString(),
        };
        await createUser(profile);
      } else {
        // Auto-promote bootstrap admin if email matches
        if (
          user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL &&
          (profile.role !== "admin" || profile.status !== "approved")
        ) {
          await updateUser(user.uid, { role: "admin", status: "approved" }, user.uid, user.displayName ?? "");
          profile = { ...profile, role: "admin", status: "approved" };
        }
      }
      setAppUser(profile);
      setAuthError(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Database error";
      console.error("[Auth] loadAppUser failed:", msg);
      setAuthError(msg);
      // Build a fallback profile so the user isn't stuck
      setAppUser({
        uid: user.uid,
        name: user.displayName ?? "",
        phone: "",
        email: user.email ?? "",
        photoURL: user.photoURL ?? undefined,
        role: user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL ? "admin" : "patient",
        status: "approved",
        createdAt: new Date().toISOString(),
      });
    }
  };

  useEffect(() => {
    // Handle redirect result on mount (for signInWithRedirect flow)
    getRedirectResult(auth)
      .then(async (result) => {
        if (result?.user) {
          await loadAppUser(result.user);
          setFirebaseUser(result.user);
        }
      })
      .catch(() => {
        // Redirect result may error if no redirect was pending; ignore
      })
      .finally(() => {
        setLoading(false);
      });

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadAppUser(user);
      } else {
        setAppUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const signInWithGoogle = async () => {
    // Detect iframe: if window.self !== window.top, popup is unreliable
    const inIframe = window.self !== window.top;
    if (inIframe) {
      await signInWithRedirect(auth, googleProvider);
    } else {
      await signInWithPopup(auth, googleProvider);
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setAppUser(null);
  };

  const refreshAppUser = async () => {
    if (firebaseUser) {
      await loadAppUser(firebaseUser);
    }
  };

  return (
    <AuthContext.Provider value={{ firebaseUser, appUser, loading, signInWithGoogle, signOut, refreshAppUser, authError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
