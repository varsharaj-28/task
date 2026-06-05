import { supabase, type Task, type UserProfile } from "./supabase";
import { UnauthorizedError } from "./errors";

export async function listAllUsers(): Promise<UserProfile[]> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) throw new UnauthorizedError("Not authenticated");

  const { data, error } = await supabase.from("all_users").select("*").order("created_at", { ascending: false });
  if (error) throw error;

  return (data ?? []).map((u: any) => ({
    id: u.id,
    email: u.email,
    fullName: "",
    role: u.role as UserProfile["role"],
    createdAt: u.created_at,
    lastSignInAt: u.last_sign_in_at,
    taskCount: u.task_count ?? 0,
  }));
}

export async function listAllTasks(): Promise<Task[]> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) throw new UnauthorizedError("Not authenticated");

  const { data, error } = await supabase
    .from("tasks").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function updateUserRole(userId: string, newRole: "admin" | "user") {
  const { data: existing } = await supabase
    .from("user_roles").select("id").eq("user_id", userId).maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("user_roles").update({ role: newRole }).eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("user_roles").insert({ user_id: userId, role: newRole });
    if (error) throw error;
  }
}

export async function getDashboardStats() {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) throw new UnauthorizedError("Not authenticated");

  const { count: totalUsers } = await supabase
    .from("all_users").select("*", { count: "exact", head: true });

  const { count: totalTasks } = await supabase
    .from("tasks").select("*", { count: "exact", head: true });

  const { count: completedTasks } = await supabase
    .from("tasks").select("*", { count: "exact", head: true }).eq("status", "completed");

  const { count: admins } = await supabase
    .from("user_roles").select("*", { count: "exact", head: true }).eq("role", "admin");

  return {
    totalUsers: totalUsers ?? 0,
    totalTasks: totalTasks ?? 0,
    completedTasks: completedTasks ?? 0,
    admins: admins ?? 0,
  };
}
