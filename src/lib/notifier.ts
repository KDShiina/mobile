// Lightweight runtime wrapper around expo-notifications.
// Avoids hard dependency so the app still runs if the module isn't installed.

let Notifications: any = null as any;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Notifications = require('expo-notifications');
} catch {
  Notifications = null;
}

export async function ensurePermissions(): Promise<boolean> {
  if (!Notifications) return false;
  try {
    const settings = await Notifications.getPermissionsAsync?.();
    if (!settings || settings.status !== 'granted') {
      const req = await Notifications.requestPermissionsAsync?.();
      if (!req || req.status !== 'granted') return false;
    }
    // Android channel
    await Notifications.setNotificationChannelAsync?.('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance?.DEFAULT ?? 3,
    });
    return true;
  } catch {
    return false;
  }
}

export async function presentLocal(title: string, body: string) {
  if (!Notifications) return;
  try {
    await Notifications.scheduleNotificationAsync?.({
      content: { title, body },
      trigger: null, // immediate
    });
  } catch {}
}

export async function scheduleLocalAt(idempotentKey: string, title: string, body: string, when: number): Promise<string | null> {
  if (!Notifications) return null;
  try {
    const trigger = new Date(when);
    const id = await Notifications.scheduleNotificationAsync?.({
      content: { title, body },
      trigger,
    });
    return id || null;
  } catch {
    return null;
  }
}

export async function cancelScheduled(id: string) {
  if (!Notifications) return;
  try { await Notifications.cancelScheduledNotificationAsync?.(id); } catch {}
}

