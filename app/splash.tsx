import { View, Text, ActivityIndicator, StyleSheet } from "react-native";

export default function Splash() {
  return (
    <View style={s.container}>
      <Text style={s.title}>Task Manager</Text>
      <Text style={s.subtitle}>Organize your work, achieve more</Text>
      <ActivityIndicator size="large" color="#fff" style={{ marginTop: 32 }} />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#111" },
  title: { fontSize: 32, fontWeight: "800", color: "#fff", marginBottom: 8 },
  subtitle: { fontSize: 16, color: "#aaa" },
});
