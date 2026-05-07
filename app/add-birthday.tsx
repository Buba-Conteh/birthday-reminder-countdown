import { useRouter } from 'expo-router';
import React from 'react';
import { Alert } from 'react-native';
import { BirthdayForm, BirthdayFormValues } from '@/components/birthday';
import { useBirthdays } from '@/contexts/birthdays-context';
import { useSubscription } from '@/contexts/subscription-context';

export default function AddBirthdayScreen() {
  const router = useRouter();
  const { addBirthday, birthdays } = useBirthdays();
  const { isPremium } = useSubscription();

  const handleSave = async (values: BirthdayFormValues) => {
    if (!isPremium && birthdays.length >= 10) {
      Alert.alert(
        'Limit Reached',
        "You've reached the limit of 10 birthdays on the free plan. Upgrade to Premium for unlimited birthdays!",
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/paywall') },
        ]
      );
      return;
    }

    const rawDate = values.birthDate!;
    const storedDate = values.yearUnknown
      ? new Date(1900, rawDate.getMonth(), rawDate.getDate())
      : rawDate;

    await addBirthday({
      name: values.name.trim(),
      birthDate: storedDate.toISOString(),
      yearUnknown: values.yearUnknown,
      relationship: values.relationship,
      customRelationship: values.relationship === 'Other' ? values.customRelationship.trim() : undefined,
      photoUri: values.photoUri,
      notes: values.notes.trim(),
      reminders: values.reminders,
      wishedAt: undefined,
      savedGifts: [],
    });
    router.back();
  };

  return (
    <BirthdayForm
      onSave={handleSave}
      onCancel={() => router.back()}
      saveLabel="Save Birthday"
      showContactImport
    />
  );
}
