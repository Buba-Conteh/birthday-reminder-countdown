import { useRouter } from 'expo-router';
import { Gift } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Colors from '@/constants/colors';
import Avatar from '@/components/birthday/Avatar';
import { getRelationshipColor } from '@/utils/relationship';

interface UrgentCardProps {
  id: string;
  name: string;
  relationship: string;
  photoUri?: string;
  daysUntil: number;
  turningAge: number;
  yearUnknown?: boolean;
}

export default function UrgentCard({ id, name, relationship, photoUri, daysUntil, turningAge, yearUnknown }: UrgentCardProps) {
  const router = useRouter();
  const urgent = daysUntil <= 3;
  const color = getRelationshipColor(relationship);

  return (
    <Pressable style={styles.card} onPress={() => router.push(`/birthday-details?id=${id}`)}>
      <View style={styles.header}>
        <View style={[styles.badge, urgent && styles.badgeUrgent]}>
          <Text style={[styles.badgeText, urgent && styles.badgeTextUrgent]}>
            {daysUntil === 1 ? 'Tomorrow' : `${daysUntil} days`}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <Avatar uri={photoUri} size={56} fallbackColor={color + '20'} />
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
        {!yearUnknown && <Text style={styles.age}>Turning {turningAge}</Text>}
      </View>

      <Pressable style={styles.giftBtn} onPress={() => router.push(`/birthday-details?id=${id}`)}>
        <Gift size={14} color={Colors.primary} />
        <Text style={styles.giftText}>Gift Ideas</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 140,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 12,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 8,
  },
  badge: {
    backgroundColor: Colors.accent + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeUrgent: {
    backgroundColor: '#FF6B6B20',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  badgeTextUrgent: {
    color: '#FF6B6B',
  },
  body: {
    alignItems: 'center',
    marginBottom: 12,
    gap: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  age: {
    fontSize: 12,
    color: Colors.textLight,
  },
  giftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  giftText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
});
