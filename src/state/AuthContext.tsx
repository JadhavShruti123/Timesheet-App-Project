/**
 * React Context that holds the signed-in user and session state.
 * On app start it checks SecureStore (or localStorage on web) so the user stays signed in.
 */

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { LoginCredentials, UserProfile } from '../types/timesheet';
import { signInRequest, verifySessionToken } from '../services/auth';
import { clearAuthSession, loadAuthSession, saveAuthSession } from '../services/storage';

interface AuthContextValue {
  user: UserProfile | null;
  isRestoring: boolean;
  isSigningIn: boolean;
  authError: string | null;
  signIn: (credentials: LoginCredentials) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const stored = await loadAuthSession();
        if (stored) {
          const validUser = await verifySessionToken(stored.token);
          if (active) {
            setUser(validUser);
          }
        }
      } catch {
        await clearAuthSession();
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsRestoring(false);
        }
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const signIn = async (credentials: LoginCredentials): Promise<boolean> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const session = await signInRequest(credentials);
      await saveAuthSession(session);
      setUser(session.user);
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to sign in. Please try again.';
      setAuthError(message);
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const signOut = async (): Promise<void> => {
    setAuthError(null);
    await clearAuthSession();
    setUser(null);
  };

  const clearAuthError = () => setAuthError(null);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isRestoring,
      isSigningIn,
      authError,
      signIn,
      signOut,
      clearAuthError,
    }),
    [user, isRestoring, isSigningIn, authError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
