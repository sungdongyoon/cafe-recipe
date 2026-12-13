import type { ReactNode } from "react";
import { headers } from "next/headers";
import { listSellerProducts } from "../lib/catalog";
import Home from "./home";
import type { Group, Product } from "./catalog";

export default async function CatalogPage(props: {
  children?: ReactNode;
  noticesPage?: boolean;
  category?: Group;
  product?: Product;
}) {
  const memberId = (await headers()).get("x-cafe-member-id") ?? "";
  const registeredProducts = props.category
    ? await listSellerProducts(props.category)
    : !props.children && !props.noticesPage && !props.product
      ? await listSellerProducts("all")
      : [];
  return (
    <Home
      registeredProducts={registeredProducts}
      {...props}
      initialMemberId={memberId}
    />
  );
}
