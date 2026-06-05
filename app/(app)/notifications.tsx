import { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listNotifications, markRead, markAllRead, subscribeNotifications, getNotificationIcon } from "@/lib/notifications";
import { supabase, type Notification } from "@/lib/supabase";

export default function Notifications() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ["notifications"], queryFn: listNotifications });

  useEffect(() => {
    let unsub: (() => void) | undefined;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) unsub = subscribeNotifications(data.user.id,
        () => qc.invalidateQueries({ queryKey: ["notifications"] }));
    });
    return () => unsub?.();
  }, [qc]);

  if (isLoading) return <View style={s.center}><ActivityIndicator /></View>;

  const unreadCount = data.filter((n: Notification) => !n.read).length;

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.h1}>Notifications</Text>
        {unreadCount > 0 && (
          <Pressable onPress={() => { markAllRead(); qc.invalidateQueries({ queryKey: ["notifications"] }); }}>
            <Text style={s.markAll}>Mark all read</Text>
          </Pressable>
        )}
      </View>
      <FlatList
        data={data}
        keyExtractor={(n) => n.id}
        ListEmptyComponent={<Text style={s.empty}>No notifications</Text>}
        renderItem={({ item }) => (
          <Pressable style={[s.row, !item.read && s.unread]}
            onPress={async () => {
              if (!item.read) { await markRead(item.id); qc.invalidateQueries({ queryKey: ["notifications"] }); }
            }}>
            <Text style={s.icon}>{getNotificationIcon(item.type)}</Text>
            <View style={{ flex: 1 }}>
              {item.title ? <Text style={s.title}>{item.title}</Text> : null}
              <Text style={[s.msg, !item.read && s.msgUnread]}>{item.message}</Text>
              <View style={s.metaRow}>
                <Text style={s.time}>{new Date(item.created_at).toLocaleString()}</Text>
                {item.email_sent && <Text style={s.emailBadge}>📧</Text>}
              </View>
            </View>
            {!item.read && <View style={s.dot} />}
          </Pressable>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", paddingTop: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, marginBottom: 8 },
  h1: { fontSize: 28, fontWeight: "700" },
  markAll: { color: "#2563eb", fontSize: 14, fontWeight: "500" },
  empty: { textAlign: "center", color: "#888", marginTop: 48 },
  row: { flexDirection: "row", padding: 14, borderBottomWidth: 1, borderColor: "#f0f0f0", alignItems: "flex-start", gap: 10 },
  unread: { backgroundColor: "#f0f9ff" },
  icon: { fontSize: 20, marginTop: 2 },
  title: { fontSize: 14, fontWeight: "600", marginBottom: 2 },
  msg: { fontSize: 14, color: "#555" },
  msgUnread: { color: "#111", fontWeight: "500" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  time: { fontSize: 11, color: "#aaa" },
  emailBadge: { fontSize: 11 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#3b82f6", marginTop: 6 },
});
