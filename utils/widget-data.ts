import { NativeModules, Platform } from 'react-native';
import { Birthday } from '@/types/birthday';
import { safeParseDate } from '@/utils/date';

const APP_GROUP = 'group.app.rork.birthday-reminder-countdown';
const WIDGET_KEY = 'widgetBirthdays';

export interface WidgetBirthday {
  name: string;
  daysUntil: number;
  relationship: string;
  turningAge: number | null;
}

function computePayload(birthdays: Birthday[]): WidgetBirthday[] {
  const now = new Date();
  const currentYear = now.getFullYear();

  const withDays = birthdays
    .map(b => {
      const birthDate = safeParseDate(b.birthDate);
      if (!birthDate) return null;

      const next = new Date(currentYear, birthDate.getMonth(), birthDate.getDate());
      if (next < now) next.setFullYear(currentYear + 1);

      const daysUntil = Math.ceil((next.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      const turningAge = b.yearUnknown ? null : next.getFullYear() - birthDate.getFullYear();

      return { name: b.name, daysUntil, relationship: b.relationship, turningAge };
    })
    .filter((b): b is WidgetBirthday => b !== null)
    .filter(b => b.daysUntil >= 0)
    .sort((a, b) => a.daysUntil - b.daysUntil);

  return withDays.slice(0, 2);
}

/**
 * Writes the next 2 upcoming birthdays to platform shared storage so the
 * native home-screen widget can read them.
 *
 * iOS:  Requires `react-native-shared-group-preferences` to be installed and
 *       linked. Run: bun add react-native-shared-group-preferences
 *
 * Android: Requires `react-native-android-widget` to be installed and linked.
 *          Run: bun add react-native-android-widget
 *
 * Gracefully no-ops in dev / Expo Go when the native modules are absent.
 * Never throws — widget sync failure must never affect the main app.
 */
export async function syncWidgetData(birthdays: Birthday[]): Promise<void> {
  try {
    const payload = computePayload(birthdays);
    const json = JSON.stringify(payload);

    if (Platform.OS === 'ios') {
      // react-native-shared-group-preferences exposes RNSharedGroupPreferences
      const prefs = NativeModules.RNSharedGroupPreferences;
      if (prefs && typeof prefs.setItem === 'function') {
        await new Promise<void>((resolve, reject) =>
          prefs.setItem(WIDGET_KEY, json, APP_GROUP, resolve, reject)
        );
      }
    } else if (Platform.OS === 'android') {
      // react-native-android-widget exposes RNAndroidWidget / WidgetManager
      const widgetMgr =
        NativeModules.RNAndroidWidget ?? NativeModules.WidgetManager ?? null;
      if (widgetMgr && typeof widgetMgr.updateAll === 'function') {
        widgetMgr.updateAll(json);
      }
    }
  } catch {
    // Non-critical — swallow silently
  }
}
