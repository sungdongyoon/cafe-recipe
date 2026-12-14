import { listNotices } from "../lib/notices";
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
  const home =
    !props.category && !props.children && !props.product && !props.noticesPage;
  const [registeredProducts, notices] = await Promise.all([
    home || props.category ? listSellerProducts(props.category ?? "all") : [],
    home || props.noticesPage ? listNotices(!!props.noticesPage) : [],
  ]);
  return (
    <Home
      notices={notices}
      registeredProducts={registeredProducts}
      {...props}
      initialMemberId={memberId}
    />
  );
}
