"use client";
import Image from "next/image";
import SellerEditor from "./edit/seller-editor";
import { mediaUrl } from "../product-media";
import Link from "next/link";
import { FiChevronRight } from "react-icons/fi";
import { productListHref, type Group } from "../catalog";
import { useLanguage } from "../language";
const states = {
  pending: ["승인 대기", "Pending review"],
  approved: ["승인 완료", "Approved"],
  rejected: ["신청 반려", "Declined"],
};
type Product = {
  id: string;
  title: string;
  category: Exclude<Group, "all">;
  cover_path: string | null;
};
export default function Dashboard({
  seller,
  products,
}: {
  seller: { display_name: string; status: keyof typeof states } | null;
  products: Product[];
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const approved = seller?.status === "approved";
  return (
    <main className="seller-page sales-dashboard">
      <h1>{t("판매 관리", "Sales management")}</h1>
      {approved ? (
        <SellerEditor />
      ) : (
        <section>
          <h2>{t("판매자 정보", "Seller information")}</h2>
          {seller && (
            <p>
              <strong>{seller.display_name}</strong> ·{" "}
              {states[seller.status][lang]}
            </p>
          )}
          {!seller && (
            <p>
              {t(
                "판매자 등록 승인을 받으면 상품을 등록할 수 있습니다.",
                "Apply for seller approval to start adding products.",
              )}
            </p>
          )}
          <Link className="sales-action" href="/seller/register">
            {seller
              ? t("신청 상태 확인", "View application status")
              : t("판매자 등록", "Register as a seller")}
            <FiChevronRight aria-hidden="true" />
          </Link>
        </section>
      )}
      <section>
        <div className="sales-heading">
          <h2>{t("내 판매 상품", "My products")}</h2>
          {approved && (
            <Link href="/seller/products/new" className="sales-action">
              {t("판매 상품 등록", "Add product")}
              <FiChevronRight aria-hidden="true" />
            </Link>
          )}
        </div>
        {approved ? (
          products.length ? (
            <ul className="sales-products">
              {products.map((p) => {
                const href = productListHref(p.category) + "/" + p.id;
                const fallback = {
                  drink: "latte",
                  bean: "beans",
                  dessert: "cake",
                }[p.category];
                return (
                  <li key={p.id}>
                    <Link className="thumb" href={href} aria-label={p.title}>
                      <Image
                        src={
                          p.cover_path
                            ? mediaUrl(p.cover_path)
                            : "/photos/" + fallback + ".jpg"
                        }
                        alt=""
                        fill
                        unoptimized={!!p.cover_path}
                        sizes="(max-width:680px) 48vw, (max-width:960px) 32vw, 260px"
                      />
                    </Link>
                    <div className="sales-product-title">
                      <Link href={href}>{p.title}</Link>
                      <button
                        type="button"
                        disabled
                        aria-label={
                          p.title +
                          " · " +
                          t(
                            "상품 설정 (준비 중)",
                            "Product settings (coming soon)",
                          )
                        }
                        title={t(
                          "상품 설정 (준비 중)",
                          "Product settings (coming soon)",
                        )}
                      >
                        {t("설정", "Settings")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p>{t("등록한 상품이 없습니다.", "No products registered yet.")}</p>
          )
        ) : (
          <p>
            {t(
              "판매자 승인 후 이용할 수 있습니다.",
              "Available after seller approval.",
            )}
          </p>
        )}
      </section>
    </main>
  );
}
