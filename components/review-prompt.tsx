import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Colors from '@/constants/colors';

interface ReviewPromptProps {
  visible: boolean;
  onClose: () => void;
  onNotNow: () => void;
  onRateApp: () => Promise<void>;
  onSubmitFeedback: (payload: { rating: number; feedback: string }) => Promise<void>;
}

export function ReviewPrompt({
  visible,
  onClose,
  onNotNow,
  onRateApp,
  onSubmitFeedback,
}: ReviewPromptProps) {
  const [isFeedbackMode, setIsFeedbackMode] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [isRateLoading, setIsRateLoading] = useState(false);

  const canSubmitFeedback = useMemo(
    () => !isSubmittingFeedback && rating > 0,
    [isSubmittingFeedback, rating]
  );

  const handleNotNow = () => {
    if (isSubmittingFeedback || isRateLoading) return;
    setIsFeedbackMode(false);
    onNotNow();
  };

  const handleRateApp = async () => {
    if (isSubmittingFeedback || isRateLoading) return;
    setIsRateLoading(true);
    try {
      await onRateApp();
    } finally {
      setIsRateLoading(false);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!canSubmitFeedback) return;

    setIsSubmittingFeedback(true);
    try {
      await onSubmitFeedback({
        rating,
        feedback: feedback.trim(),
      });
      setFeedback('');
      setRating(0);
      setIsFeedbackMode(false);
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const renderStars = () => (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Pressable
          key={star}
          onPress={() => setRating(star)}
          style={styles.starButton}
          accessibilityRole="button"
          accessibilityLabel={`Rate ${star} star${star > 1 ? 's' : ''}`}
        >
          <Text style={[styles.starText, rating >= star && styles.starTextActive]}>{rating >= star ? '★' : '☆'}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          {!isFeedbackMode ? (
            <>
              <Text style={styles.title}>Enjoying Birthday Reminder?</Text>
              <Text style={styles.subtitle}>
                Rate the app or send quick feedback. We only ask occasionally.
              </Text>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleRateApp}
                disabled={isRateLoading || isSubmittingFeedback}
              >
                {isRateLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>Rate app</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setIsFeedbackMode(true)}
                disabled={isRateLoading || isSubmittingFeedback}
              >
                <Text style={styles.secondaryButtonText}>Leave feedback</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleNotNow} disabled={isRateLoading || isSubmittingFeedback}>
                <Text style={styles.notNowText}>Not now</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.title}>Share your feedback</Text>
              <Text style={styles.subtitle}>Your input helps us improve the app.</Text>

              {renderStars()}

              <TextInput
                style={styles.input}
                value={feedback}
                onChangeText={setFeedback}
                placeholder="What can we improve? (optional)"
                placeholderTextColor={Colors.textLight}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                editable={!isSubmittingFeedback}
              />

              <TouchableOpacity
                style={[styles.primaryButton, !canSubmitFeedback && styles.disabledButton]}
                onPress={handleSubmitFeedback}
                disabled={!canSubmitFeedback}
              >
                {isSubmittingFeedback ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>Send feedback</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setIsFeedbackMode(false)}
                disabled={isSubmittingFeedback}
              >
                <Text style={styles.secondaryButtonText}>Back</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textLight,
    lineHeight: 20,
    marginBottom: 4,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 8,
  },
  starButton: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  starText: {
    fontSize: 32,
    color: Colors.textLight,
  },
  starTextActive: {
    color: '#F59E0B',
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 96,
    color: Colors.text,
    backgroundColor: Colors.background,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  notNowText: {
    textAlign: 'center',
    color: Colors.textLight,
    fontSize: 14,
    paddingVertical: 4,
  },
});
