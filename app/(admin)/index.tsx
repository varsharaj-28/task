import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, ActivityIndicator, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { hasRole } from "@/lib/auth";
import { getDashboardStats } from "@/lib/admin";
import { Users, ListTodo, CheckCircle, Shield } from "lucide-react-native";

export default function AdminDashboard() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [stats, setStats] = useState({ totalUsers: 0, totalTasks: 0, completedTasks: 0, admins: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      hasRole("admin"),
      getDashboardStats(),
    ]).then(([isAdmin, data]) => {
      if (!isAdmin) { setAuthorized(false); return; }
      setAuthorized(true);
      setStats(data);
    }).catch(() => setAuthorized(false))
    .finally(() => setLoading(false));
  }, []);

  if (loading) return <View style={s.center}><ActivityIndicator size="large" /></View>;
  if (!authorized) return <View style={s.center}><Text style={s.error}>Access denied. Admin only.</Text></View>;

  const cards = [
    { icon: <Users color="#3b82f6" size={24} />, label: "Total Users", value: stats.totalUsers, color: "#3b82f6" },
    { icon: <ListTodo color="#f59e0b" size={24} />, label: "Total Tasks", value: stats.totalTasks, color: "#f59e0b" },
    { icon: <CheckCircle color="#10b981" size={24} />, label: "Completed", value: stats.completedTasks, color: "#10b981" },
    { icon: <Shield color="#8b5cf6" size={24} />, label: "Admins", value: stats.admins, color: "#8b5cf6" },
  ];

  return (
    <ScrollView style={s.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={s.h1}>Admin Dashboard</Text>
      <View style={s.grid}>
        {cards.map((card, i) => (
          <View key={i} style={[s.card, { borderLeftColor: card.color }]}>
            {card.icon}
            <Text style={s.cardValue}>{card.value}</Text>
            <Text style={s.cardLabel}>{card.label}</Text>
          </View>
        ))}
      </View>
      <Pressable style={s.menuBtn} onPress={() => router.push("/(admin)/users")}>
        <Users color="#fff" size={20} />
        <Text style={s.menuText}>Manage Users</Text>
      </Pressable>
      <Pressable style={s.menuBtn} onPress={() => router.push("/(app)")}>
        <ListTodo color="#fff" size={20} />
        <Text style={s.menuText}>View All Tasks</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  error: { color: "#dc2626", fontSize: 16 },
  h1: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 24 },
  card: { width: "47%", backgroundColor: "#f8f8f8", borderRadius: 12, padding: 16, borderLeftWidth: 4 },
  cardValue: { fontSize: 28, fontWeight: "800", marginTop: 8 },
  cardLabel: { fontSize: 13, color: "#888", marginTop: 2 },
  menuBtn: { flexDirection: "row", backgroundColor: "#111", padding: 16, borderRadius: 10, alignItems: "center", gap: 12, marginBottom: 12 },
  menuText: { color: "#fff", fontWeight: "600", fontSize: 16 },
});
