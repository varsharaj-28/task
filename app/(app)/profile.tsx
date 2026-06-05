import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import { signOut, hasRole, getUserProfile } from "@/lib/auth";
import { Shield } from "lucide-react-native";

export default function Profile() {
  const router = useRouter();
  const [profile, setProfile] = useState<{ email: string | undefined; fullName: string } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getUserProfile(),
      hasRole("admin"),
    ]).then(([p, admin]) => {
      setProfile(p);
      setIsAdmin(admin);
    }).finally(() => setLoading(false));
  }, []);

  const handleSignOut = () => {
    Alert.alert("Sign out?", "", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: () => { signOut(); router.replace("/(auth)/login"); } },
    ]);
  };

  if (loading) return <View style={s.center}><ActivityIndicator /></View>;

  return (
    <View style={s.container}>
      <Text style={s.h1}>Profile</Text>
      <View style={s.card}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{(profile?.email?.charAt(0) ?? "?").toUpperCase()}</Text>
        </View>
        {profile?.fullName ? <Text style={s.name}>{profile.fullName}</Text> : null}
        <Text style={s.email}>{profile?.email ?? "—"}</Text>
        <View style={s.roleRow}>
          <View style={[s.roleBadge, isAdmin && s.roleAdmin]}>
            <Text style={[s.roleText, isAdmin && s.roleTextAdmin]}>{isAdmin ? "Admin" : "User"}</Text>
          </View>
        </View>
      </View>

      {isAdmin && (
        <Pressable style={s.adminBtn} onPress={() => router.push("/(admin)")}>
          <Shield color="#fff" size={20} />
          <Text style={s.adminBtnText}>Admin Dashboard</Text>
        </Pressable>
      )}

      <Pressable style={s.signOutBtn} onPress={handleSignOut}>
        <Text style={s.signOutText}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#fff" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  h1: { fontSize: 28, fontWeight: "700", marginVertical: 16 },
  card: { backgroundColor: "#f8f8f8", borderRadius: 12, padding: 24, alignItems: "center", marginBottom: 16 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: "#111", justifyContent: "center", alignItems: "center", marginBottom: 12 },
  avatarText: { color: "#fff", fontSize: 24, fontWeight: "700" },
  name: { fontSize: 18, fontWeight: "600", marginBottom: 4 },
  email: { fontSize: 14, color: "#888" },
  roleRow: { flexDirection: "row", marginTop: 12 },
  roleBadge: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16, backgroundColor: "#e5e7eb" },
  roleAdmin: { backgroundColor: "#fef3c7" },
  roleText: { fontSize: 13, fontWeight: "600" },
  roleTextAdmin: { color: "#d97706" },
  adminBtn: { flexDirection: "row", backgroundColor: "#7c3aed", padding: 14, borderRadius: 8, alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 12 },
  adminBtnText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  signOutBtn: { backgroundColor: "#dc2626", padding: 14, borderRadius: 8, alignItems: "center", marginTop: 8 },
  signOutText: { color: "#fff", fontWeight: "600", fontSize: 16 },
});
