import { LinearGradient } from 'expo-linear-gradient';
import { Check, MessageCircle, Sparkles } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';
import Colors from '@/constants/colors';
import Avatar from '@/components/birthday/Avatar';

interface TodayBirthdayItem {
  id: string;
  name: string;
  relationship: string;
  photoUri?: string;
  turningAge: number;
  wishedToday: boolean;
  yearUnknown: boolean;
}

interface TodayBannerProps {
  birthdays: TodayBirthdayItem[];
  onSendWish?: (id: string) => void;
  onMarkWished?: (id: string) => void;
}

export default function TodayBanner({
  birthdays,
  onSendWish = () => {},
  onMarkWished = () => {},
}: TodayBannerProps) {
  if (birthdays.length === 0) return null;

  return (
    <View style={styles.container}>
      <ConfettiCannon count={200} origin={{ x: -10, y: 0 }} autoStart fadeOut />
      {birthdays.map(b => (
        <LinearGradient
          key={b.id}
          colors={[Colors.gradientStart, Colors.gradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          <View style={styles.header}>
            <View style={styles.badge}>
              <Sparkles size={14} color="#FFF" />
              <Text style={styles.badgeText}>TODAY</Text>
            </View>
            {!b.yearUnknown && (
              <Text style={styles.ageText}>Turning {b.turningAge}</Text>
            )}
          </View>

          <View style={styles.body}>
            <Avatar uri={b.photoUri} size={60} fallbackColor="rgba(255,255,255,0.2)" />
            <View style={styles.info}>
              <Text style={styles.name}>{b.name}</Text>
              <Text style={styles.relation}>{b.relationship}</Text>
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable
              style={styles.actionPrimary}
              onPress={() => onSendWish(b.id)}
            >
              <MessageCircle size={18} color={Colors.primary} />
              <Text style={styles.actionPrimaryText}>Send Wish</Text>
            </Pressable>

            <Pressable
              style={[styles.actionSecondary, b.wishedToday && styles.actionWished]}
              onPress={() => !b.wishedToday && onMarkWished(b.id)}
            >
              <Check size={18} color="#FFF" />
              <Text style={styles.actionSecondaryText}>
                {b.wishedToday ? 'Wished!' : 'Mark Wished'}
              </Text>
            </Pressable>
          </View>
        </LinearGradient>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  card: {
    borderRadius: 24,
    padding: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  ageText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.9,
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 16,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 2,
  },
  relation: {
    fontSize: 15,
    color: '#FFF',
    opacity: 0.9,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionPrimary: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionPrimaryText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  actionSecondary: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  actionWished: {
    backgroundColor: 'rgba(255,255,255,0.35)',
    borderColor: 'rgba(255,255,255,0.7)',
  },
  actionSecondaryText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
