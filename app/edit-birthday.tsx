import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BirthdayForm, BirthdayFormValues } from '@/components/birthday';
import Colors from '@/constants/colors';
import { useBirthdays } from '@/contexts/birthdays-context';
import { safeParseDate } from '@/utils/date';

export default function EditBirthdayScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { birthdays, updateBirthday } = useBirthdays();

  const birthday = birthdays.find(b => b.id === id);

  if (!birthday) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Birthday not found</Text>
      </View>
    );
  }

  const handleSave = async (values: BirthdayFormValues) => {
    const rawDate = values.birthDate!;
    const storedDate = values.yearUnknown
      ? new Date(1900, rawDate.getMonth(), rawDate.getDate())
      : rawDate;

    await updateBirthday(id!, {
      name: values.name.trim(),
      birthDate: storedDate.toISOString(),
      yearUnknown: values.yearUnknown,
      relationship: values.relationship,
      customRelationship: values.relationship === 'Other' ? values.customRelationship.trim() : undefined,
      photoUri: values.photoUri,
      notes: values.notes.trim(),
      reminders: values.reminders,
    });
    router.back();
  };

  return (
    <BirthdayForm
      initialValues={{
        name: birthday.name,
        birthDate: safeParseDate(birthday.birthDate),
        yearUnknown: birthday.yearUnknown ?? false,
        relationship: birthday.relationship,
        customRelationship: birthday.customRelationship ?? '',
        photoUri: birthday.photoUri,
        notes: birthday.notes ?? '',
        reminders: birthday.reminders ?? ['1week', '1day', 'morning'],
      }}
      onSave={handleSave}
      onCancel={() => router.back()}
      saveLabel="Save Changes"
    />
  );
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  errorText: {
    fontSize: 18,
    color: Colors.textLight,
  },
});
