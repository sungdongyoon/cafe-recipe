import "server-only";
import { createHmac } from "node:crypto";
export const resetCookie = "cafe-password-reset";
export function recoveryProof(token: string) {
  return createHmac("sha256", process.env.SUPABASE_SECRET_KEY!)
    .update("password-reset:" + token)
    .digest("hex");
}
