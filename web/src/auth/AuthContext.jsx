import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { onIdTokenChanged, signOut } from "firebase/auth";
import { firebaseAuth } from "./firebaseClient";

const AuthContext = createContext(null);

const STORAGE_KEY = "gv-auth";

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (session) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, [session]);

  const logout = useCallback(async () => {
    setSession(null);
    try {
      await signOut(firebaseAuth);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(firebaseAuth, async (user) => {
      if (!user) {
        setSession(null);
        return;
      }

      try {
        const token = await user.getIdToken(true);
        setSession((prev) => ({
          token,
          uid: user.uid,
          user: {
            email: user.email || prev?.user?.email,
            name: user.displayName || prev?.user?.name || user.email,
            photoURL: user.photoURL || prev?.user?.photoURL,
          },
        }));
      } catch {
        // keep existing session if refresh fails
      }
    });

    return () => unsubscribe();
  }, []);

  const value = useMemo(
    () => ({
      session,
      setSession,
      isAuthed: Boolean(session?.token),
      logout,
    }),
    [session, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
