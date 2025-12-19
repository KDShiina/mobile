import React, { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuthRole } from "@/hooks/useAuthRole";
import { ROLES } from "@/types/role";
import AuthStack from "@/navigation/AuthStack";
import AdminTabs from "@/navigation/AdminTabs";
import StaffTabs from "@/navigation/StaffTabs";
import ResidentTabs from "@/navigation/ResidentTabs";
import { subscribePublishedAll } from "@/lib/notifications";
import { ensurePermissions, presentLocal, scheduleLocalAt } from "@/lib/notifier";
import { addSeenId, getScheduledMap, setScheduledMap, getSeenIds } from "@/lib/localStore";
// Dark mode toggling removed; keep notifications only

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { loading, profile } = useAuthRole();

  useEffect(() => {
    let unsub: any;
    const run = async () => {
      // only subscribe once user is known
      if (!profile) return;
      // Dark mode handling removed
      await ensurePermissions();
      const seen = await getSeenIds();
      let scheduledMap = await getScheduledMap();
      unsub = subscribePublishedAll(async (list) => {
        const now = Date.now();
        const publishedIds = new Set<string>();
        for (const n of list) {
          const id = String((n as any).id);
          publishedIds.add(id);
          const title = n.title || 'Thông báo';
          const body = n.message || '';
          const when = n.scheduledAt ?? now;
          if (when <= now) {
            if (!seen.has(id)) {
              await presentLocal(title, body);
              await addSeenId(id);
            }
          } else {
            // schedule in future; idempotent based on doc id
            if (!scheduledMap[id]) {
              const schedId = await scheduleLocalAt(id, title, body, when);
              if (schedId) {
                scheduledMap = { ...scheduledMap, [id]: schedId };
                await setScheduledMap(scheduledMap);
              }
            }
          }
        }
        // cancel any locally scheduled notifs that are no longer published
        const entries = Object.entries(scheduledMap);
        const toRemove: string[] = [];
        for (const [docId, schedId] of entries) {
          if (!publishedIds.has(docId)) {
            try { await (await import('@/lib/notifier')).cancelScheduled(schedId); } catch {}
            toRemove.push(docId);
          }
        }
        if (toRemove.length) {
          const next = { ...scheduledMap } as any;
          toRemove.forEach((k) => delete next[k]);
          scheduledMap = next;
          await setScheduledMap(scheduledMap);
        }
      });
    };
    run();
    return () => unsub && unsub();
  }, [profile?.uid]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!profile ? (
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : profile.role === ROLES.ADMIN ? (
        <Stack.Screen name="Admin" component={AdminTabs} />
      ) : profile.role === ROLES.STAFF ? (
        <Stack.Screen name="Staff" component={StaffTabs} />
      ) : (
        <Stack.Screen name="Resident" component={ResidentTabs} />
      )}
    </Stack.Navigator>
  );
}
