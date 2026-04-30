import { Platform, Share } from 'react-native';

export interface ExportData {
  exportedAt: string;
  user: {
    id: string;
    email: string;
    name: string;
    policyAccepted?: boolean;
  };
  birthdays: Array<Record<string, any>>;
}

export function buildExportData(user: any, birthdays: Array<any>): ExportData {
  return {
    exportedAt: new Date().toISOString(),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      policyAccepted: user.policyAccepted,
    },
    birthdays: birthdays.map((birthday) => ({
      id: birthday.id,
      name: birthday.name,
      birthDate: birthday.birthDate,
      relationship: birthday.relationship,
      customRelationship: birthday.customRelationship,
      photoUri: birthday.photoUri,
      notes: birthday.notes,
      reminders: birthday.reminders,
      createdAt: birthday.createdAt,
    })),
  };
}

export async function shareExportData(user: any, birthdays: Array<any>) {
  const exportPayload = buildExportData(user, birthdays);
  const payload = JSON.stringify(exportPayload, null, 2);

  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(payload);
    return;
  }

  await Share.share({
    title: 'Birthday App Data Export',
    message: payload,
  });
}
