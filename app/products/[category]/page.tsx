import ProductList from "../product-list";
import { notFound } from "next/navigation";
import { groups, labels } from "../../catalog";
import Home from "../../catalog-page";
export function generateStaticParams() {
  return groups.filter((g) => g !== "all").map((category) => ({ category }));
}
async function getCategory(params: Promise<{ category: string }>) {
  const { category } = await params;
  return groups.find((g) => g !== "all" && g === category) ?? notFound();
}
export async function generateMetadata({
  params,
}: PageProps<"/products/[category]">) {
  const group = await getCategory(params);
  return { title: labels[group][0] + " | Café Recipe" };
}
export default async function CategoryPage({
  params,
}: PageProps<"/products/[category]">) {
  return (
    <ProductList>
      <Home category={await getCategory(params)} />
    </ProductList>
  );
}
