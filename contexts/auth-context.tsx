import createContextHook from '@nkzw/create-context-hook';
import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform, AppState, AppStateStatus } from 'react-native';

interface User {
  id: string;
  email: string;
  name: string;
  policyAccepted?: boolean;
  isPremium?: boolean;
  deletedAt?: string | null;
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
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [oauthError, setOAuthError] = useState<string | null>(null);
  const [isOtpSending, setIsOtpSending] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [isPasswordResetSending, setIsPasswordResetSending] = useState(false);
  const [isPasswordResetting, setIsPasswordResetting] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [passwordResetError, setPasswordResetError] = useState<string | null>(null);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const appState = useRef(AppState.currentState);
  const isRefreshingSession = useRef(false);
  const pendingSignUpPassword = useRef<string | null>(null);
  const pendingPolicyAccepted = useRef<boolean>(false);

  // Complete OAuth session in browser (needed for expo-web-browser)
  useEffect(() => {
    WebBrowser.maybeCompleteAuthSession();
  }, []);

  // Timeout for session operations so we never hang and leave the user on a black screen
  const SESSION_TIMEOUT_MS = 10000;

  const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> => {
    return Promise.race([
      promise,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Session check timed out')), ms)
      ),
    ]);
  };

  // Refresh session when app comes to foreground
  const refreshSession = async () => {
    if (isRefreshingSession.current) return;

    const timeoutPromise = new Promise<void>((resolve) => {
      setTimeout(() => resolve(), SESSION_TIMEOUT_MS);
    });

    const work = async () => {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error) {
        console.error('[Auth] Error refreshing session:', error);
        const { data: { session: freshSession } } = await supabase.auth.refreshSession();
        if (freshSession) {
          setSession(freshSession);
          await loadUserProfile(freshSession.user);
        } else {
          setSession(null);
          setUser(null);
        }
      } else {
        setSession(session);
        if (session) {
          await loadUserProfile(session.user);
        } else {
          setUser(null);
        }
      }
    };

    try {
      isRefreshingSession.current = true;
      await Promise.race([work(), timeoutPromise]);
    } catch (err) {
      console.error('[Auth] Error in refreshSession:', err);
    } finally {
      setIsLoading(false);
      isRefreshingSession.current = false;
    }
  };

  // Handle app state changes (background/foreground)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // App has come to the foreground, refresh session
        console.log('[Auth] App has come to the foreground, refreshing session');
        refreshSession();
      }

      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Load initial session
  useEffect(() => {
    let mounted = true;

    const initTimeout = new Promise<void>((resolve) => {
      setTimeout(() => resolve(), SESSION_TIMEOUT_MS);
    });

    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await withTimeout(
          supabase.auth.getSession(),
          SESSION_TIMEOUT_MS
        );

        if (!mounted) return;

        if (error) {
          console.error('[Auth] Error getting initial session:', error);
          setIsLoading(false);
          return;
        }

        setSession(session);
        if (session) {
          await loadUserProfile(session.user);
        } else {
          setUser(null);
        }
        if (mounted) setIsLoading(false);
      } catch (error) {
        console.error('[Auth] Error initializing auth:', error);
        if (mounted) setIsLoading(false);
      }
    };

    void Promise.race([initializeAuth(), initTimeout]).finally(() => {
      if (mounted) setIsLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      
      setSession(session);
      if (session) {
        await loadUserProfile(session.user);
      } else {
        setUser(null);
      }
      setIsLoading(false);
      
      // Handle OAuth callback
      if (_event === 'SIGNED_IN' && session) {
        setIsOAuthLoading(false);
        setOAuthError(null);
      }

      // Handle token refresh
      if (_event === 'TOKEN_REFRESHED' && session) {
        console.log('[Auth] Token refreshed');
        setSession(session);
      }

      // Handle signed out
      if (_event === 'SIGNED_OUT') {
        setSession(null);
        setUser(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load user profile from profiles table
  const loadUserProfile = async (authUser: SupabaseUser | null) => {
    if (!authUser) {
      setUser(null);
      return;
    }

    try {
      // Get name from user metadata first (OAuth providers usually set this)
      const userName = authUser.user_metadata?.name || 
                      authUser.user_metadata?.full_name ||
                      authUser.user_metadata?.display_name;

      // Try to get profile from database
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('name, policy_accepted, is_premium, deleted_at')
        .eq('id', authUser.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('[Auth] Error loading profile:', error);
      }

      if (profile?.deleted_at) {
        console.warn('[Auth] Soft-deleted account attempted to load, signing out');
        await supabase.auth.signOut();
        setSession(null);
        setUser(null);
        return;
      }

      // If profile doesn't exist and we have a name from OAuth, create profile
      if (error?.code === 'PGRST116' && userName) {
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({ id: authUser.id, name: userName });
        
        if (insertError) {
          console.warn('[Auth] Could not create profile:', insertError);
        }
      }

      // Update profile name if we have one from OAuth and it's different
      if (userName && profile && profile.name !== userName) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ name: userName })
          .eq('id', authUser.id);
        
        if (updateError) {
          console.warn('[Auth] Could not update profile:', updateError);
        }
      }

      setUser({
        id: authUser.id,
        email: authUser.email || '',
        name: profile?.name || userName || authUser.email?.split('@')[0] || 'User',
        policyAccepted: profile?.policy_accepted || false,
        isPremium: profile?.is_premium || false,
        deletedAt: profile?.deleted_at || null,
      });
    } catch (error: any) {
      console.error('[Auth] Error loading profile:', error);
      const userName = authUser.user_metadata?.name || 
                      authUser.user_metadata?.full_name ||
                      authUser.user_metadata?.display_name;
      setUser({
        id: authUser.id,
        email: authUser.email || '',
        name: userName || authUser.email?.split('@')[0] || 'User',
      });
    }
  };

  const sendOtp = async (
    email: string,
    options: { name?: string; shouldCreateUser?: boolean } = {}
  ) => {
    const trimmedEmail = email.trim().toLowerCase();
    const payload: any = {
      email: trimmedEmail,
      options: {
        shouldCreateUser: options.shouldCreateUser ?? false,
      },
    };

    if (options.name) {
      payload.options.data = { name: options.name.trim() };
    }

    const { error } = await supabase.auth.signInWithOtp(payload);
    if (error) {
      throw error;
    }
  };

  const sendPasswordResetEmail = async (email: string) => {
    setIsPasswordResetSending(true);
    setPasswordResetError(null);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
      if (error) {
        throw error;
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to send password reset email';
      setPasswordResetError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsPasswordResetSending(false);
    }
  };

  const sendPasswordResetOtp = async (email: string) => {
    setIsPasswordResetSending(true);
    setPasswordResetError(null);

    try {
      await sendOtp(email, { shouldCreateUser: false });
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to send password reset OTP';
      setPasswordResetError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsPasswordResetSending(false);
    }
  };

  const resetPassword = async (newPassword: string) => {
    setIsPasswordResetting(true);
    setPasswordResetError(null);

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword.trim() });
      if (error) {
        throw error;
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to reset password';
      setPasswordResetError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsPasswordResetting(false);
    }
  };

  const signUpWithOtp = async (email: string, name: string, password: string, policyAccepted = false) => {
    setIsOtpSending(true);
    setOtpError(null);
    setRegisterError(null);
    pendingSignUpPassword.current = password || null;
    pendingPolicyAccepted.current = policyAccepted;

    try {
      await sendOtp(email, { name, shouldCreateUser: true });
    } catch (error: any) {
      pendingSignUpPassword.current = null;
      pendingPolicyAccepted.current = false;
      const errorMessage = error.message || 'Failed to send verification code';
      setOtpError(errorMessage);
      setRegisterError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsOtpSending(false);
    }
  };

  const resendOtp = async (email: string) => {
    setIsResendingOtp(true);
    setOtpError(null);

    try {
      await sendOtp(email, { shouldCreateUser: false });
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to resend verification code';
      setOtpError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsResendingOtp(false);
    }
  };

  const verifyOtp = async (email: string, token: string, options: { passwordReset?: boolean } = {}) => {
    setIsVerifyingOtp(true);
    setOtpError(null);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: token.trim(),
        type: 'email',
      });

      if (error) {
        throw error;
      }

      if (data.user) {
        if (!options.passwordReset) {
          const passwordToSet = pendingSignUpPassword.current;
          pendingSignUpPassword.current = null;
          if (passwordToSet) {
            const { error: updateError } = await supabase.auth.updateUser({ password: passwordToSet });
            if (updateError) {
              console.warn('[Auth] Could not set password:', updateError);
            }
          }

          if (pendingPolicyAccepted.current) {
            const { error: policyError } = await supabase
              .from('profiles')
              .update({ policy_accepted: true, updated_at: new Date().toISOString() })
              .eq('id', data.user.id);

            if (policyError) {
              console.warn('[Auth] Could not update policy acceptance:', policyError);
            }

            pendingPolicyAccepted.current = false;
          }
        }

        await loadUserProfile(data.user);
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Invalid or expired code';
      setOtpError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const register = async (email: string, password: string, name: string, policyAccepted = false) => {
    setIsRegistering(true);
    setRegisterError(null);

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            policy_accepted: policyAccepted,
          },
        },
      });

      if (authError) {
        throw authError;
      }

      if (!authData.user) {
        throw new Error('Failed to create user');
      }

      // Update profile with name and policy acceptance (in case trigger didn't work)
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ name, policy_accepted: policyAccepted })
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
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        const message = (error.message || '').toLowerCase();
        if (
          message.includes('confirm') ||
          message.includes('verify') ||
          message.includes('not confirmed') ||
          message.includes('unverified') ||
          message.includes('email is not confirmed')
        ) {
          const err = new Error('Email not verified');
          (err as any).code = 'EMAIL_NOT_VERIFIED';
          throw err;
        }

        throw error;
      }

      if (data?.user && !data.user.email_confirmed_at) {
        const err = new Error('Email not verified');
        (err as any).code = 'EMAIL_NOT_VERIFIED';
        throw err;
      }

      // Session and user will be loaded via onAuthStateChange
    } catch (error: any) {
      const code = error?.code;
      const errorMessage =
        code === 'EMAIL_NOT_VERIFIED'
          ? 'Email not verified. Please check your inbox for a code.'
          : error.message || 'Invalid email or password';
      setLoginError(errorMessage);
      const thrown = new Error(errorMessage);
      (thrown as any).code = code;
      throw thrown;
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

  const closeAccount = async () => {
    if (!user) {
      throw new Error('Not signed in');
    }

    const timestamp = new Date().toISOString();

    const { error: birthdayError } = await supabase
      .from('birthdays')
      .update({ deleted_at: timestamp })
      .eq('user_id', user.id)
      .is('deleted_at', null);

    if (birthdayError) {
      console.error('[Auth] Could not soft delete birthdays:', birthdayError);
      throw birthdayError;
    }

    const { error: profileError } = await supabase
      .from('profiles')
      .update({ deleted_at: timestamp, updated_at: timestamp })
      .eq('id', user.id)
      .is('deleted_at', null);

    if (profileError) {
      console.error('[Auth] Could not soft delete profile:', profileError);
      throw profileError;
    }

    await logout();
  };

  const updateProfile = async (name: string) => {
    if (!user) {
      throw new Error('Not signed in');
    }
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new Error('Name is required');
    }
    setIsUpdatingProfile(true);
    setProfileError(null);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ name: trimmedName, updated_at: new Date().toISOString() })
        .eq('id', user.id);

      if (error) {
        throw error;
      }

      setUser((prev) => (prev ? { ...prev, name: trimmedName } : null));
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to update profile';
      setProfileError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const getRedirectUrl = () => {
    // For Supabase OAuth, we need to use Supabase's callback URL
    // Supabase will handle the OAuth flow and redirect back to our app
    const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    
    if (!supabaseUrl) {
      throw new Error('Supabase URL is not configured');
    }

    if (Platform.OS === 'web') {
      // For web, use the current origin with callback path
      if (typeof window !== 'undefined') {
        return `${window.location.origin}/auth/callback`;
      }
      // Fallback for SSR
      return `${supabaseUrl}/auth/v1/callback`;
    }
    
    // For mobile apps, use the custom URL scheme that Supabase will redirect to
    // This must match what's configured in Supabase Dashboard -> Authentication -> URL Configuration
    const redirectUrl = AuthSession.makeRedirectUri({
      scheme: 'rork-app',
      path: 'auth/callback',
    });
    
    return redirectUrl;
  };

  const signInWithOAuth = async (provider: 'google' | 'facebook') => {
    setIsOAuthLoading(true);
    setOAuthError(null);

    try {
      const redirectUrl = getRedirectUrl();
      
      // For Supabase OAuth, we pass the redirect URL
      // Supabase will redirect to this URL after OAuth completes
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: Platform.OS !== 'web',
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) {
        throw error;
      }

      if (Platform.OS === 'web') {
        // On web, Supabase handles the redirect automatically
        return;
      }

      if (data.url) {
        // For mobile, open the OAuth URL in browser and handle the callback
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          redirectUrl
        );

        if (result.type === 'success') {
          // Extract the URL from the result
          const url = result.url;
          if (url) {
            // Parse the URL to extract the code
            const parsedUrl = new URL(url);
            const code = parsedUrl.searchParams.get('code');
            
            if (code) {
              // Exchange code for session
              const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
              if (exchangeError) {
                throw exchangeError;
              }
              // Session will be set via onAuthStateChange
            } else {
              // If no code, try to extract hash fragments (PKCE flow)
              const hash = parsedUrl.hash.substring(1);
              const params = new URLSearchParams(hash);
              const accessToken = params.get('access_token');
              const refreshToken = params.get('refresh_token');
              
              if (accessToken && refreshToken) {
                // Set session with tokens
                const { error: sessionError } = await supabase.auth.setSession({
                  access_token: accessToken,
                  refresh_token: refreshToken,
                });
                if (sessionError) {
                  throw sessionError;
                }
              } else {
                throw new Error('No authentication code or tokens found');
              }
            }
          }
        } else if (result.type === 'cancel') {
          setIsOAuthLoading(false);
          setOAuthError('Authentication cancelled');
          return;
        } else if (result.type === 'dismiss') {
          setIsOAuthLoading(false);
          setOAuthError('Authentication dismissed');
          return;
        } else {
          setIsOAuthLoading(false);
          throw new Error('Authentication failed');
        }
      }
    } catch (error: any) {
      console.error(`[Auth] ${provider} OAuth error:`, error);
      const errorMessage = error.message || `Failed to sign in with ${provider}`;
      setOAuthError(errorMessage);
      setIsOAuthLoading(false);
      throw new Error(errorMessage);
    }
  };

  return {
    user,
    isAuthenticated: !!session && !!user,
    isLoading,
    register,
    login,
    signUpWithOtp,
    resendOtp,
    verifyOtp,
    logout,
    closeAccount,
    updateProfile,
    signInWithOAuth,
    isRegistering,
    isLoggingIn,
    isLoggingOut,
    isOtpSending,
    isResendingOtp,
    isPasswordResetSending,
    isPasswordResetting,
    isVerifyingOtp,
    isUpdatingProfile,
    isOAuthLoading,
    registerError,
    loginError,
    passwordResetError,
    otpError,
    profileError,
    oauthError,
    sendPasswordResetEmail,
    sendPasswordResetOtp,
    resetPassword,
  };
});
