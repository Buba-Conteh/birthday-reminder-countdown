import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Camera, Calendar, User } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Colors from '@/constants/colors';
import { useBirthdays } from '@/contexts/birthdays-context';
import { RelationshipType, ReminderTime } from '@/types/birthday';

import { safeParseDate } from '@/utils/date';

const RELATIONSHIPS: RelationshipType[] = [
  'Family',
  'Friend',
  'Colleague',
  'Partner',
  'Other',
];

export default function EditBirthdayScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { birthdays, updateBirthday } = useBirthdays();

  const birthday = birthdays.find((b) => b.id === id);

  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [relationship, setRelationship] = useState<RelationshipType>('Friend');
  const [customRelationship, setCustomRelationship] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [reminders, setReminders] = useState<ReminderTime[]>(['1week', '1day', 'morning']);

  useEffect(() => {
    if (birthday) {
      setName(birthday.name);
      setBirthDate(safeParseDate(birthday.birthDate));
      setRelationship(birthday.relationship);
      setCustomRelationship(birthday.customRelationship || '');
      setPhotoUri(birthday.photoUri);
      setNotes(birthday.notes || '');
      setReminders(birthday.reminders || ['1week', '1day', 'morning']);
    }
  }, [birthday]);

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        'Permission needed',
        'Please grant permission to access your photos.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        'Permission needed',
        'Please grant permission to access your camera.'
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handlePhotoPress = () => {
    Alert.alert('Change Photo', 'Choose an option:', [
      { text: 'Take Photo', onPress: handleTakePhoto },
      { text: 'Choose from Library', onPress: handlePickImage },
      photoUri && { text: 'Remove Photo', onPress: () => setPhotoUri(undefined) },
      { text: 'Cancel', style: 'cancel' },
    ].filter(Boolean) as any);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Missing Information', 'Please enter a name.');
      return;
    }

    if (!birthDate) {
      Alert.alert('Missing Information', 'Please select a birth date.');
      return;
    }

    if (!id) return;

    try {
      await updateBirthday(id, {
        name: name.trim(),
        birthDate: birthDate.toISOString(),
        relationship,
        customRelationship: relationship === 'Other' ? customRelationship.trim() : undefined,
        photoUri,
        notes: notes.trim(),
        reminders,
      });
      console.log('[EditBirthday] Birthday updated successfully');
      router.back();
    } catch (error) {
      console.error('[EditBirthday] Failed to update:', error);
      Alert.alert('Error', 'Failed to update birthday. Please try again.');
    }
  };

  const renderDateInput = () => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const days = Array.from({ length: 31 }, (_, i) => i + 1);
    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 120 }, (_, i) => currentYear - i);

    const currentDate = birthDate || new Date();
    const selectedMonth = currentDate.getMonth();
    const selectedDay = currentDate.getDate();
    const selectedYear = currentDate.getFullYear();

    return (
      <View style={styles.datePickerContainer}>
        <ScrollView
          style={styles.dateColumn}
          showsVerticalScrollIndicator={false}
          snapToInterval={44}
          decelerationRate="fast"
        >
          {months.map((month, index) => (
            <Pressable
              key={month}
              style={[
                styles.dateOption,
                selectedMonth === index && styles.dateOptionSelected,
              ]}
              onPress={() => {
                const newDate = new Date(selectedYear, index, selectedDay);
                setBirthDate(newDate);
              }}
            >
              <Text
                style={[
                  styles.dateOptionText,
                  selectedMonth === index && styles.dateOptionTextSelected,
                ]}
              >
                {month}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <ScrollView
          style={styles.dateColumn}
          showsVerticalScrollIndicator={false}
          snapToInterval={44}
          decelerationRate="fast"
        >
          {days.map((day) => (
            <Pressable
              key={day}
              style={[
                styles.dateOption,
                selectedDay === day && styles.dateOptionSelected,
              ]}
              onPress={() => {
                const newDate = new Date(selectedYear, selectedMonth, day);
                setBirthDate(newDate);
              }}
            >
              <Text
                style={[
                  styles.dateOptionText,
                  selectedDay === day && styles.dateOptionTextSelected,
                ]}
              >
                {day}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <ScrollView
          style={styles.dateColumn}
          showsVerticalScrollIndicator={false}
          snapToInterval={44}
          decelerationRate="fast"
        >
          {years.map((year) => (
            <Pressable
              key={year}
              style={[
                styles.dateOption,
                selectedYear === year && styles.dateOptionSelected,
              ]}
              onPress={() => {
                const newDate = new Date(year, selectedMonth, selectedDay);
                setBirthDate(newDate);
              }}
            >
              <Text
                style={[
                  styles.dateOptionText,
                  selectedYear === year && styles.dateOptionTextSelected,
                ]}
              >
                {year}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    );
  };

  if (!birthday) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Birthday not found</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable style={styles.photoButton} onPress={handlePhotoPress}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Camera size={32} color={Colors.textLight} />
              <Text style={styles.photoPlaceholderText}>Add Photo</Text>
            </View>
          )}
        </Pressable>

        <View style={styles.section}>
          <Text style={styles.label}>Name *</Text>
          <View style={styles.inputContainer}>
            <User size={20} color={Colors.textLight} />
            <TextInput
              style={styles.input}
              placeholder="Enter name"
              placeholderTextColor={Colors.textLight}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Birth Date *</Text>
          <Pressable
            style={styles.dateButton}
            onPress={() => setShowDatePicker(!showDatePicker)}
          >
            <Calendar size={20} color={Colors.textLight} />
            <Text style={[styles.dateButtonText, !birthDate && styles.placeholderText]}>
              {birthDate
                ? birthDate.toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Select date'}
            </Text>
          </Pressable>
          {showDatePicker && renderDateInput()}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Relationship</Text>
          <View style={styles.relationshipGrid}>
            {RELATIONSHIPS.map((rel) => (
              <Pressable
                key={rel}
                style={[
                  styles.relationshipButton,
                  relationship === rel && styles.relationshipButtonSelected,
                  {
                    backgroundColor:
                      relationship === rel
                        ? Colors[rel.toLowerCase() as keyof typeof Colors] + '20'
                        : Colors.border,
                  },
                ]}
                onPress={() => setRelationship(rel)}
              >
                <Text
                  style={[
                    styles.relationshipButtonText,
                    relationship === rel && {
                      color: Colors[rel.toLowerCase() as keyof typeof Colors] as string,
                      fontWeight: '700' as const,
                    },
                  ]}
                >
                  {rel}
                </Text>
              </Pressable>
            ))}
          </View>
          {relationship === 'Other' && (
            <TextInput
              style={styles.customRelationshipInput}
              placeholder="Enter custom relationship"
              placeholderTextColor={Colors.textLight}
              value={customRelationship}
              onChangeText={setCustomRelationship}
              autoCapitalize="words"
            />
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Reminders</Text>
          <Text style={styles.helperText}>Get notified before their birthday</Text>
          <View style={styles.remindersList}>
            {[
              { value: '1month' as ReminderTime, label: '1 Month Before' },
              { value: '1week' as ReminderTime, label: '1 Week Before' },
              { value: '3days' as ReminderTime, label: '3 Days Before' },
              { value: '1day' as ReminderTime, label: '1 Day Before' },
              { value: 'morning' as ReminderTime, label: 'Morning Of' },
            ].map((reminder) => (
              <Pressable
                key={reminder.value}
                style={[
                  styles.reminderButton,
                  reminders.includes(reminder.value) && styles.reminderButtonSelected,
                ]}
                onPress={() => {
                  if (reminders.includes(reminder.value)) {
                    setReminders(reminders.filter((r) => r !== reminder.value));
                  } else {
                    setReminders([...reminders, reminder.value]);
                  }
                }}
              >
                <View style={[
                  styles.checkbox,
                  reminders.includes(reminder.value) && styles.checkboxSelected,
                ]}>
                  {reminders.includes(reminder.value) && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </View>
                <Text style={styles.reminderButtonText}>{reminder.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="Gift ideas, preferences, etc."
            placeholderTextColor={Colors.textLight}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [
            styles.cancelButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.saveButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleSave}
        >
          <Text style={styles.saveButtonText}>Save Changes</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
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
    paddingBottom: 120,
  },
  photoButton: {
    alignSelf: 'center',
    marginBottom: 32,
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.textLight + '40',
    borderStyle: 'dashed' as const,
  },
  photoPlaceholderText: {
    marginTop: 8,
    fontSize: 13,
    color: Colors.textLight,
    fontWeight: '600' as const,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: Colors.text,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dateButtonText: {
    marginLeft: 12,
    fontSize: 16,
    color: Colors.text,
  },
  placeholderText: {
    color: Colors.textLight,
  },
  datePickerContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    marginTop: 12,
    height: 200,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 1,
  },
  dateColumn: {
    flex: 1,
  },
  dateOption: {
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateOptionSelected: {
    backgroundColor: Colors.accent + '40',
  },
  dateOptionText: {
    fontSize: 16,
    color: Colors.textLight,
  },
  dateOptionTextSelected: {
    color: Colors.text,
    fontWeight: '700' as const,
  },
  relationshipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  relationshipButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  relationshipButtonSelected: {
    borderWidth: 2,
  },
  relationshipButtonText: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '600' as const,
  },
  notesInput: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 100,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 20,
    paddingBottom: 32,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  saveButton: {
    flex: 2,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#FFFFFF',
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
  helperText: {
    fontSize: 14,
    color: Colors.textLight,
    marginTop: -8,
    marginBottom: 12,
  },
  remindersList: {
    gap: 12,
  },
  reminderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reminderButtonSelected: {
    backgroundColor: Colors.primary + '10',
    borderColor: Colors.primary,
  },
  reminderButtonText: {
    fontSize: 16,
    color: Colors.text,
    marginLeft: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700' as const,
  },
  customRelationshipInput: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 12,
  },
});
