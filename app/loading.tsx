"use client";
import { useLanguage } from "./language";
export default function Loading() {
  const [lang] = useLanguage();
  return (
    <div className="page-loader" role="status">
      <span className="logout-spinner" aria-hidden="true" />
      <span className="sr-only">{lang ? "Loading" : "불러오는 중입니다"}</span>
    </div>
  );
}
