"use client";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiCheck, FiArrowRight, FiAlertCircle } from "react-icons/fi";
import { LuSparkle } from "react-icons/lu";
import { RecipeLinks } from "../../recipe-actions";
import { mediaUrl } from "../../product-media";
import { useLanguage } from "../../language";
import Loading from "../../loading";
import styles from "./result.module.css";

type Receipt = {
  id: string;
  title: string;
  seller: string;
  amount: number;
  cover: string | null;
};
type ResultState = Receipt | "checking" | "retry" | "failed";

async function getResult(): Promise<ResultState> {
  const query = new URLSearchParams(location.search);
  const orderId = query.get("orderId"),
    paymentKey = query.get("paymentKey"),
    amount = Number(query.get("amount"));
  if (query.has("failed")) return "failed";
  if (
    process.env.NODE_ENV === "development" &&
    query.has("preview") &&
    !paymentKey
  ) {
    return {
      id: "preview",
      title: "바닐라 크림 라떼",
      seller: "Studio Morrow",
      amount: 12500,
      cover: null,
    };
  }
  let id = query.get("product");
  if (orderId && paymentKey && amount) {
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm", orderId, paymentKey, amount }),
    });
    const result = await res.json();
    if (!res.ok || !result.paid || !result.productId) return "retry";
    id = result.productId;
    history.replaceState(
      history.state,
      "",
      location.pathname + "?product=" + encodeURIComponent(result.productId),
    );
  }
  if (!id) return "failed";
  const receipt = await fetch(
    "/api/recipes?receipt=1&id=" + encodeURIComponent(id),
    { cache: "no-store" },
  );
  return receipt.ok ? receipt.json() : "retry";
}

export default function Result() {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const [state, setState] = useState<ResultState>("checking");
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    getResult()
      .then(setState)
      .catch(() => setState("retry"));
  }, []);
  if (state === "checking") return <Loading />;
  const receipt = typeof state === "object" ? state : null;
  const preview = receipt?.id === "preview";
  return (
    <main className={styles.page}>
      <section className={styles.panel} aria-labelledby="result-title">
        <div className={styles.art} aria-hidden="true">
          {receipt ? (
            <>
              <LuSparkle size={20} fill="currentColor" />
              <span>
                <FiCheck size={36} strokeWidth={3} />
              </span>
              <LuSparkle size={14} fill="currentColor" />
            </>
          ) : (
            <FiAlertCircle size={52} />
          )}
        </div>
        <h1 id="result-title" role="status">
          {receipt
            ? t("레시피 구매 완료", "Your recipe is ready")
            : state === "retry"
              ? t("결제 결과를 확인하지 못했어요", "Could not verify payment")
              : t("결제가 완료되지 않았어요", "Payment not completed")}
        </h1>
        {receipt ? (
          <>
            <div className={styles.summary}>
              <div className={styles.item}>
                {(preview || receipt.cover) && (
                  <Image
                    src={
                      receipt.cover
                        ? mediaUrl(receipt.cover)
                        : "/photos/latte.jpg"
                    }
                    alt=""
                    width={72}
                    height={72}
                    unoptimized
                  />
                )}
                <div>
                  <small>{receipt.seller}</small>
                  <h2>{receipt.title}</h2>
                </div>
              </div>
              <div className={styles.total}>
                <span>{t("결제 금액", "Amount paid")}</span>
                <strong>
                  {lang ? "₩" : ""}
                  {receipt.amount.toLocaleString("ko-KR")}
                  {lang ? "" : "원"}
                </strong>
              </div>
            </div>
            <div
              className={"detail-actions " + styles.actions}
              onClick={
                preview
                  ? (event) => {
                      event.preventDefault();
                      window.alert(
                        t("미리보기용 상품입니다.", "Preview only."),
                      );
                    }
                  : undefined
              }
            >
              <RecipeLinks id={receipt.id} />
            </div>
          </>
        ) : state === "retry" ? (
          <button className={styles.retry} onClick={() => location.reload()}>
            {t("결제 결과 다시 확인", "Retry verification")}
          </button>
        ) : null}
        <Link className={styles.link} href="/mypage?tab=purchases">
          {t("구매목록 보기", "View purchases")}{" "}
          <FiArrowRight aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
