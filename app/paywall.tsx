import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Crown, Check, X } from 'lucide-react-native';
import { useSubscription } from '@/contexts/subscription-context';
import Colors from '@/constants/colors';

export default function PaywallScreen() {
  const router = useRouter();
  const {
    offerings,
    purchase,
    isPurchasing,
    restore,
    isRestoring,
    isPremium,
  } = useSubscription();

  const [selectedPackageId, setSelectedPackageId] = useState<string>('');

  console.log('Paywall screen rendered');
  console.log('Offerings:', offerings);
  console.log('isPremium:', isPremium);

  const defaultOffering = offerings?.current;
  const packages = defaultOffering?.availablePackages || [];

  console.log('Packages:', packages);

  const monthlyPackage = packages.find((pkg) => pkg.identifier === 'monthly');
  const yearlyPackage = packages.find((pkg) => pkg.identifier === 'yearly');

  const selectedPackage = packages.find((pkg) => pkg.identifier === selectedPackageId);

  const handlePurchase = async () => {
    if (!selectedPackage) {
      Alert.alert('Error', 'Please select a subscription plan');
      return;
    }

    purchase(selectedPackage, {
      onSuccess: () => {
        Alert.alert('Success', 'Welcome to Premium! 🎉', [
          { text: 'Continue', onPress: () => router.back() },
        ]);
      },
      onError: (error: any) => {
        if (!error.userCancelled) {
          Alert.alert('Error', 'Something went wrong. Please try again.');
        }
      },
    });
  };

  const handleRestore = async () => {
    restore(undefined, {
      onSuccess: (data) => {
        if (data.entitlements.active['premium']) {
          Alert.alert('Success', 'Your subscription has been restored!', [
            { text: 'Continue', onPress: () => router.back() },
          ]);
        } else {
          Alert.alert('No Subscription', 'No active subscription found.');
        }
      },
      onError: () => {
        Alert.alert('Error', 'Failed to restore subscription.');
      },
    });
  };

  if (isPremium) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.premiumContainer}>
          <Crown size={80} color={Colors.accent} fill={Colors.accent} />
          <Text style={styles.premiumTitle}>You&apos;re Premium!</Text>
          <Text style={styles.premiumText}>
            Enjoy unlimited birthdays and AI-powered gift suggestions.
          </Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <LinearGradient
        colors={[Colors.primary, Colors.secondary, '#8B5CF6']}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => router.back()}
          >
            <X size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.header}>
              <Crown size={60} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={styles.title}>Upgrade to Premium</Text>
              <Text style={styles.subtitle}>
                Unlock unlimited birthdays and AI features
              </Text>
            </View>

            <View style={styles.featuresContainer}>
              {[
                'Unlimited birthday reminders',
                'AI-powered gift suggestions',
                'Advanced birthday analytics',
                'Custom notification times',
                'Priority support',
                'Ad-free experience',
              ].map((feature, index) => (
                <View key={index} style={styles.featureRow}>
                  <Check size={20} color={Colors.accent} strokeWidth={3} />
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>

            {packages.length > 0 && (
              <View style={styles.packagesContainer}>
                {yearlyPackage && (
                  <TouchableOpacity
                    style={[
                      styles.packageCard,
                      selectedPackageId === 'yearly' && styles.packageCardSelected,
                    ]}
                    onPress={() => setSelectedPackageId('yearly')}
                  >
                    <View style={styles.popularBadge}>
                      <Text style={styles.popularText}>BEST VALUE</Text>
                    </View>
                    <Text style={styles.packageTitle}>Yearly</Text>
                    <Text style={styles.packagePrice}>
                      {yearlyPackage.product.priceString}
                    </Text>
                    <Text style={styles.packageDescription}>
                      Save {monthlyPackage ? '33%' : '20%'} vs monthly
                    </Text>
                  </TouchableOpacity>
                )}

                {monthlyPackage && (
                  <TouchableOpacity
                    style={[
                      styles.packageCard,
                      selectedPackageId === 'monthly' && styles.packageCardSelected,
                    ]}
                    onPress={() => setSelectedPackageId('monthly')}
                  >
                    <Text style={styles.packageTitle}>Monthly</Text>
                    <Text style={styles.packagePrice}>
                      {monthlyPackage.product.priceString}
                    </Text>
                    <Text style={styles.packageDescription}>Billed monthly</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {packages.length === 0 && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#FFFFFF" />
                <Text style={styles.loadingText}>Loading plans...</Text>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.subscribeButton,
                (!selectedPackageId || isPurchasing) && styles.subscribeButtonDisabled,
              ]}
              onPress={handlePurchase}
              disabled={!selectedPackageId || isPurchasing}
            >
              {isPurchasing ? (
                <ActivityIndicator color={Colors.primary} />
              ) : (
                <Text style={styles.subscribeButtonText}>Subscribe Now</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.restoreButton}
              onPress={handleRestore}
              disabled={isRestoring}
            >
              {isRestoring ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.restoreText}>Restore Purchases</Text>
              )}
            </TouchableOpacity>

            <Text style={styles.disclaimer}>
              Subscription auto-renews. Cancel anytime in your account settings.
            </Text>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#FFFFFF',
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  featuresContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 20,
    padding: 20,
    marginBottom: 30,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureText: {
    fontSize: 16,
    color: '#FFFFFF',
    marginLeft: 12,
    fontWeight: '500' as const,
  },
  packagesContainer: {
    gap: 16,
    marginBottom: 30,
  },
  packageCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  packageCardSelected: {
    borderColor: Colors.accent,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  popularBadge: {
    position: 'absolute',
    top: -10,
    right: 20,
    backgroundColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  popularText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  packageTitle: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: '#FFFFFF',
    marginBottom: 8,
  },
  packagePrice: {
    fontSize: 32,
    fontWeight: '800' as const,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  packageDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  subscribeButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  subscribeButtonDisabled: {
    opacity: 0.5,
  },
  subscribeButtonText: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  restoreButton: {
    padding: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  restoreText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600' as const,
  },
  disclaimer: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    lineHeight: 18,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    color: '#FFFFFF',
    marginTop: 16,
    fontSize: 16,
  },
  premiumContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  premiumTitle: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: Colors.text,
    marginTop: 20,
    marginBottom: 10,
  },
  premiumText: {
    fontSize: 16,
    color: Colors.textLight,
    textAlign: 'center',
    marginBottom: 30,
  },
  backButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
});
