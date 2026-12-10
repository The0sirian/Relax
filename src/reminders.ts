import * as Notifications from 'expo-notifications';

// One repeating local notification per chosen hour; the whole set is rebuilt on every change.
// Returns false when the phone has not allowed notifications.
export async function setReminders(hours: number[]): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!hours.length) return true;
  if (!(await Notifications.requestPermissionsAsync()).granted) return false;
  for (const hour of hours) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Relax', body: 'Take a few slow breaths.', sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0 },
    });
  }
  return true;
}