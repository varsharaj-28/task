import { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { hasRole } from "@/lib/auth";
import { listAllUsers, updateUserRole } from "@/lib/admin";
import type { UserProfile } from "@/lib/supabase";

export default function AdminUsers() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const isAdmin = await hasRole("admin");
    if (!isAdmin) { setAuthorized(false); return; }
    setAuthorized(true);
    const data = await listAllUsers();
    setUsers(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const toggleRole = (userId: string, currentRole: string, email: string | null) => {
    const newRole = currentRole === "admin" ? "user" : "admin";
    Alert.alert(
      `Change role to ${newRole}?`,
      `Update ${email ?? userId} to ${newRole}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: async () => {
            try {
              await updateUserRole(userId, newRole as "admin" | "user");
              load();
            } catch (e: any) {
              Alert.alert("Error", e.message);
            }
          },
        },
      ]
    );
  };

  if (loading) return <View style={s.center}><ActivityIndicator size="large" /></View>;
  if (!authorized) return <View style={s.center}><Text style={s.error}>Access denied. Admin only.</Text></View>;

  return (
    <View style={s.container}>
      <FlatList
        data={users}
        keyExtractor={(u) => u.id}
        ListEmptyComponent={<Text style={s.empty}>No users found</Text>}
        renderItem={({ item }) => (
          <View style={s.row}>
            <View style={s.avatar}>
              <Text style={s.avatarText}>{(item.email?.charAt(0) ?? "?").toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.email}>{item.email ?? "No email"}</Text>
              <Text style={s.meta}>Tasks: {item.taskCount} · Joined: {new Date(item.createdAt).toLocaleDateString()}</Text>
            </View>
            <Pressable
              style={[s.roleBadge, item.role === "admin" && s.roleAdmin]}
              onPress={() => toggleRole(item.id, item.role, item.email)}
            >
              <Text style={[s.roleText, item.role === "admin" && s.roleTextAdmin]}>
                {item.role}
              </Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  error: { color: "#dc2626", fontSize: 16 },
  empty: { textAlign: "center", color: "#888", marginTop: 48 },
  row: { flexDirection: "row", padding: 14, borderBottomWidth: 1, borderColor: "#f0f0f0", alignItems: "center", gap: 12 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#111", justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  email: { fontSize: 15, fontWeight: "500" },
  meta: { fontSize: 12, color: "#888", marginTop: 2 },
  roleBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, backgroundColor: "#f0f0f0" },
  roleAdmin: { backgroundColor: "#fef3c7" },
  roleText: { fontSize: 12, fontWeight: "600", textTransform: "uppercase" },
  roleTextAdmin: { color: "#d97706" },
});
