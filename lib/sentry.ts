import { Platform } from "react-native";
import { supabase } from "./supabase";

let _Sentry: any = { wrap: (c: any) => c, captureException: () => {} };
let _captureWithContext: (error: Error, context?: Record<string, unknown>) => Promise<void> = async () => {};

try {
  const SentryModule = require("@sentry/react-native");
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

  if (dsn) {
    SentryModule.init({
      dsn,
      tracesSampleRate: 0.2,
      enableAutoSessionTracking: Platform.OS !== "web",
      enableNative: Platform.OS !== "web",
    });

    _Sentry = SentryModule;

    _captureWithContext = async (error: Error, context?: Record<string, unknown>) => {
      if (!dsn) return;
      const { data } = await supabase.auth.getUser();
      const userId = data.user?.id;
      const email = data.user?.email;

      SentryModule.withScope((scope: any) => {
        if (userId) scope.setUser({ id: userId, email: email ?? undefined });
        if (context) {
          Object.entries(context).forEach(([key, value]) => {
            if (key === "tags" && typeof value === "object") {
              scope.setTags(value);
            } else if (key === "extra" && typeof value === "object") {
              scope.setExtras(value);
            } else {
              scope.setExtra(key, value);
            }
          });
        }
        scope.setExtra("timestamp", new Date().toISOString());
        scope.setExtra("platform", Platform.OS);
        SentryModule.captureException(error);
      });
    };
  }
} catch {
  if (__DEV__) {
    console.warn("[sentry] Failed to initialize. Errors will not be reported.");
  }
}

export const Sentry = _Sentry;
export const captureWithContext = _captureWithContext;
