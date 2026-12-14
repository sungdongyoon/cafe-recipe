export const visibleCategories = ["drink", "dessert"] as const;
export const groups = ["all", ...visibleCategories] as const;
export type Group = (typeof groups)[number] | "bean";
export type Pair = readonly [string, string];
export const labels: Record<Group, Pair> = {
  all: ["최신 레시피", "Latest recipes"],
  drink: ["음료 레시피", "Drink recipes"],
  bean: ["원두", "Coffee beans"],
  dessert: ["디저트 레시피", "Dessert recipes"],
};
export type SellerProduct = {
  id: string;
  group: Exclude<Group, "all">;
  photo: "latte" | "beans" | "cake";
  name: Pair;
  seller: string;
  sellerAvatar?: string | null;
  price: number;
  coverPath: string | null;
  hashtags: string[];
  galleryPaths: string[];
  description?: string;
};
export type Product = SellerProduct;

export function productListHref(group: Group) {
  return group === "all" ? "/products" : "/products/" + group;
}

export function productHref(product: Product) {
  return productListHref(product.group) + "/" + product.id;
}
