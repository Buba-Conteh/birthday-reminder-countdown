import { generateText } from '@rork-ai/toolkit-sdk';
import { Sparkles, MessageCircle, Gift, Bookmark, BookmarkCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import Colors from '@/constants/colors';
import { Birthday, SavedGift } from '@/types/birthday';

interface AISuggestionsProps {
  birthday: Birthday;
  age?: number;
  savedGifts: SavedGift[];
  onSaveGift: (name: string) => void;
  onUnsaveGift: (giftId: string) => void;
}

interface Suggestions {
  message: string;
  gifts: string[];
}

export default function AISuggestions({ birthday, age, savedGifts, onSaveGift, onUnsaveGift }: AISuggestionsProps) {
  const currentYear = new Date().getFullYear();
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateSuggestions = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const prompt = `Generate a personalized birthday message and gift suggestions for someone with the following details:

Name: ${birthday.name}
${age ? `Age: Turning ${age}` : 'Age: Unknown'}
Relationship: ${birthday.relationship}${birthday.customRelationship ? ` (${birthday.customRelationship})` : ''}
${birthday.notes ? `Additional Notes: ${birthday.notes}` : ''}

Please provide:
1. A warm, personalized birthday message (2-3 sentences)
2. 3-4 thoughtful gift suggestions that would be appropriate for this person

Format your response as:
MESSAGE: [your message here]
GIFTS:
- [gift 1]
- [gift 2]
- [gift 3]
- [gift 4]`;

      const response = await generateText(prompt);
      
      const messagePart = response.split('MESSAGE:')[1]?.split('GIFTS:')[0]?.trim();
      const giftsPart = response.split('GIFTS:')[1]?.trim();
      
      const gifts = giftsPart
        ?.split('\n')
        .filter(line => line.trim().startsWith('-'))
        .map(line => line.trim().replace(/^-\s*/, ''))
        .filter(Boolean) || [];

      if (messagePart && gifts.length > 0) {
        setSuggestions({
          message: messagePart,
          gifts: gifts,
        });
      } else {
        setError('Failed to generate suggestions. Please try again.');
      }
    } catch (err) {
      console.error('[AISuggestions] Error:', err);
      setError('Failed to generate suggestions. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!suggestions && !isLoading) {
    return (
      <View style={styles.container}>
        <Pressable
          style={({ pressed }) => [
            styles.generateButton,
            pressed && styles.generateButtonPressed,
          ]}
          onPress={generateSuggestions}
        >
          <Sparkles size={20} color="#FFFFFF" />
          <Text style={styles.generateButtonText}>Get AI Suggestions</Text>
        </Pressable>
        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Generating suggestions...</Text>
      </View>
    );
  }

  if (!suggestions) return null;

  return (
    <ScrollView style={styles.suggestionsContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <MessageCircle size={20} color={Colors.primary} />
          <Text style={styles.sectionTitle}>Suggested Message</Text>
        </View>
        <View style={styles.messageCard}>
          <Text style={styles.messageText}>{suggestions.message}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Gift size={20} color={Colors.primary} />
          <Text style={styles.sectionTitle}>Gift Ideas</Text>
        </View>
        <View style={styles.giftsContainer}>
          {suggestions.gifts.map((gift, index) => {
            const saved = savedGifts.find(g => g.name === gift && g.year === currentYear);
            return (
              <View key={index} style={styles.giftCard}>
                <View style={styles.giftNumber}>
                  <Text style={styles.giftNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.giftText}>{gift}</Text>
                <Pressable
                  style={[styles.bookmarkBtn, saved && styles.bookmarkBtnSaved]}
                  onPress={() => saved ? onUnsaveGift(saved.id) : onSaveGift(gift)}
                  hitSlop={8}
                >
                  {saved
                    ? <BookmarkCheck size={18} color={Colors.primary} />
                    : <Bookmark size={18} color={Colors.textLight} />}
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.regenerateButton,
          pressed && styles.regenerateButtonPressed,
        ]}
        onPress={generateSuggestions}
      >
        <Sparkles size={18} color={Colors.primary} />
        <Text style={styles.regenerateButtonText}>Regenerate Suggestions</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  generateButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: '#FF6B6B',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: Colors.textLight,
  },
  suggestionsContainer: {
    marginTop: 8,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  messageCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 24,
    color: Colors.text,
  },
  giftsContainer: {
    gap: 12,
  },
  giftCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  giftNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  giftNumberText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  giftText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.text,
  },
  bookmarkBtn: {
    padding: 4,
    borderRadius: 8,
  },
  bookmarkBtnSaved: {
    backgroundColor: Colors.primary + '15',
  },
  regenerateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
    marginTop: 8,
    marginBottom: 24,
  },
  regenerateButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  regenerateButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
});
