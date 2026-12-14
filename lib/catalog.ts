import "server-only";
import { io } from "next/cache";
import { cache } from "react";
import { authUrl, publicKey } from "./auth/config";
import {
  visibleCategories,
  type Group,
  type SellerProduct,
} from "../app/catalog";

type CatalogRow = {
  id: string;
  title: string;
  seller_name: string;
  seller_avatar?: string | null;
  category: SellerProduct["group"];
  price: number;
  cover_path: string | null;
  hashtags?: string[];
  gallery_paths?: string[];
  description?: string;
};
const categoryPhoto = {
  drink: "latte",
  bean: "beans",
  dessert: "cake",
} as const;
const columns = "id,title,seller_name,category,price,cover_path";
async function readCatalog(query: URLSearchParams): Promise<SellerProduct[]> {
  await io();
  const res = await fetch(authUrl + "/rest/v1/product_catalog?" + query, {
    headers: { apikey: publicKey },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Could not load the public product catalog");
  const rows: CatalogRow[] = await res.json();
  return rows.map((r) => ({
    id: r.id,
    name: [r.title, r.title],
    seller: r.seller_name,
    sellerAvatar: r.seller_avatar,
    group: r.category,
    photo: categoryPhoto[r.category],
    price: r.price,
    coverPath: r.cover_path,
    hashtags: r.hashtags ?? [],
    galleryPaths: r.gallery_paths ?? [],
    ...(r.description !== undefined ? { description: r.description } : {}),
  }));
}
export async function listSellerProducts(group: Group) {
  const result: SellerProduct[] = [];
  const limit = 500;
  const query = new URLSearchParams({
    select: columns,
    order: "created_at.desc,id.desc",
    limit: String(limit),
  });
  if (
    group !== "all" &&
    !visibleCategories.some((category) => category === group)
  )
    return [];
  query.set(
    "category",
    group === "all"
      ? "in.(" + visibleCategories.join(",") + ")"
      : "eq." + group,
  );
  while (true) {
    query.set("offset", String(result.length));
    const batch = await readCatalog(query);
    result.push(...batch);
    if (batch.length < limit) return result;
  }
}
export const getSellerProduct = cache(async (category: string, id: string) => {
  if (
    !visibleCategories.some((value) => value === category) ||
    !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
  )
    return null;
  const rows = await readCatalog(
    new URLSearchParams({
      select: columns + ",description,hashtags,gallery_paths,seller_avatar",
      category: "eq." + category,
      id: "eq." + id,
      limit: "1",
    }),
  );
  return rows[0] ?? null;
});
