import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Birthday, ReminderTime } from '@/types/birthday';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return true;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

function getTimeframeText(reminderType: ReminderTime): string {
  switch (reminderType) {
    case '1month':
      return 'in 1 month';
    case '1week':
      return 'in 1 week';
    case '3days':
      return 'in 3 days';
    case '1day':
      return 'tomorrow';
    case 'morning':
      return 'today';
  }
}

function getDaysBeforeBirthday(reminderType: ReminderTime): number {
  switch (reminderType) {
    case '1month':
      return 30;
    case '1week':
      return 7;
    case '3days':
      return 3;
    case '1day':
      return 1;
    case 'morning':
      return 0;
  }
}

function getNotificationTime(reminderType: ReminderTime): { hour: number; minute: number } {
  if (reminderType === 'morning') {
    return { hour: 9, minute: 0 };
  }
  return { hour: 10, minute: 0 };
}

async function scheduleNotification(
  birthday: Birthday,
  reminderType: ReminderTime
): Promise<string | null> {
  if (Platform.OS === 'web') {
    return null;
  }

  try {
    const birthDate = new Date(birthday.birthDate);
    const now = new Date();
    const currentYear = now.getFullYear();

    let nextBirthday = new Date(
      currentYear,
      birthDate.getMonth(),
      birthDate.getDate()
    );

    if (nextBirthday < now) {
      nextBirthday.setFullYear(currentYear + 1);
    }

    const daysBeforeBirthday = getDaysBeforeBirthday(reminderType);
    const notificationDate = new Date(nextBirthday);
    notificationDate.setDate(notificationDate.getDate() - daysBeforeBirthday);

    const { hour, minute } = getNotificationTime(reminderType);
    notificationDate.setHours(hour, minute, 0, 0);

    if (notificationDate <= now) {
      return null;
    }

    const age = nextBirthday.getFullYear() - birthDate.getFullYear();
    const timeframeText = getTimeframeText(reminderType);

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: '🎂 Birthday Reminder',
        body: `${birthday.name}'s birthday is ${timeframeText}! They'll be turning ${age}.`,
        data: { birthdayId: birthday.id },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notificationDate,
      } as Notifications.DateTriggerInput,
    });

    console.log(
      `Scheduled notification for ${birthday.name} - ${reminderType} at ${notificationDate.toLocaleString()}`
    );

    return identifier;
  } catch (error) {
    console.error('Error scheduling notification:', error);
    return null;
  }
}

export async function scheduleAllNotifications(birthday: Birthday): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    await cancelNotifications(birthday.id);

    if (!birthday.reminders || birthday.reminders.length === 0) {
      return;
    }

    for (const reminderType of birthday.reminders) {
      await scheduleNotification(birthday, reminderType);
    }
  } catch (error) {
    console.error('Error scheduling notifications:', error);
  }
}

export async function cancelNotifications(birthdayId: string): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    const allNotifications = await Notifications.getAllScheduledNotificationsAsync();
    const notificationsToCancel = allNotifications.filter(
      (notification) => notification.content.data?.birthdayId === birthdayId
    );

    for (const notification of notificationsToCancel) {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
    }

    console.log(`Cancelled ${notificationsToCancel.length} notifications for birthday ${birthdayId}`);
  } catch (error) {
    console.error('Error cancelling notifications:', error);
  }
}

export async function rescheduleAllNotifications(birthdays: Birthday[]): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    console.log('Cancelled all notifications, rescheduling...');

    for (const birthday of birthdays) {
      await scheduleAllNotifications(birthday);
    }

    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    console.log(`Total scheduled notifications: ${scheduled.length}`);
  } catch (error) {
    console.error('Error rescheduling notifications:', error);
  }
}
