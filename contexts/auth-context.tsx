import createContextHook from '@nkzw/create-context-hook';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';

interface User {
  id: string;
  email: string;
  name: string;
}

export const [AuthProvider, useAuth] = createContextHook(() => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Load initial session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      loadUserProfile(session?.user);
      setIsLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      loadUserProfile(session?.user);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load user profile from profiles table
  const loadUserProfile = async (authUser: SupabaseUser | null) => {
    if (!authUser) {
      setUser(null);
      return;
    }

    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('name')
        .eq('id', authUser.id)
        .single();

      if (error) {
        console.error('[Auth] Error loading profile:', error);
        // Fallback to email if profile not found
        setUser({
          id: authUser.id,
          email: authUser.email || '',
          name: authUser.email?.split('@')[0] || 'User',
        });
        return;
      }

      setUser({
        id: authUser.id,
        email: authUser.email || '',
        name: profile?.name || authUser.email?.split('@')[0] || 'User',
      });
    } catch (error: any) {
      console.error('[Auth] Error loading profile:', error);
      setUser({
        id: authUser.id,
        email: authUser.email || '',
        name: authUser.email?.split('@')[0] || 'User',
      });
    }
  };

  const register = async (email: string, password: string, name: string) => {
    setIsRegistering(true);
    setRegisterError(null);

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
          },
        },
      });

      if (authError) {
        throw authError;
      }

      if (!authData.user) {
        throw new Error('Failed to create user');
      }

      // Update profile with name (in case trigger didn't work)
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ name })
        .eq('id', authData.user.id);

      if (profileError) {
        console.warn('[Auth] Could not update profile:', profileError);
      }

      // Profile will be loaded via onAuthStateChange
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to register';
      setRegisterError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsRegistering(false);
    }
  };

  const login = async (email: string, password: string) => {
    setIsLoggingIn(true);
    setLoginError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw error;
      }

      // Session and user will be loaded via onAuthStateChange
    } catch (error: any) {
      const errorMessage = error.message || 'Invalid email or password';
      setLoginError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const logout = async () => {
    setIsLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        throw error;
      }

      setUser(null);
      setSession(null);
    } catch (error: any) {
      console.error('[Auth] Logout error:', error);
      throw error;
    } finally {
      setIsLoggingOut(false);
    }
  };

  return {
    user,
    isAuthenticated: !!session && !!user,
    isLoading,
    register,
    login,
    logout,
    isRegistering,
    isLoggingIn,
    isLoggingOut,
    registerError,
    loginError,
  };
});
