"use client";

import Image from "next/image";
import Link from "next/link";
import EmptyProducts from "../empty-products";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { useBookmarks } from "../bookmarks";
import Loading from "../loading";
import { useState } from "react";
import {
  groups,
  labels,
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
  const saved = useBookmarks(memberId);
  if (saved === undefined) return <Loading />;
  if (saved === null)
    return (
      <p role="alert">
        {lang
          ? "Could not load your collection."
          : "보관함을 불러오지 못했습니다."}{" "}
        <button
          onClick={() => window.dispatchEvent(new Event("bookmark-change"))}
        >
          {lang ? "Retry" : "다시 불러오기"}
        </button>
      </p>
    );
  const products = registered.filter((product) => saved.has(product.id));
  return <ProductCollection products={products} bookmarks />;
}

export default function ProductCollection({
  products,
  bookmarks = false,
}: {
  products: readonly (Pick<
    Product,
    "id" | "name" | "group" | "coverPath" | "photo"
  > & { delisted?: boolean })[];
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
            const href = product.delisted
              ? "/checkout/result?product=" + product.id
              : productListHref(product.group) + "/" + product.id;
            const cover = product.coverPath;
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
      ) : (
        <EmptyProducts
          kind={bookmarks ? "bookmarks" : "purchases"}
          category={category}
        />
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
