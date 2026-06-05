import { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { verifyOTP, resendOTP, getPendingPassword, clearPendingPassword } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { sendEmail } from "@/lib/email";
import { OTPExpiredError, VerificationCodeError, AuthenticationError } from "@/lib/errors";

const OTP_EXPIRY_SECONDS = 300; // 5 minutes

export default function Verify() {
  const { email, userId, fullName } = useLocalSearchParams<{ email: string; userId: string; fullName: string }>();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(OTP_EXPIRY_SECONDS);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const onVerify = async () => {
    if (code.length < 6) return Alert.alert("Invalid", "Enter the 6-digit code");
    if (!userId) return Alert.alert("Error", "Missing user information");
    setLoading(true);
    try {
      await verifyOTP(userId, code);

      const pw = email ? getPendingPassword(email) : undefined;
      if (email && pw) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password: pw,
        });
        if (signInError) throw new AuthenticationError(signInError.message);
        clearPendingPassword(email);
      }

      if (email && fullName) {
        sendEmail(email, "welcome", { name: fullName }).catch(() => {});
      }
      Alert.alert("Verified!", "Your email has been verified.", [
        { text: "Continue", onPress: () => router.replace("/(app)") },
      ]);
    } catch (e: any) {
      if (e instanceof OTPExpiredError) {
        Alert.alert("Code expired", "Your verification code has expired. Request a new one.");
      } else if (e instanceof VerificationCodeError) {
        Alert.alert("Invalid code", e.message);
      } else {
        Alert.alert("Verification failed", e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    if (!userId || !email || !fullName) return;
    setResending(true);
    try {
      await resendOTP(userId, email, fullName);
      setCountdown(OTP_EXPIRY_SECONDS);
      setCode("");
      Alert.alert("Sent", "A new verification code has been emailed to you.");
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setResending(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <View style={s.container}>
      <Text style={s.title}>Verify your email</Text>
      <Text style={s.subtitle}>Code sent to {email}</Text>
      <TextInput style={s.input} placeholder="123456" keyboardType="number-pad" maxLength={6}
        value={code} onChangeText={setCode} placeholderTextColor="#888" />
      <Pressable style={[s.btn, loading && s.btnDisabled]} onPress={onVerify} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Verify</Text>}
      </Pressable>
      <View style={s.footer}>
        <Text style={s.timer}>Code expires in {formatTime(countdown)}</Text>
        <Pressable onPress={onResend} disabled={resending || countdown > 0}>
          {resending ? (
            <ActivityIndicator size="small" color="#2563eb" />
          ) : (
            <Text style={[s.link, countdown > 0 && s.linkDisabled]}>Resend code</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "center", backgroundColor: "#fff" },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 4 },
  subtitle: { color: "#666", marginBottom: 24 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 24, textAlign: "center", letterSpacing: 8 },
  btn: { backgroundColor: "#111", padding: 14, borderRadius: 8, alignItems: "center" },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  footer: { alignItems: "center", marginTop: 24, gap: 12 },
  timer: { color: "#888", fontSize: 13 },
  link: { color: "#2563eb", textAlign: "center", fontWeight: "500" },
  linkDisabled: { opacity: 0.3 },
});
