"use client";
import { PolicyLinks } from "./policies/shared";

import { mediaUrl } from "./product-media";
import Image from "next/image";
import {
  FiChevronDown,
  FiChevronRight,
  FiChevronLeft,
  FiArrowRight,
  FiMenu,
  FiX,
  FiUser,
} from "react-icons/fi";
import Link from "next/link";
import { browserClient, browserAuth } from "../lib/auth/browser";
import { hasPasswordLogin, isMember } from "../lib/auth/config";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  groups,
  labels,
  productListHref,
  productHref,
  type Group,
  type Product,
} from "./catalog";
import { useLanguage } from "./language";
import EmptyProducts from "./empty-products";
import ProductDetail from "./product-detail";
import type { Notice } from "../lib/notices";
import NoticeList from "./notice-list";
const countries = [
  { language: 0, code: "kr", label: "KO" },
  { language: 1, code: "us", label: "EN" },
] as const;

function LanguageLabel({ country }: { country: (typeof countries)[number] }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className={`country-flag flag-${country.code}`}
      />
      {country.label}
    </span>
  );
}
function Wordmark() {
  return (
    <span className="wordmark">
      cafe <span>recipe</span>
    </span>
  );
}
export default function Home({
  category,
  product,
  noticesPage = false,
  notices = [],
  children,
  registeredProducts = [],
  initialMemberId,
}: {
  initialMemberId: string;
  children?: ReactNode;
  registeredProducts?: Product[];
  noticesPage?: boolean;
  notices?: Notice[];
  category?: Group;
  product?: Product;
}) {
  const [memberId, setMemberId] = useState(initialMemberId);
  const [adminId, setAdminId] = useState("");
  useEffect(() => {
    if (!memberId) return;
    let active = true;
    void browserClient()
      .from("admin_users")
      .select("role")
      .eq("user_id", memberId)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setAdminId(data?.role === "super_admin" ? memberId : "");
      });
    return () => {
      active = false;
    };
  }, [memberId]);
  const logoutDialog = useRef<HTMLDialogElement>(null);
  const [logoutError, setLogoutError] = useState(false);

  useEffect(() => {
    let generation = 0;
    const auth = browserAuth();
    const { data } = auth.onAuthStateChange((_event, session) => {
      const current = ++generation;
      if (!session || !isMember(session.user)) {
        setMemberId("");
        return;
      }
      void auth
        .getClaims(session.access_token)
        .then(({ data }) => {
          if (current === generation)
            setMemberId(
              hasPasswordLogin(data?.claims.amr) ? session.user.id : "",
            );
        })
        .catch(() => {
          if (current === generation) setMemberId("");
        });
    });
    return () => {
      generation++;
      data.subscription.unsubscribe();
    };
  }, []);
  async function logout() {
    const progress = logoutDialog.current;
    if (!progress || progress.open) return;
    if (
      !window.confirm(t("로그아웃 하시겠습니까?", "Would you like to log out?"))
    )
      return;
    setLogoutError(false);
    progress.showModal();
    const [result] = await Promise.allSettled([
      browserAuth().signOut({ scope: "local" }),
      new Promise<void>((resolve) => window.setTimeout(resolve, 1000)),
    ]);
    if (result.status === "rejected" || result.value.error) {
      progress.close();
      setLogoutError(true);
      return;
    }
    progress.close();
    window.alert(t("로그아웃 되었습니다.", "You are logged out."));
    window.location.replace("/");
  }
  const [lang, setLang] = useLanguage();
  const [page, setPage] = useState(1);
  const catalogHeading = useRef<HTMLHeadingElement>(null);
  const catalog = registeredProducts;
  const products =
    category && category !== "all"
      ? catalog.filter((item) => item.group === category)
      : catalog;
  const pageSize = 20;
  const totalPages = Math.ceil(products.length / pageSize);
  const activePage = Math.min(page, totalPages) || 1;
  function changePage(next: number) {
    setPage(next);
    catalogHeading.current?.focus({ preventScroll: true });
    catalogHeading.current?.scrollIntoView({ block: "start" });
  }
  const [scrolled, setScrolled] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [menu, setMenu] = useState("");
  const header = useRef<HTMLElement>(null);
  const t = (ko: string, en: string) => (lang ? en : ko);
  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 16);
    scroll();
    const close = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) {
        setMenu("");
        setMobile(false);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const trigger = header.current?.querySelector<HTMLButtonElement>(
          '.navdrop button[aria-expanded="true"], .mobile-button[aria-expanded="true"]',
        );
        trigger?.focus();
        setMenu("");
        setMobile(false);
      }
    };
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang ? "en" : "ko";
  }, [lang]);
  function dropdownEvents(name: string) {
    return {
      onPointerEnter: (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "mouse") setMenu(name);
      },
      onPointerLeave: (e: React.PointerEvent<HTMLDivElement>) => {
        if (
          e.pointerType === "mouse" &&
          !e.currentTarget.querySelector(".dropdown :focus")
        )
          setMenu((current) => (current === name ? "" : current));
      },
      onBlur: (e: React.FocusEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget))
          setMenu((current) => (current === name ? "" : current));
      },
    };
  }
  function cards(products: readonly Product[]) {
    if (!products.length)
      return (
        <p className="py-8 text-center text-sm text-[var(--muted)]">
          {t("등록된 상품이 없습니다.", "No products available.")}
        </p>
      );
    return (
      <div className="cards">
        {products.map((p) => (
          <Link className="card" key={productHref(p)} href={productHref(p)}>
            <span className="thumb">
              <Image
                unoptimized={!!p.coverPath}
                src={
                  p.coverPath
                    ? mediaUrl(p.coverPath)
                    : "/photos/" + p.photo + ".jpg"
                }
                alt=""
                fill
                sizes="(max-width: 680px) 45vw, (max-width: 1200px) 30vw, 350px"
              />
            </span>
            <small>{p.seller}</small>
            <strong>{p.name[lang]}</strong>
            <b>
              {lang ? "₩" : ""}
              {p.price.toLocaleString("ko-KR")}
              {lang ? "" : "원"}
            </b>
          </Link>
        ))}
      </div>
    );
  }
  return (
    <>
      <header
        ref={header}
        className={
          children || noticesPage || product || category || scrolled || mobile
            ? "solid"
            : ""
        }
      >
        <div className="bar">
          <Link href="/" aria-label={t("홈", "Home")}>
            <Wordmark />
          </Link>
          <button
            className="mobile-button"
            aria-expanded={mobile}
            aria-controls="navigation"
            onClick={() => {
              setMobile(!mobile);
              setMenu("");
            }}
          >
            {mobile ? (
              <FiX size={22} aria-hidden="true" />
            ) : (
              <FiMenu size={22} aria-hidden="true" />
            )}
            <span className="sr-only">{t("메뉴", "Menu")}</span>
          </button>
          <nav
            id="navigation"
            aria-label={t("주 메뉴", "Main menu")}
            className={mobile ? "open" : ""}
          >
            <div className="navdrop" {...dropdownEvents("recipe")}>
              <Link
                href="/products"
                aria-current={category ? "page" : undefined}
                className="inline-flex"
                onFocus={() => setMenu("recipe")}
                onClick={() => {
                  setMenu("");
                  setMobile(false);
                  setPage(1);
                }}
              >
                {t("상품목록", "Products")}
              </Link>
              {(menu === "recipe" || mobile) && (
                <div className="dropdown">
                  {groups
                    .filter((g) => g !== "all")
                    .map((g) => (
                      <Link
                        key={g}
                        href={productListHref(g)}
                        onClick={() => {
                          setMobile(false);
                          setMenu("");
                        }}
                      >
                        {labels[g][lang]}
                      </Link>
                    ))}
                </div>
              )}
            </div>
            <Link
              href="/notices"
              aria-current={noticesPage ? "page" : undefined}
              onClick={() => {
                setMobile(false);
                setMenu("");
              }}
            >
              {t("공지사항", "Notices")}
            </Link>
            {memberId ? (
              <div className="navdrop">
                <button
                  aria-label={t("계정", "Account")}
                  aria-expanded={menu === "account"}
                  onClick={() => setMenu(menu === "account" ? "" : "account")}
                >
                  <FiUser size={22} aria-hidden="true" />
                </button>
                {logoutError && (
                  <p role="alert">
                    {t(
                      "로그아웃을 다시 시도해 주세요.",
                      "Please try logging out again.",
                    )}
                  </p>
                )}
                {menu === "account" && (
                  <div className="dropdown">
                    <Link
                      href="/mypage"
                      onClick={() => {
                        setMenu("");
                        setMobile(false);
                      }}
                    >
                      {t("마이페이지", "My page")}
                    </Link>
                    {adminId === memberId && (
                      <Link
                        href="/admin"
                        prefetch={false}
                        onClick={() => {
                          setMenu("");
                          setMobile(false);
                        }}
                      >
                        {t("관리자 페이지", "Admin")}
                      </Link>
                    )}
                    <button onClick={() => void logout()}>
                      {t("로그아웃", "Log out")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => {
                  setMobile(false);
                  setMenu("");
                }}
              >
                {t("로그인", "Log in")}
              </Link>
            )}
            <div
              className="navdrop language-menu"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget))
                  setMenu((current) => (current === "country" ? "" : current));
              }}
            >
              <button
                aria-label={
                  t("언어 선택", "Select language") +
                  ", " +
                  countries[lang].label
                }
                className="inline-flex items-center gap-1"
                aria-expanded={menu === "country"}
                onClick={() =>
                  setMenu((current) => (current === "country" ? "" : "country"))
                }
              >
                <LanguageLabel country={countries[lang]} />
                <FiChevronDown size={13} aria-hidden="true" />
              </button>
              {menu === "country" && (
                <div className="dropdown">
                  {countries.map((country) => (
                    <button
                      key={country.code}
                      aria-current={lang === country.language || undefined}
                      onClick={(e) => {
                        e.currentTarget
                          .closest(".navdrop")
                          ?.querySelector("button")
                          ?.focus();
                        setLang(country.language);
                        setMenu("");
                      }}
                    >
                      <LanguageLabel country={country} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>
      </header>
      {children ??
        (noticesPage ? (
          <main className="catalog wrap notices-page">
            <h1>{t("공지사항", "Notices")}</h1>
            <NoticeList notices={notices} full />
          </main>
        ) : product ? (
          <ProductDetail
            key={productHref(product)}
            product={product}
            memberId={memberId}
          />
        ) : category ? (
          <main className="catalog wrap">
            <h1 ref={catalogHeading} tabIndex={-1}>
              {t("상품 목록", "Shop recipes")}
            </h1>
            <div
              className="category-links"
              role="group"
              aria-label={t("상품 카테고리", "Product categories")}
            >
              {groups.map((g) => (
                <Link
                  key={g}
                  href={productListHref(g)}
                  scroll={false}
                  aria-current={g === category ? "page" : undefined}
                >
                  {g === "all" ? t("전체", "All") : labels[g][lang]}
                </Link>
              ))}
            </div>
            {products.length ? (
              <>
                <p className="result-count">
                  {t("상품", "Products")} {products.length}
                </p>
                {cards(
                  products.slice(
                    (activePage - 1) * pageSize,
                    activePage * pageSize,
                  ),
                )}
              </>
            ) : (
              <EmptyProducts kind="catalog" category={category} />
            )}
            {totalPages > 1 && (
              <div
                className="pagination"
                role="navigation"
                aria-label={t("상품 목록 페이지", "Product pages")}
              >
                <button
                  disabled={activePage === 1}
                  onClick={() => changePage(activePage - 1)}
                  aria-label={t("이전 페이지", "Previous page")}
                >
                  <FiChevronLeft aria-hidden="true" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (n) => (
                    <button
                      key={n}
                      aria-current={activePage === n ? "page" : undefined}
                      aria-label={lang ? "Page " + n : n + "페이지"}
                      onClick={() => changePage(n)}
                    >
                      {n}
                    </button>
                  ),
                )}
                <button
                  disabled={activePage === totalPages}
                  onClick={() => changePage(activePage + 1)}
                  aria-label={t("다음 페이지", "Next page")}
                >
                  <FiChevronRight aria-hidden="true" />
                </button>
              </div>
            )}
          </main>
        ) : (
          <main>
            <section className="hero">
              <div className="hero-photo">
                <Image
                  src="/photos/hero.jpg"
                  alt=""
                  fill
                  preload
                  sizes="100vw"
                />
              </div>
              <div className="hero-copy">
                <h1>{t("카페의 맛을 담은 레시피", "Recipes from the café")}</h1>
                <p>
                  {t(
                    "카페의 음료와 디저트 레시피를 한곳에서 만나보세요.",
                    "Discover signature drinks and desserts in one place.",
                  )}
                </p>
                <Link className="browse" href="/products">
                  {t("레시피 둘러보기", "Browse recipes")}{" "}
                  <FiArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </section>
            <div className="wrap">
              {groups.map((g) => (
                <section
                  className="shelf"
                  id={g === "all" ? "latest" : g}
                  key={g}
                >
                  <div className="heading">
                    <h2>{labels[g][lang]}</h2>
                    <Link
                      className="inline-flex items-center gap-1"
                      aria-label={
                        g === "all"
                          ? undefined
                          : t(
                              labels[g][0] + " 더 보기",
                              "View more " + labels[g][1].toLowerCase(),
                            )
                      }
                      href={productListHref(g)}
                    >
                      {g === "all"
                        ? t("전체 상품 보기", "View all products")
                        : t("더 보기", "View more")}{" "}
                      <FiChevronRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                  {cards(
                    catalog
                      .filter((p) => g === "all" || p.group === g)
                      .slice(0, 5),
                  )}
                </section>
              ))}
              <section id="notices" className="shelf notices">
                <div className="heading">
                  <h2>{t("공지사항", "Notices")}</h2>
                  <Link
                    href="/notices"
                    className="inline-flex items-center gap-1"
                  >
                    {t("전체 보기", "View all")}
                    <FiChevronRight size={16} aria-hidden="true" />
                  </Link>
                </div>
                <NoticeList notices={notices} />
              </section>
            </div>
          </main>
        ))}
      <footer>
        <div className="wrap">
          <Wordmark />
          <h2>{t("회사 소개", "About us")}</h2>
          <p>
            {t(
              "카페레시피 스튜디오는 카페의 레시피를 만드는 사람과 찾는 사람을 연결합니다.",
              "Café Recipe Studio connects café creators with people looking for their recipes.",
            )}
          </p>
          <PolicyLinks />
          <small>
            {t(
              "데모 회사 정보 · 카페레시피 스튜디오",
              "Demo company information · Café Recipe Studio",
            )}{" "}
            · hello@caferecipe.example
          </small>
        </div>
      </footer>
      <dialog
        ref={logoutDialog}
        className="logout-progress"
        aria-label={t("로그아웃 중", "Logging out")}
        onCancel={(event) => event.preventDefault()}
      >
        <span className="logout-spinner" aria-hidden="true" />
      </dialog>
    </>
  );
}
