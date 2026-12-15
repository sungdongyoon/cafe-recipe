import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { authUrl } from "../../../lib/auth/config";
import { normalizedPhone } from "../../../lib/auth/validation";

export async function POST(request: Request) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const fail = (status: number) => new Response(null, { status });
  if (!key) return fail(503);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return fail(415);
  const body = await request.json().catch(() => null);
  if (
    typeof body?.name !== "string" ||
    !body.name.trim() ||
    body.name.length > 100 ||
    typeof body.phone !== "string" ||
    !/^\d{8,11}$/.test(body.phone)
  )
    return fail(400);
  const mobile = normalizedPhone(body.phone);
  if (!/^\+[1-9]\d{7,14}$/.test(mobile)) return fail(400);
  const ip =
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    "local";
  const digest = (value: string) =>
    createHmac("sha256", key)
      .update("lookup:" + value)
      .digest("hex");
  const db = createClient(authUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.rpc("lookup_email_hints", {
    member_name: body.name.trim(),
    mobile,
    ip_key: digest(ip),
    phone_key: digest(mobile),
  });
  if (error) return fail(503);
  if (data === null) return fail(429);
  return Response.json(
    { hints: data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
