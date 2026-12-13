"use client";

import Image from "next/image";
import Link from "next/link";
import styles from "./account.module.css";
import {
  FiArrowRight,
  FiBookmark,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";
import { subscribe, bookmarkPrefix } from "../bookmarks";
import Loading from "../loading";
import { useState, useSyncExternalStore } from "react";
import {
  groups,
  items,
  labels,
  productHref,
  productListHref,
  type Group,
  type Product,
} from "../catalog";
import { useLanguage } from "../language";
import { mediaUrl } from "../product-media";

const pageSize = 12;
export function Bookmarks({
  memberId,
  registered,
}: {
  memberId: string;
  registered: Product[];
}) {
  const [lang] = useLanguage();
  const prefix = bookmarkPrefix(memberId);
  const snapshot = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return JSON.stringify(
          Object.keys(localStorage)
            .filter(
              (key) => key.startsWith(prefix) && localStorage.getItem(key),
            )
            .map((key) => key.slice(prefix.length)),
        );
      } catch {
        return "unavailable";
      }
    },
    () => null,
  );
  if (snapshot === null) return <Loading />;
  if (snapshot === "unavailable")
    return (
      <p role="alert">
        {lang
          ? "Allow browser storage to view saved items."
          : "보관함을 보려면 브라우저 저장소 접근을 허용해 주세요."}
      </p>
    );
  const saved = new Set<string>(JSON.parse(snapshot));
  const products = [...registered, ...items].filter((product) =>
    saved.has(productHref(product)),
  );
  return <ProductCollection products={products} bookmarks />;
}

export default function ProductCollection({
  products,
  bookmarks = false,
}: {
  products: readonly Product[];
  bookmarks?: boolean;
}) {
  const [lang] = useLanguage();
  const [category, setCategory] = useState<Group>("all");
  const [page, setPage] = useState(1);
  const title = bookmarks
    ? lang
      ? "Saved items"
      : "보관함"
    : lang
      ? "Purchases"
      : "구매목록";
  const visible = products.filter(
    (product) => category === "all" || product.group === category,
  );
  const totalPages = Math.ceil(visible.length / pageSize);
  const activePage = Math.min(page, totalPages) || 1;
  const start = (activePage - 1) * pageSize;
  function changePage(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  return (
    <>
      <h2>{title}</h2>
      <div
        className="category-links"
        role="group"
        aria-label={title + (lang ? " categories" : " 카테고리")}
      >
        {groups.map((group) => (
          <button
            type="button"
            key={group}
            aria-pressed={category === group}
            onClick={() => {
              setCategory(group);
              setPage(1);
            }}
          >
            {group === "all" ? (lang ? "All" : "전체") : labels[group][lang]}
          </button>
        ))}
      </div>
      {visible.length ? (
        <ul className="sales-products">
          {visible.slice(start, start + pageSize).map((product) => {
            const href = productHref(product);
            const cover = "id" in product && product.coverPath;
            return (
              <li key={href}>
                <Link className="card" href={href}>
                  <span className="thumb">
                    <Image
                      src={
                        cover
                          ? mediaUrl(cover)
                          : "/photos/" + product.photo + ".jpg"
                      }
                      alt=""
                      fill
                      unoptimized={!!cover}
                      sizes="(max-width:680px) 45vw, (max-width:960px) 30vw, 200px"
                    />
                  </span>
                  <strong className="block mt-2">{product.name[lang]}</strong>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : bookmarks ? (
        <div className={styles.emptyBookmarks}>
          <div className={styles.bookmarkArt} aria-hidden="true">
            <FiBookmark size={48} strokeWidth={1.6} fill="var(--brand)" />
          </div>
          <div role="status">
            <h3>
              {category === "all"
                ? lang
                  ? "Your collection is empty"
                  : "아직 보관함이 비어 있어요"
                : lang
                  ? "Nothing saved in this category"
                  : "이 카테고리에 저장한 상품이 없어요"}
            </h3>
            <p>
              {lang
                ? "Select “Save to collection” on a product page to find it here."
                : "상품 상세에서 ‘보관함 저장’을 누르면 여기에 모아 볼 수 있어요."}
            </p>
          </div>
          <Link href={productListHref(category)}>
            {category === "all"
              ? lang
                ? "Browse products"
                : "상품 둘러보기"
              : lang
                ? "Browse " + labels[category][1].toLowerCase()
                : labels[category][0] + " 둘러보기"}
            <FiArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      ) : (
        <p role="status">
          {lang ? "No purchases yet." : "구매한 상품이 없습니다."}
        </p>
      )}
      {totalPages > 1 && (
        <div
          className="pagination flex-wrap"
          role="navigation"
          aria-label={title + (lang ? " pages" : " 페이지")}
        >
          <button
            disabled={activePage === 1}
            aria-label={lang ? "Previous page" : "이전 페이지"}
            onClick={() => changePage(activePage - 1)}
          >
            <FiChevronLeft aria-hidden="true" />
          </button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(
            (n) => (
              <button
                key={n}
                aria-current={activePage === n ? "page" : undefined}
                aria-label={lang ? "Page " + n : n + "페이지"}
                onClick={() => changePage(n)}
              >
                {n}
              </button>
            ),
          )}
          <button
            disabled={activePage === totalPages}
            aria-label={lang ? "Next page" : "다음 페이지"}
            onClick={() => changePage(activePage + 1)}
          >
            <FiChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
