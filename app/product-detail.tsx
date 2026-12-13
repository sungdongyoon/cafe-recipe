"use client";
import RecipeActions from "./recipe-actions";
import { subscribe, bookmarkPrefix } from "./bookmarks";
import { FiUser } from "react-icons/fi";

import { mediaUrl } from "./product-media";
import Image from "next/image";
import ProductGallery from "./product-gallery";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { FiBookmark, FiChevronRight } from "react-icons/fi";
import { labels, productHref, productListHref, type Product } from "./catalog";
import { useLanguage } from "./language";

export default function ProductDetail({
  product,
  memberId,
}: {
  product: Product;
  memberId: string;
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const key = bookmarkPrefix(memberId) + productHref(product);
  const saved = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return Boolean(memberId && localStorage.getItem(key));
      } catch {
        return false;
      }
    },
    () => false,
  );
  const [message, setMessage] = useState<"storage" | null>(null);
  const title = product.name[lang];
  const uploaded = product.coverPath;
  const photo = uploaded
    ? mediaUrl(uploaded)
    : "/photos/detail/" + product.photo + ".jpg";
  function toggleSave() {
    try {
      if (
        !window.confirm(
          saved
            ? t("보관함에서 삭제하시겠습니까?", "Remove from your collection?")
            : t("보관함에 저장하시겠습니까?", "Save to your collection?"),
        )
      )
        return;
      if (saved) localStorage.removeItem(key);
      else localStorage.setItem(key, "1");
      window.dispatchEvent(new Event("bookmark-change"));
      window.alert(
        saved
          ? t("보관함에서 삭제했습니다.", "Removed from your collection.")
          : t("보관함에 저장했습니다.", "Saved to your collection."),
      );
      setMessage(null);
    } catch {
      setMessage("storage");
    }
  }
  const saveLabel = saved
    ? t("보관함에서 삭제", "Remove from collection")
    : t("보관함 저장", "Save to collection");
  const buyLabel = t("구매하기", "Buy now");
  return (
    <main className="detail">
      <div className="wrap">
        <nav className="detail-path" aria-label={t("현재 위치", "Breadcrumb")}>
          <Link href="/products">{t("상품 목록", "Products")}</Link>
          <FiChevronRight aria-hidden="true" />
          <Link href={productListHref(product.group)}>
            {labels[product.group][lang]}
          </Link>
        </nav>
        <section className="detail-summary">
          <div className="detail-image">
            <Image
              src={photo}
              unoptimized={!!uploaded}
              fill
              sizes="(max-width: 680px) calc(100vw - 32px), (max-width: 1112px) 52vw, 540px"
              alt={title}
              preload
            />
          </div>
          <div className="detail-info">
            <div className="detail-caption">
              <p className="detail-stats">
                {t("구매", "Purchases")} 0 · {t("조회", "Views")} 0
              </p>
              <h1>{title}</h1>
              <div className="detail-seller">
                {!product.sellerAvatar ? (
                  <FiUser size={24} aria-hidden="true" />
                ) : (
                  <Image
                    src={product.sellerAvatar}
                    unoptimized
                    width={24}
                    height={24}
                    sizes="24px"
                    alt=""
                  />
                )}
                <strong>{product.seller}</strong>
              </div>
            </div>
            {product.hashtags.length > 0 && (
              <p className="detail-tags">
                {product.hashtags.map((tag) => "#" + tag).join(" ")}
              </p>
            )}
            <strong className="detail-price">
              {lang ? "₩" : ""}
              {product.price.toLocaleString("ko-KR")}
              {lang ? "" : "원"}
            </strong>
            <div className="detail-actions">
              {memberId ? (
                <button onClick={toggleSave} aria-pressed={saved}>
                  <FiBookmark fill={saved ? "currentColor" : "none"} />
                  {saveLabel}
                </button>
              ) : (
                <Link href="/login">
                  <FiBookmark />
                  {saveLabel}
                </Link>
              )}
              {memberId ? (
                <RecipeActions
                  key={memberId + product.id}
                  id={product.id}
                  amount={product.price}
                />
              ) : (
                <Link className="detail-buy" href="/login">
                  {buyLabel}
                </Link>
              )}
            </div>
            <p role="status">
              {message === "storage"
                ? t(
                    "이 브라우저에서 보관함을 저장할 수 없습니다.",
                    "Your browser could not save this item.",
                  )
                : ""}
            </p>
            <small>
              {t(
                "구매 후 취소 및 환불은 불가능합니다.",
                "Purchases cannot be cancelled or refunded.",
              )}
            </small>
          </div>
        </section>
        <section className="detail-description">
          <h2>{t("상품 설명", "Product description")}</h2>
          <p style={{ whiteSpace: "pre-line" }}>{product.description}</p>
          {product.galleryPaths.length > 0 && (
            <ProductGallery product={product} />
          )}
        </section>
      </div>
    </main>
  );
}
