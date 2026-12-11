"use client";
import { Suspense, type ReactNode } from "react";
import { useLanguage } from "../language";
function ProductListSkeleton() {
  const [lang] = useLanguage();
  return (
    <main className="catalog wrap" role="status">
      <span className="sr-only">
        {lang ? "Loading products" : "상품을 불러오는 중입니다"}
      </span>
      <div aria-hidden="true">
        <span className="skeleton-block skeleton-title" />
        <span className="skeleton-block skeleton-filters" />
        <div className="skeleton-grid">
          {[0, 1, 2, 3].map((index) => (
            <div key={index}>
              <span className="skeleton-block skeleton-photo" />
              <span className="skeleton-block skeleton-caption" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

export default function ProductList({ children }: { children: ReactNode }) {
  return <Suspense fallback={<ProductListSkeleton />}>{children}</Suspense>;
}
