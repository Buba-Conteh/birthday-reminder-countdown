import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation } from '@tanstack/react-query';
import Purchases, { PurchasesPackage } from 'react-native-purchases';
import { Platform } from 'react-native';

export const [SubscriptionProvider, useSubscription] = createContextHook(() => {
  const customerInfoQuery = useQuery({
    queryKey: ['customerInfo'],
    queryFn: async () => {
      try {
        if (Platform.OS === 'web') {
          console.log('Web platform detected - returning mock data');
          return null;
        }
        const info = await Purchases.getCustomerInfo();
        console.log('Customer info fetched:', info);
        return info;
      } catch (error) {
        console.error('Error fetching customer info:', error);
        return null;
      }
    },
    staleTime: 1000 * 60 * 5,
    refetchInterval: 1000 * 60 * 5,
  });

  const offeringsQuery = useQuery({
    queryKey: ['offerings'],
    queryFn: async () => {
      try {
        if (Platform.OS === 'web') {
          console.log('Web platform detected - returning mock offerings');
          return null;
        }
        const offerings = await Purchases.getOfferings();
        console.log('Offerings fetched:', offerings);
        return offerings;
      } catch (error) {
        console.error('Error fetching offerings:', error);
        return null;
      }
    },
    staleTime: 1000 * 60 * 30,
  });

  const purchaseMutation = useMutation({
    mutationFn: async (pkg: PurchasesPackage) => {
      return await Purchases.purchasePackage(pkg);
    },
    onSuccess: () => {
      customerInfoQuery.refetch();
    },
    onError: (error: any) => {
      if (error.userCancelled) {
        console.log('User cancelled purchase');
      } else {
        console.error('Purchase error:', error);
      }
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async () => {
      return await Purchases.restorePurchases();
    },
    onSuccess: () => {
      customerInfoQuery.refetch();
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
