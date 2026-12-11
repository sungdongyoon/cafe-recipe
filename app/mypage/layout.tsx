import { Suspense, type ReactNode } from "react";
import CatalogPage from "../catalog-page";
import LoadingSeller from "../seller/loading";

export default function SellerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingSeller />}>
      <CatalogPage>{children}</CatalogPage>
    </Suspense>
  );
}
