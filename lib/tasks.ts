import { supabase, type Task, type TaskStatus } from "./supabase";
import { DuplicateTaskError, TaskLifecycleError, UnauthorizedError, NotFoundError } from "./errors";
import { validateTransition } from "./errors";
import { captureWithContext } from "./sentry";

export async function listTasks(): Promise<Task[]> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) throw new UnauthorizedError("Not authenticated");
  const { data, error } = await supabase
    .from("tasks").select("*").order("created_at", { ascending: false });
  if (error) {
    captureWithContext(error, {
      tags: { error_type: "SupabaseError" },
      extra: { operation: "listTasks", screen: "TaskList" },
    });
    throw error;
  }
  return data ?? [];
}

export async function getTask(id: string): Promise<Task> {
  const { data, error } = await supabase.from("tasks").select("*").eq("id", id).single();
  if (error) {
    if (error.code === "PGRST116") throw new NotFoundError("Task");
    captureWithContext(error, {
      tags: { error_type: "SupabaseError" },
      extra: { operation: "getTask", taskId: id, screen: "TaskDetail" },
    });
    throw error;
  }
  return data;
}

export async function createTask(input: { title: string; description?: string }) {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) throw new UnauthorizedError("Not authenticated");

  const { data: existing } = await supabase
    .from("tasks").select("id").eq("title", input.title.trim()).eq("user_id", userRes.user.id).maybeSingle();
  if (existing) {
    const error = new DuplicateTaskError(input.title);
    captureWithContext(error, {
      tags: { error_type: "DuplicateTaskError" },
      extra: { title: input.title, userId: userRes.user.id, screen: "CreateTask" },
    });
    throw error;
  }

  const { data, error } = await supabase.from("tasks").insert({
    title: input.title.trim(),
    description: input.description?.trim() ?? null,
    user_id: userRes.user.id,
    status: "todo" as TaskStatus,
  }).select().single();

  if (error) {
    captureWithContext(error, {
      tags: { error_type: "CRUDError" },
      extra: { operation: "createTask", userId: userRes.user.id, screen: "CreateTask" },
    });
    throw error;
  }
  return data as Task;
}

export async function updateTask(
  id: string,
  patch: Partial<Pick<Task, "title" | "description" | "completed" | "status">>,
) {
  if (patch.status) {
    const { data: current } = await supabase.from("tasks").select("status").eq("id", id).single();
    if (current) {
      try {
        validateTransition(current.status, patch.status);
      } catch (err) {
        captureWithContext(err as Error, {
          tags: { error_type: "LifecycleValidationError" },
          extra: { taskId: id, from: current.status, to: patch.status, screen: "TaskDetail" },
        });
        throw err;
      }
    }
  }

  const { data, error } = await supabase
    .from("tasks").update(patch).eq("id", id).select().single();

  if (error) {
    captureWithContext(error, {
      tags: { error_type: "CRUDError" },
      extra: { operation: "updateTask", taskId: id, screen: "TaskDetail" },
    });
    throw error;
  }
  return data as Task;
}

export async function deleteTask(id: string) {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) {
    captureWithContext(error, {
      tags: { error_type: "CRUDError" },
      extra: { operation: "deleteTask", taskId: id, screen: "TaskDetail" },
    });
    throw error;
  }
}

export async function updateTaskStatus(id: string, newStatus: TaskStatus) {
  return updateTask(id, { status: newStatus });
}
