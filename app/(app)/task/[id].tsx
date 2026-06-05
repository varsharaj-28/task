import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ScrollView, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getTask, updateTask, deleteTask } from "@/lib/tasks";
import { getUserProfile } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { TaskLifecycleError } from "@/lib/errors";
import { VALID_TRANSITIONS } from "@/lib/errors";
import type { TaskStatus } from "@/lib/supabase";

const STATUSES: TaskStatus[] = ["draft", "todo", "in_progress", "review", "completed", "archived"];

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { data: task, isLoading } = useQuery({ queryKey: ["task", id], queryFn: () => getTask(id!) });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");

  useEffect(() => {
    if (task) { setTitle(task.title); setDescription(task.description ?? ""); setStatus(task.status); }
  }, [task]);

  const save = useMutation({
    mutationFn: async () => {
      const result = await updateTask(id!, { title: title.trim(), description: description.trim() || null, status });
      if (result.status === "completed") {
        getUserProfile().then((p) => {
          if (p?.email) {
            sendEmail(p.email, "task_completed", { task_title: title, name: p.fullName || "there" }).catch(() => {});
          }
        });
      }
      return result;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["task", id] });
      router.back();
    },
    onError: (e: any) => {
      if (e instanceof TaskLifecycleError) {
        Alert.alert("Invalid transition", e.message);
      } else {
        Alert.alert("Error", e.message);
      }
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteTask(id!),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tasks"] }); router.back(); },
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  const availableTransitions = task ? VALID_TRANSITIONS[task.status] ?? [] : [];

  if (isLoading || !task) return <View style={s.center}><ActivityIndicator /></View>;

  return (
    <ScrollView style={s.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={s.h1}>Edit task</Text>
      <TextInput style={s.input} value={title} onChangeText={setTitle} placeholder="Title" placeholderTextColor="#888" />
      <TextInput style={[s.input, { height: 120, textAlignVertical: "top" }]} multiline
        value={description} onChangeText={setDescription} placeholder="Description" placeholderTextColor="#888" />

      <Text style={s.label}>Status</Text>
      <Text style={s.currentStatus}>Current: {task.status.replace("_", " ")}</Text>
      <View style={s.statusRow}>
        {STATUSES.map((st) => {
          const isAllowed = st === task.status || availableTransitions.includes(st);
          const isActive = status === st;
          return (
            <Pressable
              key={st}
              style={[
                s.chip,
                isActive && s.chipActive,
                !isAllowed && s.chipDisabled,
              ]}
              onPress={() => isAllowed && setStatus(st)}
            >
              <Text style={[
                s.chipText,
                isActive && s.chipTextActive,
                !isAllowed && s.chipTextDisabled,
              ]}>{st.replace("_", " ")}</Text>
            </Pressable>
          );
        })}
      </View>

      {task.completed_at && (
        <Text style={s.completedAt}>Completed: {new Date(task.completed_at).toLocaleString()}</Text>
      )}

      <Text style={s.meta}>Created: {new Date(task.created_at).toLocaleString()}</Text>
      <Text style={s.meta}>Updated: {new Date(task.updated_at).toLocaleString()}</Text>

      <Pressable style={[s.btn, save.isPending && s.btnDisabled]} onPress={() => save.mutate()} disabled={save.isPending}>
        <Text style={s.btnText}>{save.isPending ? "Saving..." : "Save"}</Text>
      </Pressable>

      <Pressable style={s.btnDanger} onPress={() =>
        Alert.alert("Delete task?", "", [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: () => remove.mutate() },
        ])
      }>
        <Text style={s.btnText}>Delete</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  h1: { fontSize: 24, fontWeight: "700", marginBottom: 16 },
  label: { fontWeight: "600", marginTop: 8, marginBottom: 4, fontSize: 15 },
  currentStatus: { color: "#888", fontSize: 13, marginBottom: 8, textTransform: "capitalize" },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 16 },
  statusRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: "#ddd" },
  chipActive: { backgroundColor: "#111", borderColor: "#111" },
  chipDisabled: { opacity: 0.3 },
  chipText: { color: "#333", fontSize: 13, textTransform: "capitalize" },
  chipTextActive: { color: "#fff" },
  chipTextDisabled: { color: "#999" },
  completedAt: { fontSize: 12, color: "#10b981", fontWeight: "500", marginBottom: 4 },
  meta: { fontSize: 11, color: "#aaa", marginBottom: 2 },
  btn: { backgroundColor: "#111", padding: 14, borderRadius: 8, alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.5 },
  btnDanger: { backgroundColor: "#dc2626", padding: 14, borderRadius: 8, alignItems: "center", marginTop: 12 },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 16 },
});
