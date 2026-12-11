"use client";
import { useState } from "react";
import { FiChevronDown, FiSearch } from "react-icons/fi";
import { LuPin } from "react-icons/lu";
import { useLanguage } from "./language";

// Demo publication dates for the notice board.
const notices = [
  {
    date: "2026-12-10",
    pinned: true,
    title: ["카페 레시피 오픈 안내", "Welcome to Café Recipe"],
    body: [
      "원두와 음료, 디저트 레시피를 한곳에서 만나보세요. 상품 목록에서 카테고리를 선택하면 원하는 상품을 둘러볼 수 있습니다.",
      "Discover coffee beans, drinks and dessert recipes in one place. Choose a category in the catalog to explore its products.",
    ],
  },
  {
    date: "2026-12-10",
    pinned: true,
    title: ["판매자 등록 안내", "Seller registration guide"],
    body: [
      "로그인 후 판매 관리에서 판매자 등록을 선택하세요. 판매자 표시명과 정산 정보를 입력하면 등록 심사를 신청할 수 있습니다.",
      "Sign in and open Sales management and select Seller registration. Enter your seller name and payout details to submit an application for review.",
    ],
  },
  {
    date: "2026-12-09",
    title: ["상품 사진 및 영상 보기", "Viewing product photos and videos"],
    body: [
      "상품 상세 페이지에서 썸네일을 선택하면 사진을 확대하거나 영상을 재생할 수 있습니다.",
      "Select a thumbnail on a product page to enlarge a photo or play a video.",
    ],
  },
  {
    date: "2026-12-09",
    title: ["보관함 이용 안내", "Saving products to your collection"],
    body: [
      "로그인 후 상품 상세에서 보관함 저장을 선택하세요. 저장한 항목은 현재 브라우저에 보관됩니다.",
      "Sign in and select Save to collection on a product page. Saved items are stored in your current browser.",
    ],
  },
  {
    date: "2026-12-08",
    title: ["회원가입 이메일 인증 안내", "Verifying your email"],
    body: [
      "회원가입 화면에서 인증 메일을 요청한 뒤, 받은 메일의 링크를 열어 이메일 주소를 인증해 주세요.",
      "Request a verification email from the sign-up page, then follow the link to verify your address.",
    ],
  },
  {
    date: "2026-12-08",
    title: ["언어 설정 안내", "Choosing your display language"],
    body: [
      "상단 메뉴에서 언어를 선택하면 한국어 또는 영어로 페이지를 볼 수 있습니다.",
      "Use the language menu in the header to view the page in Korean or English.",
    ],
  },
];
const pageSizes = [5, 10, 20, 30];
export default function NoticeList({ full = false }: { full?: boolean }) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const [scope, setScope] = useState("title");
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [pageSize, setPageSize] = useState(5);
  const [page, setPage] = useState(1);
  const matches = notices.filter((n) =>
    (scope === "title" ? n.title[lang] : n.title[lang] + " " + n.body[lang])
      .toLowerCase()
      .includes(query),
  );
  const pages = Math.ceil(matches.length / pageSize);
  const current = Math.min(page, pages) || 1;
  const rows = full
    ? matches.slice((current - 1) * pageSize, current * pageSize)
    : notices.slice(0, 2);
  return (
    <>
      {full && (
        <>
          <p className="notice-intro">
            {t(
              "카페 레시피의 새 소식과 서비스 이용 안내를 확인하세요.",
              "Find the latest Café Recipe news and service updates.",
            )}
          </p>
          <div className="notice-toolbar">
            <form
              className="notice-search"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                setQuery(input.trim().toLowerCase());
                setPage(1);
              }}
            >
              <span className="notice-select">
                <select
                  aria-label={t("검색 범위", "Search scope")}
                  value={scope}
                  onChange={(e) => {
                    setScope(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="title">{t("제목", "Title")}</option>
                  <option value="all">
                    {t("제목 + 내용", "Title and content")}
                  </option>
                </select>
                <FiChevronDown size={16} aria-hidden="true" />
              </span>
              <div>
                <input
                  type="search"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  aria-label={t("공지사항 검색어", "Search notices")}
                  placeholder={t(
                    "검색어를 입력해 주세요",
                    "Enter a search term",
                  )}
                />
                <button aria-label={t("공지사항 검색", "Search notices")}>
                  <FiSearch size={18} aria-hidden="true" />
                </button>
              </div>
            </form>
            <span className="notice-select notice-page-size">
              <select
                aria-label={t("페이지당 공지사항 수", "Notices per page")}
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>
                    {lang ? size + " per page" : size + "개씩 보기"}
                  </option>
                ))}
              </select>
              <FiChevronDown size={16} aria-hidden="true" />
            </span>
          </div>
        </>
      )}
      <div className="notice-list">
        {rows.map((n) => (
          <details key={n.title[0]}>
            <summary className="items-center">
              {full && n.pinned && (
                <>
                  <LuPin size={16} aria-hidden="true" />
                  <span className="sr-only">
                    {t("고정 공지", "Pinned notice")}
                  </span>
                </>
              )}
              <span className="notice-title">{n.title[lang]}</span>
              {full && (
                <time dateTime={n.date}>
                  {t("작성일", "Posted")} {n.date}
                </time>
              )}
              <FiChevronDown size={16} aria-hidden="true" />
            </summary>
            <p>{n.body[lang]}</p>
          </details>
        ))}
        {full && !rows.length && (
          <p role="status" className="notice-empty">
            {t("검색 결과가 없습니다.", "No notices found.")}{" "}
            <button
              onClick={() => {
                setInput("");
                setQuery("");
                setPage(1);
              }}
            >
              {t("전체 공지 보기", "Show all notices")}
            </button>
          </p>
        )}
      </div>
      {full && pages > 1 && (
        <div
          className="pagination"
          role="navigation"
          aria-label={t("공지사항 페이지", "Notice pages")}
        >
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              aria-current={current === i + 1 ? "page" : undefined}
              aria-label={lang ? "Page " + (i + 1) : i + 1 + "페이지"}
              onClick={() => setPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
