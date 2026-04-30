import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Colors from '@/constants/colors';

interface UpgradeBannerProps {
  used: number;
  limit: number;
}

export default function UpgradeBanner({ used, limit }: UpgradeBannerProps) {
  const router = useRouter();
  const pct = Math.min((used / limit) * 100, 100);

  return (
    <LinearGradient
      colors={['#4B0082', '#8A2BE2']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.banner}
    >
      <View style={styles.row}>
        <View>
          <Text style={styles.title}>Unlock Premium</Text>
          <Text style={styles.subtitle}>You're using {used}/{limit} free birthdays</Text>
        </View>
        <Pressable style={styles.btn} onPress={() => router.push('/paywall')}>
          <Text style={styles.btnText}>Upgrade</Text>
        </Pressable>
      </View>
      <View style={styles.progressBg}>
        <View style={[styles.progressFill, { width: `${pct}%` as any }]} />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: 16,
    padding: 16,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  btn: {
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  btnText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  progressBg: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFF',
    borderRadius: 3,
  },
});
