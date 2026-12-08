"use client";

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
import { browserAuth } from "../lib/auth/browser";
import { hasPasswordLogin, isMember } from "../lib/auth/config";
import { useEffect, useRef, useState } from "react";

import {
  groups,
  labels,
  items,
  productListHref,
  type Group,
  type Pair,
  type Product,
} from "./catalog";
import { useLanguage } from "./language";
type Panel = { product: Product } | { account: Pair };
const notices = [
  {
    title: ["카페 레시피 오픈 안내", "Welcome to Café Recipe"],
    body: [
      "원두와 음료, 디저트 레시피를 한곳에서 만나보세요.",
      "Discover coffee beans, drinks and dessert recipes in one place.",
    ],
  },
  {
    title: ["판매자 등록 안내", "Seller registration guide"],
    body: [
      "상품을 판매하려면 회원가입 후 판매자 등록을 진행해 주세요.",
      "Create an account and register as a seller to list your products.",
    ],
  },
];
const login = ["로그인", "Log in"] as const,
  signup = ["회원가입", "Sign up"] as const;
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
export default function Home({ category }: { category?: Group }) {
  const [signedIn, setSignedIn] = useState(false);
  const logoutDialog = useRef<HTMLDialogElement>(null);
  const [logoutError, setLogoutError] = useState(false);

  useEffect(() => {
    let generation = 0;
    const auth = browserAuth();
    const { data } = auth.onAuthStateChange((_event, session) => {
      const current = ++generation;
      if (!session || !isMember(session.user)) {
        setSignedIn(false);
        return;
      }
      void auth.getClaims(session.access_token).then(({ data }) => {
        if (current === generation)
          setSignedIn(hasPasswordLogin(data?.claims.amr));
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
    window.location.replace("/");
  }
  const [lang, setLang] = useLanguage();
  const [page, setPage] = useState(1);
  const catalogHeading = useRef<HTMLHeadingElement>(null);
  const products =
    category && category !== "all"
      ? items.filter((item) => item.group === category)
      : items;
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
  const [panel, setPanel] = useState<Panel | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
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
  useEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal();
  }, [panel]);
  function open(content: Panel) {
    setMenu("");
    setMobile(false);
    setPanel(content);
  }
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
    return (
      <div className="cards">
        {products.map((p) => (
          <button
            className="card"
            key={p.name[1]}
            onClick={() => open({ product: p })}
          >
            <span className="thumb">
              <Image
                src={"/photos/" + p.photo + ".jpg"}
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
          </button>
        ))}
      </div>
    );
  }
  return (
    <>
      <header
        ref={header}
        className={category || scrolled || mobile ? "solid" : ""}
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
              href="/#notices"
              onClick={() => {
                setMobile(false);
                setMenu("");
              }}
            >
              {t("공지사항", "Notices")}
            </Link>
            {signedIn ? (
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
                    {(
                      [
                        ["마이페이지", "My page"],
                        ["판매자 등록", "Seller registration"],
                        ["로그아웃", "Log out"],
                      ] as const
                    ).map((a) => (
                      <button
                        key={a[0]}
                        onClick={() =>
                          a[0] === "로그아웃"
                            ? void logout()
                            : open({ account: a })
                        }
                      >
                        {a[lang]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="account">
                <Link href="/login">{login[lang]}</Link>
                <span>/</span>
                <Link href="/signup">{signup[lang]}</Link>
              </div>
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
      {category ? (
        <main className="catalog wrap">
          <h1 ref={catalogHeading} tabIndex={-1}>
            {t("상품 목록", "Shop recipes & beans")}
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
          <p className="result-count">
            {t("상품", "Products")} {products.length}
          </p>
          {cards(
            products.slice((activePage - 1) * pageSize, activePage * pageSize),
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
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  aria-current={activePage === n ? "page" : undefined}
                  aria-label={lang ? "Page " + n : n + "페이지"}
                  onClick={() => changePage(n)}
                >
                  {n}
                </button>
              ))}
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
              <Image src="/photos/hero.jpg" alt="" fill preload sizes="100vw" />
            </div>
            <div className="hero-copy">
              <h1>{t("카페의 맛을 담은 레시피", "Recipes from the café")}</h1>
              <p>
                {t(
                  "원두부터 음료와 디저트까지, 카페의 레시피를 한곳에서 만나보세요.",
                  "Discover coffee beans, signature drinks and desserts in one place.",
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
                  items.filter((p) => g === "all" || p.group === g).slice(0, 5),
                )}
              </section>
            ))}
            <section id="notices" className="shelf notices">
              <h2>{t("공지사항", "Notices")}</h2>
              {notices.map((n) => (
                <details key={n.title[0]}>
                  <summary className="items-center">
                    {n.title[lang]}
                    <FiChevronDown size={16} aria-hidden="true" />
                  </summary>
                  <p>{n.body[lang]}</p>
                </details>
              ))}
            </section>
          </div>
        </main>
      )}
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
      <dialog
        ref={dialog}
        onClose={() => setPanel(null)}
        aria-labelledby="panel-title"
      >
        <div className="heading">
          <h2 id="panel-title">
            {panel &&
              ("product" in panel
                ? panel.product.name[lang]
                : panel.account[lang])}
          </h2>
          <button
            autoFocus
            aria-label={
              panel && "product" in panel
                ? t("상품 미리보기 닫기", "Close product preview")
                : t("계정 안내 닫기", "Close account information")
            }
            onClick={() => dialog.current?.close()}
          >
            <FiX size={20} aria-hidden="true" />
          </button>
        </div>
        {panel &&
          ("product" in panel ? (
            <div className="preview">
              <Image
                src={"/photos/" + panel.product.photo + ".jpg"}
                alt={panel.product.name[lang]}
                width={640}
                height={400}
              />
              <p>
                {panel.product.seller} · ₩
                {panel.product.price.toLocaleString("ko-KR")}
              </p>
              <small>{t("데모 상품", "Demo product")}</small>
            </div>
          ) : (
            <p>
              {t(
                "계정 기능은 준비 중입니다.",
                "Account features are coming soon.",
              )}
            </p>
          ))}
      </dialog>
    </>
  );
}
