import AsyncStorage from '@react-native-async-storage/async-storage';

const SEEN_KEY = 'notif_seen_ids';
const SCHEDULED_KEY = 'notif_scheduled_map'; // JSON map: { [docId]: scheduledId }

export async function getSeenIds(): Promise<Set<string>> {
  try {
    const raw = await AsyncStorage.getItem(SEEN_KEY);
    const arr: string[] = raw ? JSON.parse(raw) : [];
    return new Set(arr);
  } catch { return new Set(); }
}

export async function addSeenId(id: string): Promise<void> {
  const set = await getSeenIds();
  if (set.has(id)) return;
  set.add(id);
  try { await AsyncStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(set))); } catch {}
}

type SMap = Record<string, string>;

export async function getScheduledMap(): Promise<SMap> {
  try {
    const raw = await AsyncStorage.getItem(SCHEDULED_KEY);
    return raw ? (JSON.parse(raw) as SMap) : {};
  } catch { return {}; }
}

export async function setScheduledMap(map: SMap): Promise<void> {
  try { await AsyncStorage.setItem(SCHEDULED_KEY, JSON.stringify(map)); } catch {}
}

