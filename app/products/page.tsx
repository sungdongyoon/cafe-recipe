import Home from "../home";
export const metadata = { title: "전체 상품 | Café Recipe" };
export default function ProductsPage() {
  return <Home signedIn={false} category="all" />;
}
