import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { trpc } from '@/lib/trpc';

const TOKEN_KEY = 'auth_token';

interface User {
  id: string;
  email: string;
  name: string;
}

export const [AuthProvider, useAuth] = createContextHook(() => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const queryClient = useQueryClient();

  const tokenQuery = useQuery({
    queryKey: ['auth_token'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(TOKEN_KEY);
      return stored;
    },
  });

  const userQuery = trpc.auth.getUser.useQuery(undefined, {
    enabled: !!token,
    retry: false,
  });

  useEffect(() => {
    if (tokenQuery.data) {
      setToken(tokenQuery.data);
    }
  }, [tokenQuery.data]);

  useEffect(() => {
    if (userQuery.data) {
      setUser(userQuery.data);
    } else if (userQuery.error) {
      setToken(null);
      setUser(null);
      AsyncStorage.removeItem(TOKEN_KEY);
    }
  }, [userQuery.data, userQuery.error]);

  const registerMutation = trpc.auth.register.useMutation({
    onSuccess: async (data) => {
      await AsyncStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      queryClient.invalidateQueries({ queryKey: ['auth_token'] });
    },
  });

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async (data) => {
      await AsyncStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      queryClient.invalidateQueries({ queryKey: ['auth_token'] });
    },
  });

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await AsyncStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setUser(null);
      queryClient.clear();
    },
  });

  const register = (email: string, password: string, name: string) => {
    return registerMutation.mutateAsync({ email, password, name });
  };

  const login = (email: string, password: string) => {
    return loginMutation.mutateAsync({ email, password });
  };

  const logout = () => {
    return logoutMutation.mutateAsync();
  };

  return {
    token,
    user,
    isAuthenticated: !!token && !!user,
    isLoading: tokenQuery.isLoading || (!!token && userQuery.isLoading),
    register,
    login,
    logout,
    isRegistering: registerMutation.isPending,
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    registerError: registerMutation.error?.message,
    loginError: loginMutation.error?.message,
  };
});
