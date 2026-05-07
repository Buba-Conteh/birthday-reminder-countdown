import Purchases from 'react-native-purchases';
import { Platform } from 'react-native';

// Use test key only when EXPO_PUBLIC_REVENUECAT_ENV is explicitly set to "test".
// Default is "production" so production keys are used unless overridden.
export const useTestRevenueCat =
  process.env.EXPO_PUBLIC_REVENUECAT_ENV === 'test';

function getRCToken() {
  if (Platform.OS === 'web') return undefined;
  if (useTestRevenueCat) {
    return process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY;
  }
  return Platform.select({
    ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY,
    android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY,
    default: process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY,
  });
}

export function initializeRevenueCat() {
  if (Platform.OS === 'web') {
    // RevenueCat not needed on web
    return;
  }

  const apiKey = getRCToken();
  
  if (!apiKey) {
    // RevenueCat is optional - only log in development
    if (__DEV__) {
      console.warn('RevenueCat API key not found - subscriptions will be disabled. Add EXPO_PUBLIC_REVENUECAT_* keys to .env');
    }
    return;
  }

  try {
    Purchases.configure({ apiKey });
    if (__DEV__) {
      console.log('RevenueCat initialized successfully');
    }
  } catch (error) {
    console.error('Failed to initialize RevenueCat:', error);
  }
}
