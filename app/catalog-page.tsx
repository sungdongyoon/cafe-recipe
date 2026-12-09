import { headers } from "next/headers";
import Home from "./home";
import type { Group, Product } from "./catalog";

export default async function CatalogPage(props: {
  noticesPage?: boolean;
  category?: Group;
  product?: Product;
}) {
  const memberId = (await headers()).get("x-cafe-member-id") ?? "";
  return <Home {...props} initialMemberId={memberId} />;
}
