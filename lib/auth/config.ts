import type { User } from "@supabase/supabase-js";
export const authUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
export function isMember(user?: User | null) {
  return Boolean(user?.email && user.email_confirmed_at);
}

// Email-link sessions can finish registration. Catalog access uses a password-authenticated session.
export function hasPasswordLogin(
  methods?: ReadonlyArray<string | { method: string }>,
) {
  return (
    methods?.some(
      (entry) =>
        (typeof entry === "string" ? entry : entry.method) === "password",
    ) ?? false
  );
}
