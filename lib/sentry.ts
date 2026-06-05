import * as Sentry from "@sentry/react-native";
import { supabase } from "./supabase";

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    tracesSampleRate: 0.2,
    enableAutoSessionTracking: true,
    beforeSend(event) {
      // Enrich with user info
      supabase.auth.getUser().then(({ data }) => {
        if (data.user) {
          event.user = {
            id: data.user.id,
            email: data.user.email ?? undefined,
          };
        }
      });
      return event;
    },
  });
}

async function captureWithContext(error: Error, context?: Record<string, unknown>) {
  if (!dsn) return;

  const { data } = await supabase.auth.getUser();
  const userId = data.user?.id;
  const email = data.user?.email;

  Sentry.withScope((scope) => {
    if (userId) scope.setUser({ id: userId, email: email ?? undefined });
    if (context) {
      Object.entries(context).forEach(([key, value]) => {
        if (key === "tags" && typeof value === "object") {
          scope.setTags(value as Record<string, string>);
        } else if (key === "extra" && typeof value === "object") {
          scope.setExtras(value as Record<string, unknown>);
        } else {
          scope.setExtra(key, value);
        }
      });
    }
    scope.setExtra("timestamp", new Date().toISOString());
    Sentry.captureException(error);
  });
}

export { Sentry, captureWithContext };
