"use client";
import Select from "./select";
import { useState, useEffect } from "react";
import { FiDownload } from "react-icons/fi";
import { useLanguage } from "./language";
export default function RecipeActions({
  id,
  amount,
}: {
  id: string;
  amount: number;
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [state, setState] = useState<
    "loading" | "ready" | "busy" | "paid" | "unavailable" | "error"
  >("loading");
  const endpoint = "/api/recipes";
  useEffect(() => {
    let active = true;
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "status" }),
    })
      .then(async (res) => {
        const result = res.ok ? await res.json() : null;
        if (active && result?.paid) setFileNames(result.fileNames ?? []);
        if (active)
          setState(
            result
              ? result.paid
                ? "paid"
                : "ready"
              : res.status === 403
                ? "unavailable"
                : "error",
          );
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, [id]);
  async function buy() {
    if (
      !window.confirm(
        t(
          amount.toLocaleString("ko-KR") + "원 결제를 진행하시겠습니까?",
          "Pay ₩" + amount.toLocaleString() + "?",
        ),
      )
    )
      return;
    setState("busy");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, amount, action: "order" }),
      });
      if (!res.ok) throw Error();
      const order = await res.json();
      if (order.paid) {
        setFileNames(order.fileNames ?? []);
        setState("paid");
        return;
      }
      const { loadTossPayments } =
        await import("@tosspayments/tosspayments-sdk");
      const toss = await loadTossPayments(
        process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY!,
      );
      const url = window.location.origin + "/checkout/result";
      await toss.payment({ customerKey: order.customerKey }).requestPayment({
        method: "CARD",
        amount: { currency: "KRW", value: order.amount },
        orderId: order.orderId,
        orderName: order.orderName,
        successUrl: url,
        failUrl: url + "?failed=1",
        card: { flowMode: "DEFAULT" },
      });
    } catch (e) {
      if (!(e instanceof Error && "code" in e && e.code === "USER_CANCEL"))
        window.alert(
          t(
            "결제를 시작하지 못했습니다. 구매목록을 확인해 주세요.",
            "Could not start payment. Check your purchases.",
          ),
        );
      setState("ready");
    }
  }
  if (state === "paid") return <RecipeLinks id={id} fileNames={fileNames} />;
  return (
    <button className="detail-buy" disabled={state !== "ready"} onClick={buy}>
      {state === "ready"
        ? t("구매하기", "Buy now")
        : state === "unavailable"
          ? t("구매 불가", "Unavailable")
          : state === "error"
            ? t("결제 연결 불가", "Connection error")
            : state === "busy"
              ? t("결제 준비 중…", "Preparing…")
              : t("구매 확인 중…", "Checking…")}
    </button>
  );
}

export function RecipeLinks({
  id,
  fileNames = [],
}: {
  id: string;
  fileNames?: string[];
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const endpoint = "/api/recipes";
  const [index, setIndex] = useState(0);
  const selected = index < fileNames.length ? index : 0;
  const url = endpoint + "?id=" + id + "&file=" + selected;
  return (
    <>
      {fileNames.length > 1 && (
        <Select
          wrapperClassName="recipe-pdf-select"
          aria-label={t("레시피 PDF 선택", "Select a recipe PDF")}
          title={fileNames[selected]}
          value={selected}
          onChange={(e) => setIndex(Number(e.target.value))}
        >
          {fileNames.map((name, i) => (
            <option key={i} value={i}>
              {name}
            </option>
          ))}
        </Select>
      )}
      <a
        className="detail-buy"
        target="_blank"
        rel="noopener noreferrer"
        href={url}
      >
        {t("레시피 보기", "View recipe")}
      </a>
      <a href={url + "&download=1"}>
        <FiDownload aria-hidden="true" />
        {t("PDF 다운로드", "Download PDF")}
      </a>
    </>
  );
}
