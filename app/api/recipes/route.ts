import { recipeFilename } from "../../../lib/recipe-filename";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { requestAuth } from "../../../lib/auth/request";
import { authUrl, hasPasswordLogin, isMember } from "../../../lib/auth/config";

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
function fail(status: number) {
  return Response.json({ error: true }, { status });
}
async function context(req: NextRequest) {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return fail(503);
  const { auth } = requestAuth(req);
  const {
    data: { user },
  } = await auth.getUser();
  if (!user || !isMember(user)) return fail(401);
  const { data } = await auth.getClaims();
  if (data?.claims.sub !== user.id || !hasPasswordLogin(data.claims.amr))
    return fail(401);
  const db = createClient(authUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { db, buyer: user.id };
}
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const id = params.get("id") ?? "";
  if (!uuid.test(id)) return fail(400);
  const ctx = await context(req);
  if (ctx instanceof Response) return ctx;
  const { db, buyer } = ctx;
  const { data, error } = await db
    .from("recipe_orders")
    .select("amount,seller_products(recipe_path,title,cover_path)")
    .eq("product_id", id)
    .eq("buyer_id", buyer)
    .not("paid_at", "is", null)
    .maybeSingle()
    .overrideTypes<
      {
        amount: number;
        seller_products: {
          recipe_path: string;
          title: string;
          cover_path: string | null;
        };
      },
      { merge: false }
    >();
  if (error) return fail(503);
  const product = data?.seller_products;
  if (!data || !product?.recipe_path) return fail(403);
  const download = params.has("download");
  let seller = "판매자";
  if (download || params.has("receipt")) {
    const catalog = await db
      .from("product_catalog")
      .select("seller_name")
      .eq("id", id)
      .maybeSingle();
    if (catalog.error) return fail(503);
    seller = catalog.data?.seller_name || seller;
    if (params.has("receipt"))
      return Response.json(
        {
          id,
          amount: data.amount,
          title: product.title,
          seller,
          cover: product.cover_path,
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
  }
  const signed = await db.storage
    .from("recipe-pdfs")
    .createSignedUrl(product.recipe_path, 120);
  if (!signed.data) return fail(503);
  const url = new URL(signed.data.signedUrl);
  if (download)
    url.searchParams.set("download", recipeFilename(product.title, seller));
  return NextResponse.redirect(url, {
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function POST(req: NextRequest) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return fail(400);
  const input = await req.json().catch(() => null);
  if (!input) return fail(400);
  const ctx = await context(req);
  if (ctx instanceof Response) return ctx;
  const { db, buyer } = ctx;
  const secret = process.env.TOSS_SECRET_KEY;
  if (process.env.VERCEL_ENV === "production" && secret?.startsWith("test_"))
    return fail(503);
  const orders = () => db.from("recipe_orders");
  if (input.action === "confirm") {
    const { orderId, paymentKey, amount } = input;
    if (
      !uuid.test(orderId) ||
      typeof paymentKey !== "string" ||
      !paymentKey ||
      /[^a-zA-Z0-9_-]/.test(paymentKey) ||
      paymentKey.length > 200 ||
      !Number.isSafeInteger(amount)
    )
      return fail(400);
    if (!secret) return fail(503);
    const { data: order } = await orders()
      .select("*")
      .eq("buyer_id", buyer)
      .eq("id", orderId)
      .single();
    if (!order || amount !== order.amount) return fail(400);
    if (order.paid_at)
      return Response.json({ paid: true, productId: order.product_id });
    // Bind one authorization to the order before contacting Toss. Retries reuse the same key.
    const lock = await orders()
      .update({ payment_key: paymentKey })
      .eq("id", orderId)
      .is("payment_key", null)
      .select("id");
    if (!lock.data?.length && order.payment_key !== paymentKey)
      return fail(409);
    return verify(orderId, paymentKey, amount, true);
  }
  async function verify(
    orderId: string,
    paymentKey: string,
    amount: number,
    confirm: boolean,
  ) {
    const headers = {
      Authorization: "Basic " + Buffer.from(secret + ":").toString("base64"),
    };
    const base = "https://api.tosspayments.com/v1/payments";
    const response = confirm
      ? await fetch(base + "/confirm", {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
            "Idempotency-Key": orderId + "-" + paymentKey.slice(-32),
          },
          body: JSON.stringify({ orderId, paymentKey, amount }),
        })
      : null;
    const result = response?.ok
      ? response
      : await fetch(base + "/orders/" + orderId, {
          headers,
          cache: "no-store",
        });
    const payment = await result.json();
    if (
      payment.status === "ABORTED" ||
      payment.status === "EXPIRED" ||
      (payment.code === "NOT_FOUND_PAYMENT" && response?.status === 400)
    ) {
      await orders()
        .update({ payment_key: null, id: crypto.randomUUID() })
        .eq("id", orderId)
        .eq("payment_key", paymentKey)
        .is("paid_at", null);
      return confirm || input.action === "order"
        ? fail(502)
        : Response.json({ paid: false });
    }
    if (!result.ok) return fail(502);
    if (
      payment.status !== "DONE" ||
      payment.currency !== "KRW" ||
      payment.orderId !== orderId ||
      payment.paymentKey !== paymentKey ||
      payment.totalAmount !== amount
    )
      return fail(502);
    const saved = await orders()
      .update({ paid_at: payment.approvedAt ?? new Date().toISOString() })
      .eq("id", orderId)
      .eq("payment_key", paymentKey)
      .select("product_id")
      .single();
    return saved.error
      ? fail(503)
      : Response.json({ paid: true, productId: saved.data.product_id });
  }
  const { id, action } = input;
  if (!uuid.test(id) || !["status", "order"].includes(action)) return fail(400);
  const { data: product } = await db
    .from("seller_products")
    .select("title,price,seller_id,recipe_path")
    .eq("id", id)
    .single();
  if (!product?.recipe_path || product.seller_id === buyer) return fail(403);
  const { data: previous, error } = await orders()
    .select("*")
    .eq("buyer_id", buyer)
    .eq("product_id", id)
    .maybeSingle();
  if (error) return fail(503);
  if (previous?.paid_at) return Response.json({ paid: true });
  if (!secret || !process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY) return fail(503);
  if (previous?.payment_key)
    return verify(previous.id, previous.payment_key, previous.amount, false);
  if (action === "status") return Response.json({ paid: false });
  const catalog = await db
    .from("product_catalog")
    .select("id")
    .eq("id", id)
    .single();
  if (!catalog.data || input.amount !== product.price) return fail(409);
  const order =
    previous ??
    (
      await orders()
        .insert({ buyer_id: buyer, product_id: id, amount: product.price })
        .select("id,amount")
        .single()
    ).data;
  if (!order || order.amount !== product.price) return fail(409);
  return Response.json({
    orderId: order.id,
    amount: order.amount,
    orderName: Array.from(product.title).slice(0, 50).join(""),
    customerKey: buyer,
  });
}
