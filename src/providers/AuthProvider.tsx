/*
 * Keeps track of who is logged in and shares it with the whole app through React context.
 * Takes the app's screens as children, loads any saved session on startup, 
 * and listens for Supabase auth changes to keep the session current.
 * 
 * Any component can call useAuth() to get the session, the user, and isLoading, which is
 * true until the saved session has been checked. The session guard in the root layout uses
 * this to decide whether to show the auth stack or the tabs.
 */

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/utils/supabase";

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  /** true until the saved session has been loaded from storage */
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Provider
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load the session saved from a previous launch, if any.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setIsLoading(false);
    });

    // Keep the session in sync with logins, logouts and token refreshes.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return context;
}
