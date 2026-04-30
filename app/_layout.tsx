import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments, useRootNavigationState } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ActivityIndicator, Alert, Linking, Platform, View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BirthdaysProvider } from "@/contexts/birthdays-context";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import { SubscriptionProvider } from "@/contexts/subscription-context";
import Colors from "@/constants/colors";
import { ANDROID_REVIEW_URL, IOS_REVIEW_URL } from "@/constants/legal";
import { requestNotificationPermissions } from "@/utils/notifications";
import { initializeRevenueCat } from "@/lib/revenuecat";
import { ReviewPrompt } from "@/components/review-prompt";
import {
  getReviewPromptState,
  markReviewPromptShown,
  markReviewSubmitted,
  shouldShowAutomaticReviewPrompt,
} from "@/lib/review-prompt";
import { supabase } from "@/lib/supabase";

SplashScreen.preventAutoHideAsync();
initializeRevenueCat();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();
  const [isNavigating, setIsNavigating] = useState(false);
  const [showReviewPrompt, setShowReviewPrompt] = useState(false);
  const [hasCheckedReviewPrompt, setHasCheckedReviewPrompt] = useState(false);

  // Hide splash only after auth is ready so we never show a black screen on cold start/resume
  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isLoading]);

  useEffect(() => {
    // Don't navigate while still loading or if already navigating
    if (isLoading || isNavigating || !navigationState?.key) {
      return;
    }

    const inAuthGroup = segments[0] === 'auth';

    // Only navigate if there's an actual change needed
    if (!isAuthenticated && !inAuthGroup) {
      setIsNavigating(true);
      router.replace('/auth');
      // Reset navigating flag after a delay to allow navigation to complete
      setTimeout(() => setIsNavigating(false), 500);
    } else if (isAuthenticated && inAuthGroup) {
      setIsNavigating(true);
      router.replace('/');
      setTimeout(() => setIsNavigating(false), 500);
    }
  }, [isAuthenticated, isLoading, segments, router, navigationState, isNavigating]);

  useEffect(() => {
    if (isLoading || !isAuthenticated || hasCheckedReviewPrompt) {
      return;
    }

    const checkAndShowReviewPrompt = async () => {
      try {
        const state = await getReviewPromptState();
        if (shouldShowAutomaticReviewPrompt(state)) {
          await markReviewPromptShown();
          setShowReviewPrompt(true);
        }
      } catch (error) {
        console.error("[ReviewPrompt] Failed to evaluate automatic prompt:", error);
      } finally {
        setHasCheckedReviewPrompt(true);
      }
    };

    void checkAndShowReviewPrompt();
  }, [isLoading, isAuthenticated, hasCheckedReviewPrompt]);

  const handleRateApp = async () => {
    const storeUrl = Platform.OS === "ios" ? IOS_REVIEW_URL : ANDROID_REVIEW_URL;

    try {
      let openedInAppReview = false;
      try {
        // `require` keeps this optional if the package is unavailable in a local setup.
        const storeReview = require("expo-store-review");
        if (storeReview?.isAvailableAsync && (await storeReview.isAvailableAsync())) {
          openedInAppReview = true;
          await storeReview.requestReview();
        }
      } catch (error) {
        console.warn("[ReviewPrompt] expo-store-review unavailable, using URL fallback.", error);
      }

      if (!openedInAppReview) {
        await Linking.openURL(storeUrl);
      }

      Alert.alert("Thanks for rating!", "Did you complete a review?", [
        { text: "Not yet", style: "cancel" },
        {
          text: "Yes",
          onPress: () => {
            void markReviewSubmitted();
            setShowReviewPrompt(false);
          },
        },
      ]);
    } catch (error) {
      console.error("[ReviewPrompt] Unable to open rating flow:", error);
      Alert.alert("Unable to open store", "Please try again later.");
    }
  };

  const handleSubmitFeedback = async ({
    rating,
    feedback,
  }: {
    rating: number;
    feedback: string;
  }) => {
    if (!user?.id) {
      throw new Error("You must be signed in to submit feedback.");
    }

    const { error } = await supabase.from("app_reviews").insert({
      user_id: user.id,
      rating,
      feedback_text: feedback.length > 0 ? feedback : null,
    });

    if (error) {
      console.error("[ReviewPrompt] Failed to submit feedback:", error);
      throw new Error("Unable to submit feedback right now.");
    }

    await markReviewSubmitted();
    setShowReviewPrompt(false);
    Alert.alert("Thank you!", "Your feedback was sent successfully.");
  };

  const handleNotNow = () => {
    void markReviewPromptShown();
    setShowReviewPrompt(false);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <>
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
        <Stack.Screen
          name="edit-profile"
          options={{
            title: "Edit Profile",
          }}
        />
      </Stack>
      <ReviewPrompt
        visible={showReviewPrompt}
        onClose={handleNotNow}
        onNotNow={handleNotNow}
        onRateApp={handleRateApp}
        onSubmitFeedback={handleSubmitFeedback}
      />
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    requestNotificationPermissions();
  }, []);

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={[styles.root, { backgroundColor: Colors.background }]}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <SubscriptionProvider>
              <BirthdaysProvider>
                <RootLayoutNav />
              </BirthdaysProvider>
            </SubscriptionProvider>
          </AuthProvider>
        </QueryClientProvider>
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
