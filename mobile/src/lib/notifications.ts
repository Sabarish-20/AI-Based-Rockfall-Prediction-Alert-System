import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch (err) {
    console.warn('[PitGuard] Notification permission request failed:', err);
    return false;
  }
}

let pendingEvacuateNotificationId: string | null = null;

/**
 * Pre-schedules the evacuate alert at an OS level for the wall-clock time
 * it's projected to occur, rather than relying on a live JS callback --
 * this is what lets it fire "even if the app is backgrounded" (spec
 * acceptance criterion): the OS notification scheduler runs independently
 * of whether the JS thread is suspended. Called whenever tier reaches WARN.
 *
 * expo-notifications' local scheduling works in Expo Go; a full native
 * (EAS) build is recommended for guaranteed delivery after the app has been
 * fully force-quit rather than just backgrounded -- see README.
 */
export async function schedulePendingEvacuateNotification(benchName: string, secondsFromNow: number): Promise<void> {
  await cancelPendingEvacuateNotification();
  if (secondsFromNow <= 0) return;

  const granted = await ensureNotificationPermission();
  if (!granted) return;

  try {
    pendingEvacuateNotificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `EVACUATE — ${benchName}`,
        body: 'Predicted failure imminent. Move to the muster point now.',
        sound: 'siren.wav',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: { kind: 'evacuate' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(secondsFromNow)),
      },
    });
  } catch (err) {
    console.warn('[PitGuard] Could not schedule evacuate notification:', err);
  }
}

export async function cancelPendingEvacuateNotification(): Promise<void> {
  if (pendingEvacuateNotificationId) {
    await Notifications.cancelScheduledNotificationAsync(pendingEvacuateNotificationId).catch(() => {});
    pendingEvacuateNotificationId = null;
  }
}

/** Fired the moment the in-app tier actually reaches EVACUATE (foreground path). */
export async function fireImmediateEvacuateNotification(benchName: string): Promise<void> {
  await cancelPendingEvacuateNotification();
  const granted = await ensureNotificationPermission();
  if (!granted) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `EVACUATE — ${benchName}`,
        body: 'Move to the muster point now.',
        sound: 'siren.wav',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: { kind: 'evacuate' },
      },
      trigger: null,
    });
  } catch (err) {
    console.warn('[PitGuard] Could not fire evacuate notification:', err);
  }
}
