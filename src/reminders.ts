import * as Notifications from 'expo-notifications';

// One repeating local notification per time (minutes after midnight); the whole set is rebuilt on every change.
// Returns false when the phone has not allowed notifications.
async function rebuild(times: number[]): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!times.length) return true;
  if (!(await Notifications.requestPermissionsAsync()).granted) return false;
  for (const t of new Set(times)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Relax', body: 'Take a few slow breaths.', sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(t / 60), minute: t % 60 },
    });
  }
  return true;
}

// Changes arrive quickly while a time wheel spins; run them one after another so none overlap.
let queue: Promise<unknown> = Promise.resolve();
export function setReminders(times: number[]): Promise<boolean> {
  const next = queue.then(() => rebuild(times)).catch(() => false);
  queue = next;
  return next;
}