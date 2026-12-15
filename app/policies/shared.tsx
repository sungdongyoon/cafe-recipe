"use client";
import Link from "next/link";
import { useState } from "react";
import { FiExternalLink } from "react-icons/fi";
import { useLanguage } from "../language";
export const titles = {
  terms: ["서비스 이용약관", "Terms of service"],
  collection: ["개인정보 수집 및 이용", "Collection and use of personal data"],
  privacy: ["개인정보처리방침", "Privacy policy"],
  seller: ["판매자 이용약관", "Seller terms"],
  fees: ["판매 수수료 및 정산 정책", "Fees and payouts"],
  rights: ["저작권 및 콘텐츠 판매 정책", "Content rights and licensing"],
};
const groups = {
  signup: ["terms", "collection"],
  seller: ["seller", "fees", "rights"],
  product: ["rights"],
} as const;
type Item = keyof typeof titles;
export function PolicyLinks() {
  const [lang] = useLanguage();
  return (
    <div className="policy-links">
      {(["terms", "privacy", "seller", "fees", "rights"] as const).map((id) => (
        <Link key={id} href={"/policies#" + id}>
          {titles[id][lang]}
        </Link>
      ))}
    </div>
  );
}
export function FeeSummary() {
  const [lang] = useLanguage();
  return (
    <dl className="fee-summary">
      <div>
        <dt>{lang ? "Sales fee" : "판매 수수료"}</dt>
        <dd>10%</dd>
      </div>
      <div>
        <dt>{lang ? "Payout date" : "정산일"}</dt>
        <dd>{lang ? "15th of the next month" : "익월 15일"}</dd>
      </div>
      <div>
        <dt>{lang ? "Minimum payout" : "최소 정산액"}</dt>
        <dd>{lang ? "KRW 10,000" : "10,000원"}</dd>
      </div>
    </dl>
  );
}
export function Agreements({
  group,
  onChange,
  disabled,
}: {
  group: keyof typeof groups;
  onChange?: (all: boolean) => void;
  disabled?: boolean;
}) {
  const [lang] = useLanguage();
  const [checks, setChecks] = useState<Item[]>([]);
  const items: readonly Item[] = groups[group];
  const all = checks.length === items.length;
  function update(next: Item[]) {
    setChecks(next);
    onChange?.(next.length === items.length);
  }
  return (
    <div
      className="policy-checks"
      role="group"
      aria-label={lang ? "Required agreements" : "필수 약관 동의"}
    >
      {group === "signup" && (
        <label className="check-all">
          <input
            type="checkbox"
            disabled={disabled}
            checked={all}
            onChange={(e) => update(e.target.checked ? [...items] : [])}
          />
          {lang ? "Agree to all" : "전체 동의"}
        </label>
      )}
      {items.map((id) => (
        <div key={id} className="policy-row">
          <label>
            <input
              required
              type="checkbox"
              name={id}
              checked={checks.includes(id)}
              disabled={disabled}
              onChange={(e) =>
                update(
                  e.target.checked
                    ? [...checks, id]
                    : checks.filter((v) => v !== id),
                )
              }
            />
            <span>
              {lang ? "[Required] " : "[필수] "}
              {group === "product"
                ? lang
                  ? "I hold the rights to sell these files and permit buyers to use the recipe in their cafés."
                  : "등록한 자료의 판매 권한을 보유하며 구매자의 매장 내 메뉴 제조·판매를 허용합니다."
                : titles[id][lang] + (lang ? "" : " 동의")}
            </span>
          </label>
          <a
            href={"/policies#" + id}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={
              titles[id][lang] +
              (lang ? " (opens in new tab)" : " 새 탭에서 보기")
            }
          >
            {lang ? "View" : "보기"}
            <FiExternalLink aria-hidden="true" />
          </a>
        </div>
      ))}
    </div>
  );
}
