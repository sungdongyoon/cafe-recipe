import { Suspense } from "react";
import CatalogPage from "../catalog-page";
import Policies from "./policies";
import Loading from "../loading";
export const metadata = { title: "약관 및 정책 | Café Recipe" };
export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <CatalogPage>
        <Policies />
      </CatalogPage>
    </Suspense>
  );
}
