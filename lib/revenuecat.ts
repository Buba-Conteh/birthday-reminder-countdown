import Purchases from 'react-native-purchases';
import { Platform } from 'react-native';

function getRCToken() {
  if (__DEV__ || Platform.OS === "web") {
    return process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY!;
  }
  return Platform.select({
    ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY!,
    android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY!,
    default: process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY!,
  });
}

export function initializeRevenueCat() {
  if (Platform.OS === 'web') {
    console.log('Skipping RevenueCat initialization on web');
    return;
  }

  const apiKey = getRCToken();
  
  if (!apiKey) {
    console.error('RevenueCat API key not found');
    console.error('Available env vars:', {
      test: !!process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY,
      ios: !!process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY,
      android: !!process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY,
    });
    return;
  }

  try {
    Purchases.configure({ apiKey });
    console.log('RevenueCat initialized successfully with API key:', apiKey.substring(0, 10) + '...');
  } catch (error) {
    console.error('Failed to initialize RevenueCat:', error);
  }
}
