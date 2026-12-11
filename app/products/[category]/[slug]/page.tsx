import { getSellerProduct } from "../../../../lib/catalog";
import { notFound } from "next/navigation";
import Home from "../../../catalog-page";
import { items, productSlug } from "../../../catalog";

export function generateStaticParams() {
  return items.map((product) => ({
    category: product.group,
    slug: productSlug(product),
  }));
}
async function resolveProduct(
  params: PageProps<"/products/[category]/[slug]">["params"],
) {
  const { category, slug } = await params;
  return (
    items.find(
      (product) => product.group === category && productSlug(product) === slug,
    ) ??
    (await getSellerProduct(category, slug)) ??
    notFound()
  );
}
export async function generateMetadata({
  params,
}: PageProps<"/products/[category]/[slug]">) {
  const product = await resolveProduct(params);
  return { title: product.name[0] + " | Café Recipe" };
}
export default async function Page({
  params,
}: PageProps<"/products/[category]/[slug]">) {
  return <Home product={await resolveProduct(params)} />;
}
