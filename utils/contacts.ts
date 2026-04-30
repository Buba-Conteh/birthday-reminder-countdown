import * as Contacts from 'expo-contacts';

export interface DeviceContact {
  id: string;
  name: string;
  phoneNumbers: string[];
  emailAddresses: string[];
  birthday?: Date;
  thumbnailUri?: string;
  relationship?: string;
}

export async function requestContactsPermission(): Promise<boolean> {
  const { status } = await Contacts.requestPermissionsAsync();
  return status === 'granted';
}

export async function getContactsPermissionStatus(): Promise<boolean> {
  const { status } = await Contacts.getPermissionsAsync();
  return status === 'granted';
}

export async function pickContact(): Promise<DeviceContact | null> {
  const hasPermission = await requestContactsPermission();
  
  if (!hasPermission) {
    throw new Error('Contacts permission not granted');
  }

  // Use the native contact picker
  const result = await Contacts.presentContactPickerAsync();
  
  console.log('[Contacts] Raw contact result keys:', result ? Object.keys(result) : 'null');
  console.log('[Contacts] Raw contact result:', JSON.stringify(result));
  
  if (!result) {
    return null;
  }

  // Build name from available fields (different contacts may store name differently)
  const firstName = (result as any).firstName || (result as any).givenName || '';
  const lastName = (result as any).lastName || (result as any).familyName || '';
  const displayName = result.name || result.displayName || '';
  
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || displayName;
  
  console.log('[Contacts] Name parts:', { firstName, lastName, displayName, fullName });

  // Try to determine relationship from contact fields
  // Contacts might store this in label, relationship, or notes fields
  const contactRelationship = (result as any).relationship || (result as any).label || '';
  console.log('[Contacts] Raw relationship:', contactRelationship);

  const contact: DeviceContact = {
    id: result.id || '',
    name: fullName,
    phoneNumbers: result.phoneNumbers?.map((p) => p.number) || [],
    emailAddresses: result.emailAddresses?.map((e) => e.email) || [],
    birthday: result.birthday ? new Date(result.birthday.year, result.birthday.month - 1, result.birthday.day) : undefined,
    thumbnailUri: result.thumbnailPath || undefined,
    relationship: contactRelationship || undefined,
  };
  
  console.log('[Contacts] Parsed contact:', JSON.stringify(contact));
  
  return contact;
}