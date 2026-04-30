import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Linking,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  User,
  LogOut,
  Crown,
  ChevronRight,
  Star,
  Pencil,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/auth-context';
import { useBirthdays } from '@/contexts/birthdays-context';
import { useSubscription } from '@/contexts/subscription-context';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '@/constants/colors';
import {
  ANDROID_REVIEW_URL,
  IOS_REVIEW_URL,
  PRIVACY_POLICY_URL,
  TERMS_OF_SERVICE_URL,
} from '@/constants/legal';
import { shareExportData } from '@/utils/data-export';
import { ReviewPrompt } from '@/components/review-prompt';
import { markReviewPromptShown, markReviewSubmitted } from '@/lib/review-prompt';
import { supabase } from '@/lib/supabase';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout, closeAccount, isLoggingOut } = useAuth();
  const { birthdays } = useBirthdays();
  const { isPremium } = useSubscription();
  const [isExporting, setIsExporting] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [showReviewPrompt, setShowReviewPrompt] = useState(false);
  const tabBarHeight = 56 + Math.max(insets.bottom, 10);

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
            router.replace('/auth');
          } catch {
            Alert.alert('Error', 'Failed to logout');
          }
        },
      },
    ]);
  };

  const handleOpenUrl = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert('Error', 'Unable to open link.');
    }
  };

  const handleDownloadData = async () => {
    if (!user) return;
    setIsExporting(true);

    try {
      await shareExportData(user, birthdays);
      Alert.alert(
        'Data export ready',
        Platform.OS === 'web'
          ? 'Your export was copied to the clipboard.'
          : 'A share sheet opened so you can save or send your data.'
      );
    } catch (error) {
      console.error('[Profile] Data export failed:', error);
      Alert.alert('Error', 'Failed to prepare your data export. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCloseAccount = async () => {
    Alert.alert(
      'Close account',
      'This will soft delete your profile and birthday data. You will be signed out and cannot access the account again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Close account',
          style: 'destructive',
          onPress: async () => {
            setIsClosing(true);
            try {
              await closeAccount();
              router.replace('/auth');
            } catch (error) {
              console.error('[Profile] Close account failed:', error);
              Alert.alert('Error', 'Failed to close account. Please try again.');
            } finally {
              setIsClosing(false);
            }
          },
        },
      ]
    );
  };

  const handleRateApp = async () => {
    const storeUrl = Platform.OS === 'ios' ? IOS_REVIEW_URL : ANDROID_REVIEW_URL;

    try {
      let openedInAppReview = false;
      try {
        const storeReview = require('expo-store-review');
        if (storeReview?.isAvailableAsync && (await storeReview.isAvailableAsync())) {
          openedInAppReview = true;
          await storeReview.requestReview();
        }
      } catch (error) {
        console.warn('[Profile] expo-store-review unavailable, using URL fallback.', error);
      }

      if (!openedInAppReview) {
        await Linking.openURL(storeUrl);
      }

      Alert.alert('Thanks for rating!', 'Did you complete a review?', [
        { text: 'Not yet', style: 'cancel' },
        {
          text: 'Yes',
          onPress: () => {
            void markReviewSubmitted();
            setShowReviewPrompt(false);
          },
        },
      ]);
    } catch (error) {
      console.error('[Profile] Unable to open rating flow:', error);
      Alert.alert('Unable to open store', 'Please try again later.');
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
      throw new Error('You must be signed in to submit feedback.');
    }

    const { error } = await supabase.from('app_reviews').insert({
      user_id: user.id,
      rating,
      feedback_text: feedback.length > 0 ? feedback : null,
    });

    if (error) {
      console.error('[Profile] Failed to submit feedback:', error);
      throw new Error('Unable to submit feedback right now.');
    }

    await markReviewSubmitted();
    setShowReviewPrompt(false);
    Alert.alert('Thank you!', 'Your feedback was sent successfully.');
  };

  const handleNotNow = () => {
    void markReviewPromptShown();
    setShowReviewPrompt(false);
  };

  const menuItems = [
    {
      icon: Pencil,
      label: 'Edit profile',
      color: Colors.primary,
      onPress: () => router.push('/edit-profile'),
    },
    {
      icon: Crown,
      label: isPremium ? 'Manage Subscription' : 'Upgrade to Premium',
      value: isPremium ? 'Active' : undefined,
      color: Colors.accent,
      onPress: () => router.push('/paywall'),
    },
    {
      icon: Star,
      label: 'Download your data',
      color: Colors.secondary,
      onPress: handleDownloadData,
      disabled: isExporting,
      value: isExporting ? 'Exporting...' : undefined,
    },
    {
      icon: Star,
      label: 'Rate this app',
      color: Colors.accent,
      onPress: () => setShowReviewPrompt(true),
    },
    {
      icon: Pencil,
      label: 'Send feedback',
      color: Colors.primary,
      onPress: () => setShowReviewPrompt(true),
    },
    {
      icon: User,
      label: 'Privacy Policy',
      color: Colors.textLight,
      onPress: () => handleOpenUrl(PRIVACY_POLICY_URL),
    },
    {
      icon: User,
      label: 'Terms of Service',
      color: Colors.textLight,
      onPress: () => handleOpenUrl(TERMS_OF_SERVICE_URL),
    },
    {
      icon: LogOut,
      label: 'Close account',
      color: '#DC2626',
      onPress: handleCloseAccount,
      value: isClosing ? 'Closing...' : undefined,
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 20 }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <User size={40} color={Colors.primary} />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
            <Text style={styles.userEmail}>{user?.email || ''}</Text>
          </View>
          {isPremium && (
            <View style={styles.premiumBadge}>
              <Crown size={12} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={styles.premiumBadgeText}>PRO</Text>
            </View>
          )}
        </View>

        {!isPremium && (
          <TouchableOpacity
            style={styles.upgradeCard}
            onPress={() => router.push('/paywall')}
          >
            <View style={styles.upgradeContent}>
              <View style={styles.upgradeIcon}>
                <Star size={24} color="#FFFFFF" fill="#FFFFFF" />
              </View>
              <View style={styles.upgradeTextContainer}>
                <Text style={styles.upgradeTitle}>Go Premium</Text>
                <Text style={styles.upgradeSubtitle}>
                  Unlock all features & unlimited birthdays
                </Text>
              </View>
              <ChevronRight size={20} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuContainer}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.menuItem,
                  index === menuItems.length - 1 && styles.menuItemLast,
                  item.disabled && styles.menuItemDisabled,
                ]}
                onPress={item.onPress}
                disabled={item.disabled}
              >
                <View style={[styles.menuIcon, { backgroundColor: `${item.color || Colors.primary}15` }]}>
                  <item.icon size={20} color={item.color || Colors.primary} />
                </View>
                <Text style={styles.menuLabel}>{item.label}</Text>
                {item.value && (
                  <Text style={styles.menuValue}>{item.value}</Text>
                )}
                <ChevronRight size={20} color={Colors.textLight} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={isLoggingOut}
        >
          <LogOut size={20} color="#DC2626" />
          <Text style={styles.logoutText}>
            {isLoggingOut ? 'Logging out...' : 'Log Out'}
          </Text>
        </TouchableOpacity>
        
        <Text style={styles.versionText}>Version 1.0.0</Text>
      </ScrollView>
      <ReviewPrompt
        visible={showReviewPrompt}
        onClose={handleNotNow}
        onNotNow={handleNotNow}
        onRateApp={handleRateApp}
        onSubmitFeedback={handleSubmitFeedback}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '700',
    color: Colors.text,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: `${Colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: Colors.textLight,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  premiumBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  upgradeCard: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 4,
    marginBottom: 24,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  upgradeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  upgradeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  upgradeTextContainer: {
    flex: 1,
  },
  upgradeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  upgradeSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 12,
    marginLeft: 4,
  },
  menuContainer: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemDisabled: {
    opacity: 0.6,
  },
  menuIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuLabel: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
    fontWeight: '500',
  },
  menuValue: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
    marginRight: 8,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    padding: 16,
    borderRadius: 16,
    marginTop: 8,
    marginBottom: 32,
  },
  logoutText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
  versionText: {
    textAlign: 'center',
    color: Colors.textLight,
    fontSize: 12,
  },
});
