"use client";

import { LuHeadset } from "react-icons/lu";
import { FiArrowUp } from "react-icons/fi";
import { useLanguage } from "./language";

export default function ScrollTop() {
  const [language] = useLanguage();
  const label = language ? "Back to top" : "맨 위로 이동";

  const contactLabel = language
    ? "Contact support (coming soon)"
    : "문의하기 (준비 중)";

  function scrollToTop() {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
  }

  return (
    <div className="floating-actions">
      <button
        type="button"
        disabled
        aria-label={contactLabel}
        title={contactLabel}
      >
        <LuHeadset size={20} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={scrollToTop}
      >
        <FiArrowUp size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
