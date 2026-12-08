"use client";

import Image from "next/image";
import {
  FiChevronDown,
  FiChevronRight,
  FiArrowRight,
  FiMenu,
  FiX,
  FiUser,
} from "react-icons/fi";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const groups = ["all", "drink", "bean", "dessert"] as const;
type Group = (typeof groups)[number];
type Pair = readonly [string, string];
const labels: Record<Group, Pair> = {
  all: ["최신 레시피", "Latest recipes"],
  drink: ["음료 레시피", "Drink recipes"],
  bean: ["원두", "Coffee beans"],
  dessert: ["디저트 레시피", "Dessert recipes"],
};
// Demo catalog in newest-first order.
const items = [
  {
    photo: "latte",
    group: "drink",
    name: ["벨벳 플랫화이트", "Velvet flat white"],
    seller: "Studio Morrow",
    price: 8500,
  },
  {
    photo: "beans",
    group: "bean",
    name: ["데일리 하우스 블렌드", "Daily house blend"],
    seller: "Field Roasters",
    price: 16000,
  },
  {
    photo: "croissant",
    group: "dessert",
    name: ["프렌치 버터 크루아상", "French butter croissant"],
    seller: "Maison Levain",
    price: 12000,
  },
  {
    photo: "iced",
    group: "drink",
    name: ["콜드브루 밀크 라테", "Cold brew milk latte"],
    seller: "Studio Morrow",
    price: 7500,
  },
  {
    photo: "cake",
    group: "dessert",
    name: ["시그니처 레이어 케이크", "Signature layer cake"],
    seller: "Atelier Sucre",
    price: 13500,
  },
  {
    photo: "roast",
    group: "bean",
    name: ["모닝 에스프레소 블렌드", "Morning espresso blend"],
    seller: "Field Roasters",
    price: 18000,
  },
] as const;
type Product = (typeof items)[number];
type Panel = { group: Group } | { product: Product } | { account: Pair };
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
export default function Home({ signedIn }: { signedIn: boolean }) {
  const [lang, setLang] = useState<0 | 1>(0);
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
  function toggleMenu(name: string, e: React.MouseEvent<HTMLButtonElement>) {
    const mouse =
      e.detail > 0 && (e.nativeEvent as PointerEvent).pointerType === "mouse";
    setMenu((current) => (mouse || current !== name ? name : ""));
  }
  function cards(group: Group, limit: number = items.length) {
    return (
      <div className="cards">
        {items
          .filter((p) => group === "all" || p.group === group)
          .slice(0, limit)
          .map((p) => (
            <button
              className="card"
              key={p.photo}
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
      <header ref={header} className={scrolled || mobile ? "solid" : ""}>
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
              <button
                className="inline-flex items-center gap-1"
                aria-expanded={menu === "recipe"}
                onClick={(e) => toggleMenu("recipe", e)}
              >
                Recipe
              </button>
              {menu === "recipe" && (
                <div className="dropdown">
                  {groups.map((g) => (
                    <button key={g} onClick={() => open({ group: g })}>
                      {g === "all"
                        ? t("전체 레시피", "All recipes")
                        : labels[g][lang]}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <a
              href="#notices"
              onClick={() => {
                setMobile(false);
                setMenu("");
              }}
            >
              {t("공지사항", "Notices")}
            </a>
            {signedIn ? (
              <div className="navdrop">
                <button
                  aria-label={t("계정", "Account")}
                  aria-expanded={menu === "account"}
                  onClick={() => setMenu(menu === "account" ? "" : "account")}
                >
                  <FiUser size={22} aria-hidden="true" />
                </button>
                {menu === "account" && (
                  <div className="dropdown">
                    {(
                      [
                        ["마이페이지", "My page"],
                        ["판매자 등록", "Seller registration"],
                        ["로그아웃", "Log out"],
                      ] as const
                    ).map((a) => (
                      <button key={a[0]} onClick={() => open({ account: a })}>
                        {a[lang]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="account">
                <button onClick={() => open({ account: login })}>
                  {login[lang]}
                </button>
                <span>/</span>
                <button onClick={() => open({ account: signup })}>
                  {signup[lang]}
                </button>
              </div>
            )}
            <div
              className="navdrop language-menu"
              {...dropdownEvents("country")}
            >
              <button
                aria-label={
                  t("언어 선택", "Select language") +
                  ", " +
                  countries[lang].label
                }
                className="inline-flex items-center gap-1"
                aria-expanded={menu === "country"}
                onClick={(e) => toggleMenu("country", e)}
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
            <a className="browse" href="#latest">
              {t("레시피 둘러보기", "Browse recipes")}{" "}
              <FiArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </section>
        <div className="wrap">
          {groups.map((g) => (
            <section className="shelf" id={g === "all" ? "latest" : g} key={g}>
              <div className="heading">
                <h2>{labels[g][lang]}</h2>
                <button
                  className="inline-flex items-center gap-1"
                  onClick={() => open({ group: g })}
                >
                  {t("전체보기", "View all")}{" "}
                  <FiChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
              {cards(g, 5)}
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
        ref={dialog}
        onClose={() => setPanel(null)}
        aria-labelledby="panel-title"
      >
        <div className="heading">
          <h2 id="panel-title">
            {panel &&
              ("group" in panel
                ? panel.group === "all"
                  ? t("전체 레시피", "All recipes")
                  : labels[panel.group][lang]
                : "product" in panel
                  ? panel.product.name[lang]
                  : panel.account[lang])}
          </h2>
          <button
            autoFocus
            aria-label={t("닫기", "Close")}
            onClick={() => dialog.current?.close()}
          >
            <FiX size={20} aria-hidden="true" />
          </button>
        </div>
        {panel &&
          ("group" in panel ? (
            cards(panel.group)
          ) : "product" in panel ? (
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
