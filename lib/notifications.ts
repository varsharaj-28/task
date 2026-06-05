import { supabase, type Notification } from "./supabase";

export async function listNotifications(): Promise<Notification[]> {
  const { data, error } = await supabase
    .from("notifications").select("*").order("created_at", { ascending: false }).limit(50);
  if (error) throw error;
  return data ?? [];
}

export async function markRead(id: string) {
  const { error } = await supabase.from("notifications").update({ read: true }).eq("id", id);
  if (error) throw error;
}

export async function markAllRead() {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return;
  const { error } = await supabase
    .from("notifications").update({ read: true }).eq("user_id", userRes.user.id).eq("read", false);
  if (error) throw error;
}

export async function getUnreadCount(): Promise<number> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return 0;
  const { count, error } = await supabase
    .from("notifications").select("*", { count: "exact", head: true })
    .eq("user_id", userRes.user.id).eq("read", false);
  if (error) return 0;
  return count ?? 0;
}

export function subscribeNotifications(userId: string, onInsert: (n: Notification) => void) {
  const channel = supabase
    .channel(`notifications:${userId}`)
    .on("postgres_changes",
      { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      (payload) => onInsert(payload.new as Notification))
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

export function getNotificationIcon(type: string): string {
  switch (type) {
    case "task_created": return "📝";
    case "task_updated": return "✏️";
    case "task_completed": return "✅";
    case "task_deleted": return "🗑️";
    case "welcome": return "👋";
    case "email": return "📧";
    default: return "🔔";
  }
}
