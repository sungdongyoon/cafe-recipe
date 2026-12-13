"use client";
import { useEffect, useState, useRef } from "react";
import { RecipeLinks } from "../../recipe-actions";
import Link from "next/link";
import { useLanguage } from "../../language";
export default function Result() {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const [state, setState] = useState<"checking" | "failed" | "retry" | "paid">(
    "checking",
  );
  const [productId, setProductId] = useState("");
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const query = new URLSearchParams(location.search);
    const orderId = query.get("orderId"),
      paymentKey = query.get("paymentKey"),
      amount = Number(query.get("amount"));
    if (query.has("failed") || !orderId || !paymentKey || !amount) {
      queueMicrotask(() => setState("failed"));
      return;
    }
    fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm", orderId, paymentKey, amount }),
    })
      .then(async (res) => {
        const result = await res.json();
        if (!res.ok || !result.paid || !result.productId) throw Error();
        setProductId(result.productId);
        history.replaceState(null, "", location.pathname);
        setState("paid");
        window.alert(lang ? "Payment completed." : "결제가 완료되었습니다.");
      })
      .catch(() => setState("retry"));
  }, [lang]);
  return (
    <main className="seller-page text-center">
      <h1 role="status">
        {state === "checking"
          ? t("결제 확인 중…", "Checking payment…")
          : state === "paid"
            ? t("레시피 구매가 완료되었습니다.", "Recipe purchased.")
            : state === "retry"
              ? t(
                  "결제 결과를 확인하지 못했습니다.",
                  "Could not verify payment.",
                )
              : t("결제가 완료되지 않았습니다.", "Payment not completed.")}
      </h1>
      {state === "paid" && (
        <div className="detail-actions mt-6">
          <RecipeLinks id={productId} />
        </div>
      )}
      {state === "retry" && (
        <button className="seller-submit" onClick={() => location.reload()}>
          {t("결제 결과 다시 확인", "Retry verification")}
        </button>
      )}
      {state !== "checking" && (
        <Link
          className="inline-block mt-6 underline"
          href="/mypage?tab=purchases"
        >
          {t("구매목록 보기", "View purchases")}
        </Link>
      )}
    </main>
  );
}
