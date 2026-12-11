import ProductList from "./product-list";
import Home from "../catalog-page";
export const metadata = { title: "전체 상품 | Café Recipe" };
export default function ProductsPage() {
  return (
    <ProductList>
      <Home category="all" />
    </ProductList>
  );
}
