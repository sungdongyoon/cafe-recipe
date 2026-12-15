"use client";
import { FeeSummary } from "../policies/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "../../lib/auth/browser";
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
  revision: number;
  category: Exclude<Group, "all">;
  cover_path: string | null;
};
export default function Dashboard({
  seller,
  products,
  nickname,
}: {
  nickname: string;
  seller: { status: keyof typeof states } | null;
  products: Product[];
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const router = useRouter();
  const [deleting, setDeleting] = useState<string | null>(null);
  async function removeProduct(product: Product) {
    if (
      deleting ||
      !window.confirm(
        t(
          "‘" +
            product.title +
            "’ 상품을 삭제하시겠습니까? 기존 구매자는 계속 레시피를 볼 수 있습니다.",
          "Delete “" + product.title + "”? Existing buyers will retain access.",
        ),
      )
    )
      return;
    setDeleting(product.id);
    try {
      const { error } = await browserClient()
        .from("seller_products")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", product.id)
        .eq("revision", product.revision)
        .is("deleted_at", null)
        .select("id")
        .single();
      if (error) throw error;
      window.alert(t("상품을 삭제했습니다.", "Product deleted."));
    } catch {
      window.alert(
        t(
          "상품을 삭제하지 못했습니다. 목록을 다시 확인해 주세요.",
          "Could not delete this product. Check your list.",
        ),
      );
    } finally {
      setDeleting(null);
      router.refresh();
    }
  }
  const approved = seller?.status === "approved";
  return (
    <main className="seller-page sales-dashboard">
      <h1>{t("판매 관리", "Sales management")}</h1>
      {approved ? (
        <SellerEditor nickname={nickname} />
      ) : (
        <section>
          <h2>{t("판매자 정보", "Seller information")}</h2>
          {seller && (
            <p>
              <strong>{nickname}</strong> · {states[seller.status][lang]}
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
      {approved && (
        <section>
          <h2>{t("판매 수수료 및 정산", "Fees and payouts")}</h2>
          <FeeSummary />
          <Link className="policy-more" href="/policies#fees">
            {t("정산 정책 보기", "View payout policy")}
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
                      <Link href={href} title={p.title}>
                        {p.title}
                      </Link>
                      <div className="sales-product-controls">
                        <Link
                          href={"/seller/products/" + p.id + "/edit"}
                          aria-label={
                            p.title + " · " + t("상품 설정", "Product settings")
                          }
                        >
                          {t("설정", "Settings")}
                        </Link>
                        <button
                          type="button"
                          disabled={!!deleting}
                          aria-label={
                            p.title + " · " + t("상품 삭제", "Delete product")
                          }
                          onClick={() => removeProduct(p)}
                        >
                          {deleting === p.id
                            ? t("삭제 중…", "Deleting…")
                            : t("삭제", "Delete")}
                        </button>
                      </div>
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
