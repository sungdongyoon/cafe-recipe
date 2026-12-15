"use server";
import { adminAccess } from "./access";
import { createClient } from "@supabase/supabase-js";
import { authUrl } from "../../lib/auth/config";
import { revalidatePath } from "next/cache";
export async function manage(action: string, fields: FormData) {
  const { db, verified } = await adminAccess();
  if (
    !verified ||
    !["approve", "reject", "withdraw", "publish", "edit", "remove"].includes(
      action,
    )
  )
    return false;
  const id = String(fields.get("id") ?? "");
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (
    action === "withdraw" &&
    (!secret || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))
  )
    return false;
  const { data, error } = await db.rpc("admin_console", {
    op: action,
    args: {
      id,
      title_ko: fields.get("title_ko"),
      body_ko: fields.get("body_ko"),
      title_en: fields.get("title_en"),
      body_en: fields.get("body_en"),
      pinned: fields.has("pinned"),
    },
  });
  if (error || data !== true) return false;
  if (action === "withdraw") {
    // The RPC checks the live withdrawal request, session and protected admin IDs.
    const server = createClient(authUrl, secret!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const result = await server.auth.admin.deleteUser(id);
    if (result.error) return false;
  }
  revalidatePath("/admin");
  revalidatePath("/notices");
  revalidatePath("/");
  return true;
}
