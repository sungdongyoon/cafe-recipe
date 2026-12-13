export const groups = ["all", "drink", "bean", "dessert"] as const;
export type Group = (typeof groups)[number];
export type Pair = readonly [string, string];
export const labels: Record<Group, Pair> = {
  all: ["최신 레시피", "Latest recipes"],
  drink: ["음료 레시피", "Drink recipes"],
  bean: ["원두", "Coffee beans"],
  dessert: ["디저트 레시피", "Dessert recipes"],
};
// Demo catalog in newest-first order.
export const items = [
  {
    photo: "latte",
    group: "drink",
    name: ["벨벳 플랫화이트", "Velvet flat white"],
    seller: "Studio Morrow",
    price: 8500,
  },
  {
    photo: "beans",
    group: "bean",
    name: ["데일리 하우스 블렌드", "Daily house blend"],
    seller: "Field Roasters",
    price: 16000,
  },
  {
    photo: "croissant",
    group: "dessert",
    name: ["프렌치 버터 크루아상", "French butter croissant"],
    seller: "Maison Levain",
    price: 12000,
  },
  {
    photo: "iced",
    group: "drink",
    name: ["콜드브루 밀크 라테", "Cold brew milk latte"],
    seller: "Studio Morrow",
    price: 7500,
  },
  {
    photo: "cake",
    group: "dessert",
    name: ["시그니처 레이어 케이크", "Signature layer cake"],
    seller: "Atelier Sucre",
    price: 13500,
  },
  {
    photo: "roast",
    group: "bean",
    name: ["모닝 에스프레소 블렌드", "Morning espresso blend"],
    seller: "Field Roasters",
    price: 18000,
  },
  {
    photo: "latte",
    group: "drink",
    name: ["바닐라빈 라테", "Vanilla bean latte"],
    seller: "Studio Morrow",
    price: 9000,
  },
  {
    photo: "beans",
    group: "bean",
    name: ["에티오피아 시다마", "Ethiopia Sidama"],
    seller: "Field Roasters",
    price: 21000,
  },
  {
    photo: "cake",
    group: "dessert",
    name: ["초콜릿 가나슈 케이크", "Chocolate ganache cake"],
    seller: "Maison Levain",
    price: 14000,
  },
  {
    photo: "iced",
    group: "drink",
    name: ["흑당 아이스 라테", "Iced brown sugar latte"],
    seller: "Studio Morrow",
    price: 8000,
  },
  {
    photo: "roast",
    group: "bean",
    name: ["콜롬비아 수프리모", "Colombia Supremo"],
    seller: "Field Roasters",
    price: 17000,
  },
  {
    photo: "croissant",
    group: "dessert",
    name: ["아몬드 크루아상", "Almond croissant"],
    seller: "Maison Levain",
    price: 11000,
  },
  {
    photo: "latte",
    group: "drink",
    name: ["허니 오트 라테", "Honey oat latte"],
    seller: "Studio Morrow",
    price: 9500,
  },
  {
    photo: "beans",
    group: "bean",
    name: ["과테말라 안티구아", "Guatemala Antigua"],
    seller: "Field Roasters",
    price: 18500,
  },
  {
    photo: "cake",
    group: "dessert",
    name: ["얼그레이 시폰 케이크", "Earl Grey chiffon cake"],
    seller: "Maison Levain",
    price: 12500,
  },
  {
    photo: "iced",
    group: "drink",
    name: ["아이스 모카", "Iced mocha"],
    seller: "Studio Morrow",
    price: 8500,
  },
  {
    photo: "roast",
    group: "bean",
    name: ["디카페인 하우스 블렌드", "Decaf house blend"],
    seller: "Field Roasters",
    price: 20000,
  },
  {
    photo: "croissant",
    group: "dessert",
    name: ["헤이즐넛 크림 크루아상", "Hazelnut cream croissant"],
    seller: "Maison Levain",
    price: 11500,
  },
  {
    photo: "latte",
    group: "drink",
    name: ["시나몬 카푸치노", "Cinnamon cappuccino"],
    seller: "Studio Morrow",
    price: 9000,
  },
  {
    photo: "cake",
    group: "dessert",
    name: ["바닐라 크림 케이크", "Vanilla cream cake"],
    seller: "Maison Levain",
    price: 13000,
  },
  {
    photo: "iced",
    group: "drink",
    name: ["코코넛 콜드브루", "Coconut cold brew"],
    seller: "Studio Morrow",
    price: 8500,
  },
  {
    photo: "beans",
    group: "bean",
    name: ["케냐 키암부", "Kenya Kiambu"],
    seller: "Field Roasters",
    price: 22000,
  },
  {
    photo: "cake",
    group: "dessert",
    name: ["딸기 쇼트케이크", "Strawberry shortcake"],
    seller: "Maison Levain",
    price: 14500,
  },
  {
    photo: "roast",
    group: "bean",
    name: ["브라질 세하도", "Brazil Cerrado"],
    seller: "Field Roasters",
    price: 17000,
  },
  {
    photo: "latte",
    group: "drink",
    name: ["메이플 크림 라테", "Maple cream latte"],
    seller: "Studio Morrow",
    price: 9500,
  },
  {
    photo: "croissant",
    group: "dessert",
    name: ["피스타치오 크루아상", "Pistachio croissant"],
    seller: "Maison Levain",
    price: 12500,
  },
  {
    photo: "beans",
    group: "bean",
    name: ["코스타리카 따라주", "Costa Rica Tarrazú"],
    seller: "Field Roasters",
    price: 20000,
  },
  {
    photo: "iced",
    group: "drink",
    name: ["아이스 아인슈페너", "Iced Einspänner"],
    seller: "Studio Morrow",
    price: 9000,
  },
  {
    photo: "cake",
    group: "dessert",
    name: ["말차 크레이프 케이크", "Matcha crêpe cake"],
    seller: "Maison Levain",
    price: 13500,
  },
  {
    photo: "roast",
    group: "bean",
    name: ["과테말라 우에우에테낭고", "Guatemala Huehuetenango"],
    seller: "Field Roasters",
    price: 19500,
  },
] as const;
export type DemoProduct = (typeof items)[number];
export type SellerProduct = {
  id: string;
  group: Exclude<Group, "all">;
  photo: DemoProduct["photo"];
  name: Pair;
  seller: string;
  sellerAvatar?: string | null;
  price: number;
  coverPath: string | null;
  hashtags: string[];
  galleryPaths: string[];
  description?: string;
};
export type Product = DemoProduct | SellerProduct;

export function productListHref(group: Group) {
  return group === "all" ? "/products" : "/products/" + group;
}

export function productSlug(product: Product) {
  if ("id" in product) return product.id;
  return product.name[1]
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
export function productHref(product: Product) {
  return productListHref(product.group) + "/" + productSlug(product);
}
