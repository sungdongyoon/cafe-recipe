import { io } from "next/cache";
import { Suspense } from "react";
import Link from "next/link";
import {
  FiArrowUpRight,
  FiGrid,
  FiUsers,
  FiUserCheck,
  FiClipboard,
  FiUserMinus,
  FiShoppingBag,
  FiCreditCard,
  FiDollarSign,
  FiBell,
  FiSettings,
  FiClock,
  FiChevronRight,
  FiInbox,
} from "react-icons/fi";
import { adminAccess } from "./access";
import Mfa from "./mfa";
import Controls, { type NoticeData } from "./controls";
import styles from "./admin.module.css";
import Loading from "../loading";
import { PolicyLinks, FeeSummary } from "../policies/shared";

export const metadata = {
  title: "관리자 | Café Recipe",
  robots: { index: false, follow: false },
};
const menu = [
  ["overview", "대시보드", FiGrid],
  ["members", "회원 목록", FiUsers],
  ["withdrawals", "탈퇴 요청", FiUserMinus],
  ["sellers", "판매자 목록", FiUserCheck],
  ["pending", "판매자 신청", FiClipboard],
  ["products", "상품 목록", FiShoppingBag],
  ["orders", "결제 내역", FiCreditCard],
  ["payouts", "정산 예정", FiDollarSign],
  ["notices", "공지사항", FiBell],
  ["settings", "서비스 정책", FiSettings],
  ["activity", "관리자 활동", FiClock],
] as const;
type Tab = (typeof menu)[number][0];
const statuses: Record<string, string> = {
  approved: "승인 완료",
  pending: "승인 대기",
  rejected: "반려",
  verified: "이메일 인증",
  unconfirmed: "미인증",
  super_admin: "최고 관리자",
  individual: "개인",
  sole_proprietor: "개인사업자",
  company: "법인사업자",
  approve: "판매자 승인",
  reject: "판매자 반려",
  withdraw: "탈퇴 처리 승인",
  publish: "공지 등록",
  edit: "공지 수정",
  remove: "공지 삭제",
};
type Row = NoticeData & {
  email: string;
  nickname: string;
  date: string;
  status: string;
  reason: string;
  role: string;
  company_name: string;
  business_number: string;
  representative: string;
  seller_type: string;
  category: string;
  title: string;
  amount: number;
  deleted_at: string;
  sales: number;
  month: string;
  action: string;
  target: string;
};
const href = (tab: Tab, page = 1) => "/admin?tab=" + tab + "&page=" + page;
const money = (v: number) => v.toLocaleString("ko-KR") + "원";
function Entry({ tab, row: r }: { tab: Tab; row: Row }) {
  const member = r.nickname || r.email || "탈퇴한 회원";
  const date = r.date
    ? new Date(r.date)
        .toLocaleString("sv-SE", { timeZone: "Asia/Seoul" })
        .slice(0, 16)
    : "";
  return (
    <article className={styles.entry}>
      <div className={styles.summary}>
        {tab === "members" && (
          <>
            <strong>{member}</strong>
            <span>{statuses[r.status] || r.status}</span>
          </>
        )}
        {tab === "withdrawals" && (
          <>
            <strong>{member}</strong>
            <span>{r.role ? "관리자 계정 보호" : "처리 대기"}</span>
          </>
        )}
        {(tab === "pending" || tab === "sellers") && (
          <>
            <strong>{member}</strong>
            <span>{statuses[r.status]}</span>
          </>
        )}
        {tab === "products" && (
          <>
            <strong>
              {r.deleted_at ? (
                r.title
              ) : (
                <Link href={"/products/" + r.category + "/" + r.id}>
                  {r.title}{" "}
                  <FiArrowUpRight className="inline" aria-hidden="true" />
                </Link>
              )}
            </strong>
            <span>{r.deleted_at ? "판매 종료" : money(r.amount)}</span>
          </>
        )}
        {tab === "orders" && (
          <>
            <strong>{r.title}</strong>
            <span>{money(r.amount)}</span>
          </>
        )}
        {tab === "payouts" && (
          <>
            <strong>
              {r.month} · {r.nickname || r.email || "판매자 미확인"}
            </strong>
            <span>
              {r.id ? money(r.amount - Math.round(r.amount / 10)) : "별도 확인"}
            </span>
          </>
        )}
        {tab === "notices" && (
          <>
            <strong>{r.title_ko}</strong>
            <span>{!r.date ? "비공개" : r.pinned ? "고정" : "일반"}</span>
          </>
        )}
        {tab === "activity" && (
          <>
            <strong>{statuses[r.action] || r.action}</strong>
            <span>{date}</span>
          </>
        )}
      </div>
      {tab === "withdrawals" && <p>{r.reason}</p>}
      {(tab === "pending" || tab === "sellers") && (
        <p>
          {[
            statuses[r.seller_type],
            r.company_name,
            r.representative,
            r.business_number,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      {tab === "notices" && (
        <details>
          <summary>내용 보기</summary>
          <p>{r.body_ko}</p>
        </details>
      )}
      {tab === "payouts" && (
        <p>
          결제 {r.sales}건 · 매출 {money(r.amount)} · 예상 수수료{" "}
          {money(Math.round(r.amount / 10))}
        </p>
      )}
      <small>
        {[
          tab === "products"
            ? r.nickname
            : tab === "orders"
              ? r.email || "탈퇴한 회원"
              : r.email !== member || tab === "activity"
                ? r.email
                : null,
          tab === "orders" ? r.id : null,
          tab === "activity" ? r.target : date,
        ]
          .filter(Boolean)
          .join(" · ")}
      </small>
      {r.status === "pending" && (
        <Controls kind="seller" id={r.id} label={member} />
      )}
      {tab === "withdrawals" && !r.role && (
        <Controls kind="withdraw" id={r.id} label={member} />
      )}
      {tab === "notices" && (
        <Controls kind="notice" id={r.id} notice={r} label={r.title_ko} />
      )}
    </article>
  );
}
type Props = { searchParams: Promise<{ tab?: string; page?: string }> };
async function Console({ searchParams }: Props) {
  await io();
  const { db, verified, factor } = await adminAccess();
  if (!verified) return <Mfa factor={factor} />;
  const params = await searchParams;
  const [tab, title] = menu.find((item) => item[0] === params.tab) ?? menu[0];
  const page = Math.min(
    100000,
    Math.max(1, parseInt(params.page || "1", 10) || 1),
  );
  const { data, error } = await db.rpc("admin_console", {
    op: tab === "settings" ? "overview" : tab,
    args: { page },
  });
  const rows: Row[] = Array.isArray(data) ? data : [];
  return (
    <div className={styles.shell}>
      <aside className={styles.side}>
        <Link href="/admin" className={styles.brand}>
          cafe recipe <span>Admin</span>
        </Link>
        <div className={styles.menu} role="navigation" aria-label="관리자 메뉴">
          {menu.map(([id, label, Icon]) => (
            <Link
              prefetch={false}
              key={id}
              href={href(id)}
              aria-current={tab === id ? "page" : undefined}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </div>
      </aside>
      <main className={styles.main}>
        <div className={styles.top}>
          <h1>{title}</h1>
          <Link href="/">
            서비스로 이동 <FiArrowUpRight aria-hidden="true" />
          </Link>
        </div>
        {error ? (
          <p role="alert">
            관리자 데이터를 불러올 수 없습니다. 다시 로그인하고 2단계 인증을
            확인해 주세요.
          </p>
        ) : tab === "overview" ? (
          <>
            <h2>처리할 요청</h2>
            <div className={styles.queue}>
              {(["pending", "withdrawals"] as const).map((key) => (
                <Link key={key} href={href(key)}>
                  <span>
                    {key === "pending" ? "판매자 승인 대기" : "회원 탈퇴 요청"}
                  </span>
                  <strong>
                    {data[key]}건 <FiChevronRight aria-hidden="true" />
                  </strong>
                </Link>
              ))}
            </div>
            <h2>서비스 현황</h2>
            <div className={styles.metrics}>
              {(
                [
                  ["members", "인증 계정"],
                  ["products", "등록 상품"],
                  ["orders", "누적 결제"],
                  ["sales", "누적 결제액"],
                ] as const
              ).map(([key, label]) => (
                <Link key={key} href={href(key === "sales" ? "orders" : key)}>
                  <span>{label}</span>
                  <strong>
                    {key === "sales"
                      ? money(data[key])
                      : data[key].toLocaleString("ko-KR")}
                  </strong>
                </Link>
              ))}
            </div>
          </>
        ) : tab === "settings" ? (
          <div className={styles.card}>
            <h2>판매 수수료 및 정산</h2>
            <FeeSummary />
            <PolicyLinks />
          </div>
        ) : (
          <>
            {tab === "notices" && <Controls kind="notice" />}
            {tab === "payouts" && (
              <p>
                결제 월별 매출에서 수수료 10%를 뺀 예상액입니다. 세금과 이월액은
                미반영이며 실제 송금은 진행되지 않습니다.
              </p>
            )}
            <div className={styles.list}>
              {rows.slice(0, 20).map((r) => (
                <Entry key={r.id + "-" + r.month} tab={tab} row={r} />
              ))}
              {!rows.length && (
                <div className={styles.empty}>
                  <FiInbox size={32} aria-hidden="true" />
                  표시할 내역이 없습니다.
                </div>
              )}
            </div>
            {(page > 1 || rows.length > 20) && (
              <div className={styles.pages}>
                {page > 1 && <Link href={href(tab, page - 1)}>이전</Link>}
                {page}
                {rows.length > 20 && (
                  <Link href={href(tab, page + 1)}>다음</Link>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
export default function Page(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Console {...props} />
    </Suspense>
  );
}
