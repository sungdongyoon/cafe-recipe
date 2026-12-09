"use client";
import { useLanguage } from "../language";
export default function LoadingNotices() {
  const [lang] = useLanguage();
  return (
    <main className="catalog wrap notices-page" role="status">
      <span className="sr-only">
        {lang ? "Loading notices" : "공지사항을 불러오는 중입니다"}
      </span>
      <div aria-hidden="true">
        <span className="skeleton-block skeleton-title" />
        <span className="skeleton-block skeleton-filters" />
        <span className="skeleton-block skeleton-filters" />
      </div>
    </main>
  );
}
