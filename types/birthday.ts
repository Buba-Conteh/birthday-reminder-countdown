export type RelationshipType = 'Family' | 'Friend' | 'Colleague' | 'Partner' | 'Other';

export type ReminderTime = '1month' | '1week' | '3days' | '1day' | 'morning';

export interface SavedGift {
  id: string;
  name: string;
  year: number;
  bought: boolean;
  savedAt: string;
}

export interface Birthday {
  id: string;
  name: string;
  birthDate: string;
  relationship: RelationshipType;
  customRelationship?: string;
  photoUri?: string;
  notes?: string;
  createdAt: string;
  reminders: ReminderTime[];
  wishedAt?: string;
  yearUnknown: boolean;
  savedGifts: SavedGift[];
}
