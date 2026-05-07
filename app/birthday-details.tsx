import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, Cake, Edit2, Heart, Trash2, Sparkles, ChevronRight, Check } from 'lucide-react-native';
import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Colors from '@/constants/colors';
import { Avatar, RelationshipBadge } from '@/components/birthday';
import { useBirthdays } from '@/contexts/birthdays-context';
import { useSubscription } from '@/contexts/subscription-context';
import { safeParseDate, formatDateSafe } from '@/utils/date';
import AISuggestions from '@/components/ai-suggestions';

export default function BirthdayDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { birthdays, deleteBirthday, saveGift, unsaveGift, toggleGiftBought } = useBirthdays();
  const { isPremium } = useSubscription();

  const birthday = birthdays.find((b) => b.id === id);

  if (!birthday) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Birthday not found</Text>
      </View>
    );
  }

  const birthDate = safeParseDate(birthday.birthDate);

  if (!birthDate) {
     return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Invalid birthday date</Text>
      </View>
    );
  }

  const now = new Date();
  const currentYear = now.getFullYear();

  const nextBirthday = new Date(
    currentYear,
    birthDate.getMonth(),
    birthDate.getDate()
  );
  if (nextBirthday < now) {
    nextBirthday.setFullYear(currentYear + 1);
  }

  // Calculate actual current age
  let age = now.getFullYear() - birthDate.getFullYear();
  const monthDiff = now.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birthDate.getDate())) {
    age--;
  }

  // Age they will be turning on their next birthday
  const turningAge = age + 1;

  const daysUntil = Math.ceil(
    (nextBirthday.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );


  const handleDelete = () => {
    Alert.alert(
      'Delete Birthday',
      `Are you sure you want to delete ${birthday.name}'s birthday?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteBirthday(birthday.id);
              console.log('[BirthdayDetails] Birthday deleted');
              router.back();
            } catch (error) {
              console.error('[BirthdayDetails] Failed to delete:', error);
              Alert.alert('Error', 'Failed to delete birthday.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Avatar uri={birthday.photoUri} size={120} />
          <Text style={styles.name}>{birthday.name}</Text>
          <RelationshipBadge relationship={birthday.customRelationship || birthday.relationship} />
        </View>

        <View style={styles.infoGrid}>
          <View style={styles.infoCard}>
            <Calendar size={24} color={Colors.primary} />
            <Text style={styles.infoLabel}>Birth Date</Text>
            <Text style={styles.infoValue}>
              {birthday.yearUnknown
                ? formatDateSafe(birthDate, 'MMMM d')
                : formatDateSafe(birthDate, 'MMMM d, yyyy')}
            </Text>
          </View>

          {!birthday.yearUnknown && (
            <View style={styles.infoCard}>
              <Cake size={24} color={Colors.accent} />
              <Text style={styles.infoLabel}>Turning</Text>
              <Text style={styles.infoValue}>{turningAge} years</Text>
            </View>
          )}

          <View style={styles.infoCard}>
            <Heart size={24} color="#FF6B9D" />
            <Text style={styles.infoLabel}>Next Birthday</Text>
            <Text style={styles.infoValue}>
              {daysUntil === 0
                ? 'Today!'
                : daysUntil === 1
                ? 'Tomorrow'
                : `${daysUntil} days`}
            </Text>
          </View>
        </View>

        {birthday.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <View style={styles.notesCard}>
              <Text style={styles.notesText}>{birthday.notes}</Text>
            </View>
          </View>
        )}

        {birthday.savedGifts.length > 0 && (
          <View style={styles.savedGiftsSection}>
            <Text style={styles.sectionTitle}>Saved Gifts</Text>
            {Object.entries(
              birthday.savedGifts
                .slice()
                .sort((a, b) => b.year - a.year || b.savedAt.localeCompare(a.savedAt))
                .reduce<Record<number, typeof birthday.savedGifts>>((acc, g) => {
                  (acc[g.year] ??= []).push(g);
                  return acc;
                }, {})
            ).map(([year, gifts]) => (
              <View key={year} style={styles.giftYearGroup}>
                <Text style={styles.giftYearLabel}>{year}</Text>
                {gifts.map(gift => (
                  <View key={gift.id} style={[styles.savedGiftCard, gift.bought && styles.savedGiftCardBought]}>
                    <Pressable onPress={() => toggleGiftBought(birthday.id, gift.id)} style={styles.giftCheckbox}>
                      <View style={[styles.giftCheckboxInner, gift.bought && styles.giftCheckboxBought]}>
                        {gift.bought && <Check size={12} color="#FFF" />}
                      </View>
                    </Pressable>
                    <Text style={[styles.savedGiftName, gift.bought && styles.savedGiftNameBought]} numberOfLines={2}>
                      {gift.name}
                    </Text>
                    <Pressable onPress={() => unsaveGift(birthday.id, gift.id)} hitSlop={8}>
                      <Trash2 size={16} color={Colors.textLight} />
                    </Pressable>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        <View style={styles.aiSection}>
          <Text style={styles.sectionTitle}>AI Suggestions</Text>
          {isPremium ? (
            <AISuggestions
              birthday={birthday}
              age={birthday.yearUnknown ? undefined : turningAge}
              savedGifts={birthday.savedGifts}
              onSaveGift={(name) => saveGift(birthday.id, name)}
              onUnsaveGift={(giftId) => unsaveGift(birthday.id, giftId)}
            />
          ) : (
            <Pressable
              style={styles.premiumCard}
              onPress={() => router.push('/paywall')}
            >
              <Sparkles size={24} color={Colors.accent} />
              <View style={styles.premiumContent}>
                <Text style={styles.premiumTitle}>Premium Feature</Text>
                <Text style={styles.premiumText}>
                  Get personalized messages and gift suggestions with Premium
                </Text>
              </View>
              <ChevronRight size={20} color={Colors.primary} />
            </Pressable>
          )}
        </View>

        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.editButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => router.push(`/edit-birthday?id=${birthday.id}`)}
          >
            <Edit2 size={20} color={Colors.primary} />
            <Text style={styles.editButtonText}>Edit</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.deleteButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={handleDelete}
          >
            <Trash2 size={20} color="#FF6B6B" />
            <Text style={styles.deleteButtonText}>Delete</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
    gap: 12,
  },
  name: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  infoCard: {
    flex: 1,
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoLabel: {
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 8,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
    textAlign: 'center',
  },
  notesSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 12,
  },
  notesCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notesText: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.text,
  },
  savedGiftsSection: {
    marginBottom: 24,
  },
  giftYearGroup: {
    marginBottom: 12,
  },
  giftYearLabel: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: Colors.textLight,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  savedGiftCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
    marginBottom: 8,
  },
  savedGiftCardBought: {
    opacity: 0.6,
  },
  giftCheckbox: {
    padding: 2,
  },
  giftCheckboxInner: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  giftCheckboxBought: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  savedGiftName: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  savedGiftNameBought: {
    textDecorationLine: 'line-through' as const,
    color: Colors.textLight,
  },
  aiSection: {
    marginBottom: 24,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    paddingVertical: 16,
    gap: 8,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  editButtonText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    paddingVertical: 16,
    gap: 8,
    borderWidth: 2,
    borderColor: '#FF6B6B',
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#FF6B6B',
  },
  buttonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  errorText: {
    fontSize: 18,
    color: Colors.textLight,
    textAlign: 'center',
    marginTop: 40,
  },
  premiumCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: Colors.primary,
    gap: 12,
  },
  premiumContent: {
    flex: 1,
  },
  premiumTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  premiumText: {
    fontSize: 14,
    color: Colors.textLight,
    lineHeight: 20,
  },
});
