import * as ImagePicker from 'expo-image-picker';
import { Camera, Calendar, User, Users } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Colors from '@/constants/colors';
import { RelationshipType, ReminderTime } from '@/types/birthday';
import { Button, FormField, ScreenContainer } from '@/components/ui';
import { pickContact } from '@/utils/contacts';
import { RELATIONSHIPS, REMINDER_OPTIONS, getRelationshipColor } from '@/utils/relationship';
import Avatar from './Avatar';

export interface BirthdayFormValues {
  name: string;
  birthDate: Date | null;
  yearUnknown: boolean;
  relationship: RelationshipType;
  customRelationship: string;
  photoUri: string | undefined;
  notes: string;
  reminders: ReminderTime[];
}

interface BirthdayFormProps {
  initialValues?: Partial<BirthdayFormValues>;
  onSave: (values: BirthdayFormValues) => Promise<void>;
  onCancel: () => void;
  saveLabel?: string;
  showContactImport?: boolean;
}

const DEFAULT_VALUES: BirthdayFormValues = {
  name: '',
  birthDate: null,
  yearUnknown: false,
  relationship: 'Friend',
  customRelationship: '',
  photoUri: undefined,
  notes: '',
  reminders: ['1week', '1day', 'morning'],
};

export default function BirthdayForm({
  initialValues,
  onSave,
  onCancel,
  saveLabel = 'Save Birthday',
  showContactImport = false,
}: BirthdayFormProps) {
  const colorScheme = useColorScheme();

  const merged = { ...DEFAULT_VALUES, ...initialValues };

  const [name, setName] = useState(merged.name);
  const [birthDate, setBirthDate] = useState<Date | null>(merged.birthDate);
  const [yearUnknown, setYearUnknown] = useState(merged.yearUnknown);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempDate, setTempDate] = useState(merged.birthDate ?? new Date());
  const [relationship, setRelationship] = useState<RelationshipType>(merged.relationship);
  const [customRelationship, setCustomRelationship] = useState(merged.customRelationship);
  const [photoUri, setPhotoUri] = useState<string | undefined>(merged.photoUri);
  const [notes, setNotes] = useState(merged.notes);
  const [reminders, setReminders] = useState<ReminderTime[]>(merged.reminders);
  const [saving, setSaving] = useState(false);

  const pickFromLibrary = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant access to your photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) setPhotoUri(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant access to your camera.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) setPhotoUri(result.assets[0].uri);
  };

  const handlePhotoPress = () => {
    const options = [
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose from Library', onPress: pickFromLibrary },
      ...(photoUri ? [{ text: 'Remove Photo', onPress: () => setPhotoUri(undefined) }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ];
    Alert.alert('Photo', 'Choose an option:', options);
  };

  const handleSelectFromContacts = async () => {
    try {
      const contact = await pickContact();
      if (!contact) return;
      setName(contact.name);
      if (contact.birthday) setBirthDate(contact.birthday);
      if (contact.thumbnailUri) setPhotoUri(contact.thumbnailUri);
      if (contact.relationship) {
        const rel = contact.relationship.toLowerCase();
        if (rel.match(/family|parent|sibling|child|mother|father|brother|sister/)) {
          setRelationship('Family');
        } else if (rel.match(/work|colleague|boss|employee|client/)) {
          setRelationship('Colleague');
        } else if (rel.match(/partner|spouse|husband|wife|boyfriend|girlfriend/)) {
          setRelationship('Partner');
        }
      }
    } catch {
      Alert.alert('Error', 'Failed to select contact. Please try again.');
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (event.type === 'set' && selectedDate) setBirthDate(selectedDate);
    } else if (selectedDate) {
      setTempDate(selectedDate);
    }
  };

  const openDatePicker = () => {
    setTempDate(birthDate ?? new Date());
    setShowDatePicker(true);
  };

  const toggleReminder = (value: ReminderTime) => {
    setReminders(prev =>
      prev.includes(value) ? prev.filter(r => r !== value) : [...prev, value]
    );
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
    setSaving(true);
    try {
      await onSave({ name, birthDate, yearUnknown, relationship, customRelationship, photoUri, notes, reminders });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer
      contentStyle={styles.content}
      footer={
        <View style={styles.footerActions}>
          <Button title="Cancel" variant="secondary" onPress={onCancel} style={styles.footerBtn} />
          <Button
            title={saveLabel}
            onPress={handleSave}
            loading={saving}
            style={[styles.footerBtn, styles.saveBtn]}
          />
        </View>
      }
    >
      {/* Photo */}
      <Pressable style={styles.avatarButton} onPress={handlePhotoPress}>
        {photoUri ? (
          <Avatar uri={photoUri} size={120} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Camera size={32} color={Colors.textLight} />
            <Text style={styles.avatarPlaceholderText}>Add Photo</Text>
          </View>
        )}
      </Pressable>

      {showContactImport && (
        <Pressable style={styles.importBtn} onPress={handleSelectFromContacts}>
          <Users size={20} color={Colors.primary} />
          <Text style={styles.importBtnText}>Select from Contacts</Text>
        </Pressable>
      )}

      {/* Name */}
      <FormField label="Name *">
        <View style={styles.inputRow}>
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
      </FormField>

      {/* Birth Date */}
      <FormField label="Birth Date *">
        <Pressable style={styles.inputRow} onPress={openDatePicker}>
          <Calendar size={20} color={Colors.textLight} />
          <Text style={[styles.input, !birthDate && styles.placeholderText]}>
            {birthDate
              ? yearUnknown
                ? birthDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
                : birthDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
              : 'Select date'}
          </Text>
        </Pressable>

        <Pressable style={styles.yearUnknownRow} onPress={() => setYearUnknown(v => !v)}>
          <View style={[styles.checkbox, yearUnknown && styles.checkboxActive]}>
            {yearUnknown && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.yearUnknownLabel}>Year unknown</Text>
        </Pressable>

        {Platform.OS === 'ios' && showDatePicker && (
          <View style={styles.datePicker}>
            <View style={styles.datePickerHeader}>
              <Pressable onPress={() => { setShowDatePicker(false); setTempDate(birthDate ?? new Date()); }}>
                <Text style={styles.datePickerAction}>Cancel</Text>
              </Pressable>
              <Pressable onPress={() => { setBirthDate(tempDate); setShowDatePicker(false); }}>
                <Text style={[styles.datePickerAction, styles.datePickerConfirm]}>Done</Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={tempDate}
              mode="date"
              display="spinner"
              onChange={handleDateChange}
              themeVariant={colorScheme ?? 'light'}
              maximumDate={yearUnknown ? undefined : new Date()}
              style={{ height: 200 }}
            />
          </View>
        )}

        {Platform.OS === 'android' && showDatePicker && (
          <DateTimePicker
            value={tempDate}
            mode="date"
            display="default"
            onChange={handleDateChange}
            themeVariant={colorScheme ?? 'light'}
            maximumDate={yearUnknown ? undefined : new Date()}
          />
        )}
      </FormField>

      {/* Relationship */}
      <FormField label="Relationship">
        <View style={styles.chipGrid}>
          {RELATIONSHIPS.map(rel => {
            const color = getRelationshipColor(rel);
            const selected = relationship === rel;
            return (
              <Pressable
                key={rel}
                style={[
                  styles.chip,
                  { backgroundColor: selected ? color + '20' : Colors.border },
                  selected && { borderColor: color, borderWidth: 2 },
                ]}
                onPress={() => setRelationship(rel)}
              >
                <Text style={[styles.chipText, selected && { color, fontWeight: '700' }]}>{rel}</Text>
              </Pressable>
            );
          })}
        </View>
        {relationship === 'Other' && (
          <TextInput
            style={styles.customInput}
            placeholder="Enter custom relationship"
            placeholderTextColor={Colors.textLight}
            value={customRelationship}
            onChangeText={setCustomRelationship}
            autoCapitalize="words"
          />
        )}
      </FormField>

      {/* Reminders */}
      <FormField label="Reminders" helperText="Get notified before their birthday">
        <View style={styles.remindersList}>
          {REMINDER_OPTIONS.map(r => {
            const active = reminders.includes(r.value);
            return (
              <Pressable
                key={r.value}
                style={[styles.reminderRow, active && styles.reminderRowActive]}
                onPress={() => toggleReminder(r.value)}
              >
                <View style={[styles.checkbox, active && styles.checkboxActive]}>
                  {active && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <Text style={styles.reminderLabel}>{r.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </FormField>

      {/* Notes */}
      <FormField label="Notes">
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
      </FormField>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingBottom: 120,
  },
  avatarButton: {
    alignSelf: 'center',
    marginBottom: 32,
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.textLight + '40',
    borderStyle: 'dashed',
  },
  avatarPlaceholderText: {
    marginTop: 8,
    fontSize: 13,
    color: Colors.textLight,
    fontWeight: '600',
  },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary + '15',
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
    gap: 8,
  },
  importBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
  },
  placeholderText: {
    color: Colors.textLight,
  },
  yearUnknownRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginTop: 10,
    gap: 10,
  },
  yearUnknownLabel: {
    fontSize: 14,
    color: Colors.textLight,
  },
  datePicker: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  datePickerAction: {
    fontSize: 16,
    color: Colors.textLight,
    fontWeight: '600',
  },
  datePickerConfirm: {
    color: Colors.primary,
    fontWeight: '700',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipText: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '600',
  },
  customInput: {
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
  remindersList: {
    gap: 12,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  reminderRowActive: {
    backgroundColor: Colors.primary + '10',
    borderColor: Colors.primary,
  },
  reminderLabel: {
    fontSize: 16,
    color: Colors.text,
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
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkmark: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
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
  footerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  footerBtn: {
    flex: 1,
  },
  saveBtn: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
});
