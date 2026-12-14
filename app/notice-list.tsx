"use client";
import Select from "./select";
import { useState } from "react";
import { FiChevronDown, FiSearch } from "react-icons/fi";
import { LuPin } from "react-icons/lu";
import { useLanguage } from "./language";

import type { Notice } from "../lib/notices";
const pageSizes = [5, 10, 20, 30];
export default function NoticeList({
  full = false,
  notices,
}: {
  full?: boolean;
  notices: Notice[];
}) {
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
              <Select
                wrapperClassName="notice-select"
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
              </Select>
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
            <Select
              wrapperClassName="notice-select notice-page-size"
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
            </Select>
          </div>
        </>
      )}
      <div className="notice-list">
        {rows.map((n) => (
          <details key={n.id}>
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
        {!notices.length && (
          <p className="notice-empty">
            {t("등록된 공지사항이 없습니다.", "No announcements yet.")}
          </p>
        )}
        {full && notices.length > 0 && !rows.length && (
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
