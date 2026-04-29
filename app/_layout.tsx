import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments, useRootNavigationState } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ActivityIndicator, View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BirthdaysProvider } from "@/contexts/birthdays-context";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import { SubscriptionProvider } from "@/contexts/subscription-context";
import Colors from "@/constants/colors";
import { requestNotificationPermissions } from "@/utils/notifications";
import { trpc, trpcClient } from "@/lib/trpc";
import { initializeRevenueCat } from "@/lib/revenuecat";

SplashScreen.preventAutoHideAsync();
initializeRevenueCat();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === 'auth';

    if (!isAuthenticated && !inAuthGroup) {
      if (navigationState?.key) {
        router.replace('/auth');
      }
    } else if (isAuthenticated && inAuthGroup) {
      if (navigationState?.key) {
        router.replace('/');
      }
    }
  }, [isAuthenticated, isLoading, segments, router, navigationState]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerBackTitle: "Back",
        headerStyle: {
          backgroundColor: Colors.background,
        },
        headerTintColor: Colors.primary,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="auth"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="add-birthday"
        options={{
          title: "Add Birthday",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="edit-birthday"
        options={{
          title: "Edit Birthday",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="paywall"
        options={{
          title: "Premium",
          presentation: "modal",
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
    requestNotificationPermissions();
  }, []);

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={styles.root}>
        <trpc.Provider client={trpcClient} queryClient={queryClient}>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <SubscriptionProvider>
                <BirthdaysProvider>
                  <RootLayoutNav />
                </BirthdaysProvider>
              </SubscriptionProvider>
            </AuthProvider>
          </QueryClientProvider>
        </trpc.Provider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
});
