import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, Cake, Edit2, Heart, Trash2, Sparkles, ChevronRight } from 'lucide-react-native';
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
import { useBirthdays } from '@/contexts/birthdays-context';
import { useSubscription } from '@/contexts/subscription-context';
import { safeParseDate, formatDateSafe } from '@/utils/date';
import AISuggestions from '@/components/ai-suggestions';

export default function BirthdayDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { birthdays, deleteBirthday } = useBirthdays();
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

  const currentYear = new Date().getFullYear();
  const age = currentYear - birthDate.getFullYear();

  const nextBirthday = new Date(
    currentYear,
    birthDate.getMonth(),
    birthDate.getDate()
  );
  if (nextBirthday < new Date()) {
    nextBirthday.setFullYear(currentYear + 1);
  }

  const daysUntil = Math.ceil(
    (nextBirthday.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  const getRelationshipColor = (relationship: string) => {
    const colors: Record<string, string> = {
      Family: Colors.family,
      Friend: Colors.friend,
      Colleague: Colors.colleague,
      Partner: Colors.partner,
      Other: Colors.other,
    };
    return colors[relationship] || Colors.other;
  };

  const relationshipColor = getRelationshipColor(birthday.relationship);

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
          {birthday.photoUri ? (
            <Image source={{ uri: birthday.photoUri }} style={styles.photo} />
          ) : (
            <View
              style={[
                styles.photoPlaceholder,
                { backgroundColor: relationshipColor + '20' },
              ]}
            >
              <Cake size={48} color={relationshipColor} />
            </View>
          )}

          <Text style={styles.name}>{birthday.name}</Text>

          <View
            style={[
              styles.relationshipBadge,
              { backgroundColor: relationshipColor + '20' },
            ]}
          >
            <Text style={[styles.relationshipText, { color: relationshipColor }]}>
              {birthday.customRelationship || birthday.relationship}
            </Text>
          </View>
        </View>

        <View style={styles.infoGrid}>
          <View style={styles.infoCard}>
            <Calendar size={24} color={Colors.primary} />
            <Text style={styles.infoLabel}>Birth Date</Text>
            <Text style={styles.infoValue}>{formatDateSafe(birthDate, 'MMMM d, yyyy')}</Text>
          </View>

          <View style={styles.infoCard}>
            <Cake size={24} color={Colors.accent} />
            <Text style={styles.infoLabel}>Turning</Text>
            <Text style={styles.infoValue}>{age + 1} years</Text>
          </View>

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

        <View style={styles.aiSection}>
          <Text style={styles.sectionTitle}>AI Suggestions</Text>
          {isPremium ? (
            <AISuggestions birthday={birthday} age={age + 1} />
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
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 16,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  name: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  relationshipBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  relationshipText: {
    fontSize: 14,
    fontWeight: '600' as const,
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
