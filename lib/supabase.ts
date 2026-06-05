import { Platform } from "react-native";
if (Platform.OS !== "web") {
  require("react-native-url-polyfill/auto");
}
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(url, anonKey, {
  auth: {
    storage: Platform.OS === "web" ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export type TaskStatus =
  | "draft" | "todo" | "in_progress" | "review" | "completed" | "archived";

export type Task = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  task_id: string | null;
  title: string | null;
  message: string;
  type: string;
  read: boolean;
  email_sent: boolean;
  created_at: string;
};

export type VerificationCode = {
  id: string;
  user_id: string;
  verification_code: string;
  type: string;
  expires_at: string;
  created_at: string;
};

export type AppRole = "admin" | "moderator" | "user";

export type UserProfile = {
  id: string;
  email: string | null;
  fullName: string;
  role: AppRole;
  createdAt: string;
  lastSignInAt: string | null;
  taskCount: number;
};
