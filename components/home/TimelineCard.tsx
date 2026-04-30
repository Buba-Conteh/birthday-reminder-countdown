import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { Gift } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Colors from '@/constants/colors';
import RelationshipBadge from '@/components/birthday/RelationshipBadge';

const MILESTONE_AGES = [1, 18, 21, 30, 40, 50, 60, 70, 80, 90, 100];

interface TimelineCardProps {
  id: string;
  name: string;
  relationship: string;
  nextBirthday: Date;
  daysUntil: number;
  turningAge: number;
  yearUnknown?: boolean;
}

export default function TimelineCard({ id, name, relationship, nextBirthday, daysUntil, turningAge, yearUnknown }: TimelineCardProps) {
  const router = useRouter();
  const milestone = !yearUnknown && MILESTONE_AGES.includes(turningAge);

  return (
    <Pressable style={styles.card} onPress={() => router.push(`/birthday-details?id=${id}`)}>
      <View style={styles.left}>
        <View style={styles.dateBox}>
          <Text style={styles.month}>{format(nextBirthday, 'MMM')}</Text>
          <Text style={styles.day}>{format(nextBirthday, 'd')}</Text>
        </View>

        <View style={styles.info}>
          <Text style={styles.name}>{name}</Text>
          <View style={styles.meta}>
            {!yearUnknown && <Text style={styles.age}>Turning {turningAge}</Text>}
            {milestone && (
              <View style={styles.milestoneBadge}>
                <Text style={styles.milestoneText}>🎉 {turningAge}th</Text>
              </View>
            )}
            <View style={styles.dot} />
            <RelationshipBadge relationship={relationship} />
          </View>
        </View>
      </View>

      <View style={styles.right}>
        <Text style={styles.daysUntil}>{daysUntil}d</Text>
        {daysUntil <= 30 && (
          <Pressable style={styles.giftIcon} onPress={() => router.push(`/birthday-details?id=${id}`)}>
            <Gift size={16} color={Colors.primary} />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 16,
  },
  dateBox: {
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    minWidth: 50,
  },
  month: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  day: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  age: {
    fontSize: 13,
    color: Colors.textLight,
  },
  milestoneBadge: {
    backgroundColor: Colors.accent + '30',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  milestoneText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.text,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.textLight,
  },
  right: {
    alignItems: 'flex-end',
    gap: 8,
  },
  daysUntil: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  giftIcon: {
    padding: 6,
    backgroundColor: Colors.background,
    borderRadius: 8,
  },
});
