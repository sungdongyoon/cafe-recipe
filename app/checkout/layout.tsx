import { Suspense, type ReactNode } from "react";
import CatalogPage from "../catalog-page";
import Loading from "../loading";
export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <CatalogPage>{children}</CatalogPage>
    </Suspense>
  );
}
