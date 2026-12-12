import type { Session, User } from '@supabase/supabase-js';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { logError, toUserMessage } from '@/lib/errors';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import * as authService from '@/services/auth';
import type { Membership, Profile } from '@/types/database';

export type AuthStatus =
  | 'unconfigured'
  | 'loading'
  | 'signedOut'
  | 'needsSpace'
  | 'ready'
  | 'error';

interface AuthContextValue {
  status: AuthStatus;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  membership: Membership | null;
  error: string | null;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    displayName: string,
    email: string,
    password: string,
  ) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  refreshIdentity: (options?: { silent?: boolean }) => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);
  const syncing = useRef(false);

  const hydrate = useCallback(async (nextSession: Session | null) => {
    if (!mounted.current) return;
    setSession(nextSession);

    if (!nextSession?.user) {
      setProfile(null);
      setMembership(null);
      setError(null);
      setLoading(false);
      return;
    }

    syncing.current = true;
    try {
      const [nextProfile, nextMembership] = await Promise.all([
        authService.fetchProfile(nextSession.user.id),
        authService.fetchMembership(nextSession.user.id),
      ]);
      if (!mounted.current) return;
      setProfile(nextProfile);
      setMembership(nextMembership);
      setError(null);
    } catch (caught) {
      logError('auth-hydrate', caught);
      if (!mounted.current) return;
      setError(toUserMessage(caught));
    } finally {
      syncing.current = false;
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;

    if (!isSupabaseConfigured) {
      setLoading(false);
      return () => {
        mounted.current = false;
      };
    }

    void authService
      .getSession()
      .then((initial) => hydrate(initial))
      .catch((caught) => {
        logError('auth-session', caught);
        if (mounted.current) {
          setError(toUserMessage(caught));
          setLoading(false);
        }
      });

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'SIGNED_OUT') {
        void hydrate(null);
        return;
      }
      if (event === 'INITIAL_SESSION') return;
      void hydrate(nextSession);
    });

    return () => {
      mounted.current = false;
      data.subscription.unsubscribe();
    };
  }, [hydrate]);

  const refreshIdentity = useCallback(
    async (options?: { silent?: boolean }) => {
      const current = session ?? (await authService.getSession());
      if (!options?.silent) setLoading(true);
      await hydrate(current);
    },
    [hydrate, session],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      setError(null);
      const nextSession = await authService.signIn(email, password);
      await hydrate(nextSession);
    },
    [hydrate],
  );

  const signUp = useCallback(
    async (displayName: string, email: string, password: string) => {
      setError(null);
      const result = await authService.signUp(displayName, email, password);
      if (result.session) {
        await hydrate(result.session);
        return { needsConfirmation: false };
      }
      return { needsConfirmation: true };
    },
    [hydrate],
  );

  const signOut = useCallback(async () => {
    setError(null);
    await authService.signOut();
    await hydrate(null);
  }, [hydrate]);

  const updateDisplayName = useCallback(
    async (name: string) => {
      if (!session?.user) throw new Error('You need to sign in again.');
      const next = await authService.updateProfile(session.user.id, name);
      if (mounted.current) setProfile(next);
    },
    [session],
  );

  const clearError = useCallback(() => setError(null), []);

  const status: AuthStatus = !isSupabaseConfigured
    ? 'unconfigured'
    : loading
      ? 'loading'
      : error && !membership
        ? 'error'
        : !session
          ? 'signedOut'
          : !membership
            ? 'needsSpace'
            : 'ready';

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      user: session?.user ?? null,
      profile,
      membership,
      error,
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      refreshIdentity,
      updateDisplayName,
      clearError,
    }),
    [
      status,
      session,
      profile,
      membership,
      error,
      signIn,
      signUp,
      signOut,
      refreshIdentity,
      updateDisplayName,
      clearError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
