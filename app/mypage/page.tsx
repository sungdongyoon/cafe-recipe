import { visibleCategories } from "../catalog";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { authUrl, publicKey } from "../../lib/auth/config";
import { listSellerProducts } from "../../lib/catalog";
import ProductCollection, { Bookmarks } from "./product-collection";
import Dashboard from "../seller/dashboard";
import Account from "./account";
export const metadata = { title: "마이페이지 | Café Recipe" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await io();
  const { createServerClient } = await import("@supabase/ssr");
  const jar = await cookies();
  const db = createServerClient(authUrl, publicKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: () => {
        /* The proxy refreshes the session before this page renders. */
      },
    },
  });
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return null;
  const { tab } = await searchParams;
  const [settings, withdrawal] = await Promise.all([
    db
      .from("member_settings")
      .select("nickname,avatar,bank,account_number,account_holder")
      .eq("user_id", user.id)
      .maybeSingle(),
    db
      .from("member_withdrawal_requests")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (settings.error || withdrawal.error)
    throw new Error("Could not load account settings");
  const { data: seller, error } = await db
    .from("seller_applications")
    .select("status")
    .maybeSingle();
  if (error) throw new Error("Could not load seller status");
  const products =
    tab === "sales" && seller?.status === "approved"
      ? await db
          .from("seller_products")
          .select("id,title,category,cover_path,revision")
          .in("category", visibleCategories)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
      : { data: [], error: null };
  if (products.error) throw new Error("Could not load seller products");
  const purchases =
    tab === "purchases"
      ? await db
          .from("purchased_products")
          .select("id,title,category,cover_path,delisted")
          .order("paid_at", { ascending: false })
      : null;
  if (purchases?.error) throw Error("Could not load purchases");
  return (
    <Account
      tab={tab}
      email={user.email!}
      pendingEmail={user.new_email || ""}
      id={user.id}
      settings={settings.data ?? {}}
      requested={!!withdrawal.data}
    >
      {purchases ? (
        <ProductCollection
          products={purchases.data.map((row) => ({
            id: row.id,
            name: [row.title, row.title] as const,
            group: row.category,
            coverPath: row.cover_path,
            photo:
              row.category === "drink"
                ? "latte"
                : row.category === "bean"
                  ? "beans"
                  : "cake",
            delisted:
              row.delisted ||
              !visibleCategories.some((category) => category === row.category),
          }))}
        />
      ) : tab === "bookmarks" ? (
        <Bookmarks
          memberId={user.id}
          registered={await listSellerProducts("all")}
        />
      ) : (
        <Dashboard
          nickname={settings.data?.nickname ?? ""}
          seller={seller}
          products={products.data ?? []}
        />
      )}
    </Account>
  );
}
