import Colors from '@/constants/colors';
import { RelationshipType } from '@/types/birthday';

export function getRelationshipColor(relationship: RelationshipType | string): string {
  const map: Record<string, string> = {
    Family: Colors.family,
    Friend: Colors.friend,
    Colleague: Colors.colleague,
    Partner: Colors.partner,
    Other: Colors.other,
  };
  return map[relationship] ?? Colors.other;
}

export const RELATIONSHIPS: RelationshipType[] = [
  'Family',
  'Friend',
  'Colleague',
  'Partner',
  'Other',
];

export const REMINDER_OPTIONS = [
  { value: '1month' as const, label: '1 Month Before' },
  { value: '1week' as const, label: '1 Week Before' },
  { value: '3days' as const, label: '3 Days Before' },
  { value: '1day' as const, label: '1 Day Before' },
  { value: 'morning' as const, label: 'Morning Of' },
] satisfies { value: import('@/types/birthday').ReminderTime; label: string }[];
