import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation } from '@tanstack/react-query';
import Purchases, { PurchasesPackage } from 'react-native-purchases';
import { Platform } from 'react-native';

// Check if RevenueCat API keys are configured
const isRevenueCatAvailable = () => {
  if (Platform.OS === 'web') return false;
  if (__DEV__) {
    return !!process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY;
  }
  return !!(
    (Platform.OS === 'ios' && process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY) ||
    (Platform.OS === 'android' && process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY)
  );
};

export const [SubscriptionProvider, useSubscription] = createContextHook(() => {
  const customerInfoQuery = useQuery({
    queryKey: ['customerInfo'],
    queryFn: async () => {
      try {
        if (Platform.OS === 'web' || !isRevenueCatAvailable()) {
          return null;
        }
        const info = await Purchases.getCustomerInfo();
        return info;
      } catch (error: any) {
        // Silently handle "not configured" errors
        if (error?.message?.includes('singleton instance') || error?.message?.includes('configure')) {
          return null;
        }
        if (__DEV__) {
          console.error('Error fetching customer info:', error);
        }
        return null;
      }
    },
    enabled: Platform.OS !== 'web',
    staleTime: 1000 * 60 * 5,
    refetchInterval: 1000 * 60 * 5,
  });

  const offeringsQuery = useQuery({
    queryKey: ['offerings'],
    queryFn: async () => {
      try {
        if (Platform.OS === 'web' || !isRevenueCatAvailable()) {
          return null;
        }
        const offerings = await Purchases.getOfferings();
        return offerings;
      } catch (error: any) {
        // Silently handle "not configured" errors
        if (error?.message?.includes('singleton instance') || error?.message?.includes('configure')) {
          return null;
        }
        if (__DEV__) {
          console.error('Error fetching offerings:', error);
        }
        return null;
      }
    },
    enabled: Platform.OS !== 'web',
    staleTime: 1000 * 60 * 30,
  });

  const purchaseMutation = useMutation({
    mutationFn: async (pkg: PurchasesPackage) => {
      if (Platform.OS === 'web' || !isRevenueCatAvailable()) {
        throw new Error('RevenueCat is not configured');
      }
      return await Purchases.purchasePackage(pkg);
    },
    onSuccess: () => {
      customerInfoQuery.refetch();
    },
    onError: (error: any) => {
      if (error.userCancelled) {
        // User cancelled - not an error
        return;
      }
      if (__DEV__) {
        console.error('Purchase error:', error);
      }
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async () => {
      if (Platform.OS === 'web' || !isRevenueCatAvailable()) {
        throw new Error('RevenueCat is not configured');
      }
      return await Purchases.restorePurchases();
    },
    onSuccess: () => {
      customerInfoQuery.refetch();
    },
    onError: (error: any) => {
      if (__DEV__) {
        console.error('Restore error:', error);
      }
    },
  });

  const isPremium = customerInfoQuery.data?.entitlements.active['premium'] !== undefined;
  const isLoading = customerInfoQuery.isLoading;
  const offerings = offeringsQuery.data;

  return {
    isPremium,
    isLoading,
    offerings,
    customerInfo: customerInfoQuery.data,
    purchase: purchaseMutation.mutate,
    isPurchasing: purchaseMutation.isPending,
    restore: restoreMutation.mutate,
    isRestoring: restoreMutation.isPending,
    refetch: customerInfoQuery.refetch,
  };
});
