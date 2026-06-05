import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ActivityIndicator, ScrollView } from "react-native";
import { Link, useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import { signUp } from "@/lib/auth";

export default function Register() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = (): string | null => {
    if (!fullName.trim()) return "Full name is required";
    if (!email.trim()) return "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Invalid email format";
    if (password.length < 6) return "Password must be at least 6 characters";
    if (password !== confirmPassword) return "Passwords do not match";
    return null;
  };

  const onSubmit = async () => {
    const error = validate();
    if (error) return Alert.alert("Validation error", error);
    setLoading(true);
    try {
      const data = await signUp(email.trim(), password, fullName.trim());
      const userId = data.user?.id;
      if (!userId) throw new Error("Failed to get user ID");
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) throw signInError;
      router.replace("/(app)");
    } catch (e: any) {
      if (e.message?.toLowerCase().includes("already exists") || e.message?.toLowerCase().includes("already registered")) {
        const { error: loginErr } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (!loginErr) { router.replace("/(app)"); return; }
      }
      Alert.alert("Sign-up failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Text style={s.title}>Create account</Text>
      <Text style={s.subtitle}>We'll email you a verification code</Text>
      <TextInput style={s.input} placeholder="Full Name" autoCapitalize="words"
        value={fullName} onChangeText={setFullName} placeholderTextColor="#888" />
      <TextInput style={s.input} placeholder="Email" autoCapitalize="none" keyboardType="email-address"
        value={email} onChangeText={setEmail} placeholderTextColor="#888" />
      <TextInput style={s.input} placeholder="Password (min 6)" secureTextEntry
        value={password} onChangeText={setPassword} placeholderTextColor="#888" />
      <TextInput style={s.input} placeholder="Confirm Password" secureTextEntry
        value={confirmPassword} onChangeText={setConfirmPassword} placeholderTextColor="#888" />
      <Pressable style={[s.btn, loading && s.btnDisabled]} onPress={onSubmit} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Register</Text>}
      </Pressable>
      <Link href="/(auth)/login" style={s.link}>Already have an account? Sign in</Link>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  content: { padding: 24, justifyContent: "center", flexGrow: 1 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 4 },
  subtitle: { color: "#666", marginBottom: 24 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 16 },
  btn: { backgroundColor: "#111", padding: 14, borderRadius: 8, alignItems: "center" },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  link: { marginTop: 16, color: "#2563eb", textAlign: "center" },
});
