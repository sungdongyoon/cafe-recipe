import { visibleCategories } from "../../../../catalog";
import { recipeFilename } from "../../../../../lib/recipe-filename";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { authUrl, publicKey } from "../../../../../lib/auth/config";
import ProductForm from "../../new/product-form";
export const metadata = { title: "판매 상품 수정 | Café Recipe" };
export default async function EditProduct({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await io();
  const { id } = await params;
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) notFound();
  const { createServerClient } = await import("@supabase/ssr");
  const jar = await cookies();
  const db = createServerClient(authUrl, publicKey, {
    cookies: { getAll: () => jar.getAll(), setAll: () => {} },
  });
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) notFound();
  const { data, error } = await db
    .from("seller_products")
    .select(
      "id,title,category,price,description,hashtags,cover_path,gallery_paths,recipe_path,recipe_filename,extra_pdfs,revision",
    )
    .in("category", visibleCategories)
    .eq("seller_id", user.id)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw Error("Could not load product");
  if (!data) notFound();
  // Older uploads only have a storage UUID. Show their actual download name.
  if (data.recipe_path && !data.recipe_filename) {
    const { data: profile } = await db
      .from("member_settings")
      .select("nickname")
      .eq("user_id", user.id)
      .maybeSingle();
    data.recipe_filename = recipeFilename(
      data.title,
      profile?.nickname || "판매자",
    );
  }
  return <ProductForm key={data.id + ":" + data.revision} product={data} />;
}
