"use client";
import { subscribe, bookmarkPrefix } from "./bookmarks";
import { FiUser } from "react-icons/fi";

import { mediaUrl } from "./product-media";
import Image from "next/image";
import ProductGallery from "./product-gallery";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { FiBookmark, FiChevronRight } from "react-icons/fi";
import {
  labels,
  productHref,
  productListHref,
  type DemoProduct,
  type Product,
} from "./catalog";
import { useLanguage } from "./language";

const sellerPhotos: Record<DemoProduct["seller"], string> = {
  "Studio Morrow": "latte",
  "Field Roasters": "beans",
  "Maison Levain": "croissant",
  "Atelier Sucre": "cake",
};
const notes = {
  latte: [
    "우유의 질감과 에스프레소의 균형을 살린 라테 메뉴입니다.",
    "A latte built around the balance of textured milk and espresso.",
  ],
  iced: [
    "얼음이 녹으며 변하는 농도까지 고려한 시원한 카페 음료입니다.",
    "A chilled café drink designed to stay balanced as the ice melts.",
  ],
  cake: [
    "층마다 다른 식감과 부드러운 마무리가 특징인 디저트입니다.",
    "A dessert with contrasting layers and a soft finish.",
  ],
  croissant: [
    "반죽의 결을 살려 겉과 속의 식감 차이를 즐기는 베이커리 메뉴입니다.",
    "A bakery item that highlights the contrast between crust and crumb.",
  ],
  beans: [
    "원두 고유의 향과 여운을 즐길 수 있는 커피입니다.",
    "A coffee selected for its distinctive aroma and finish.",
  ],
  roast: [
    "추출에 따라 달라지는 향과 풍미를 즐길 수 있는 원두입니다.",
    "Explore how different extractions bring out this coffee’s aroma and flavour.",
  ],
};
const tastingNotes = {
  drink: [
    [
      "잔을 가볍게 기울여 첫 모금을 마셔 보세요. 코끝에서 먼저 느껴지는 향과 입안에 남는 단맛은 조금씩 다릅니다. 처음에는 음료 자체의 질감에 집중하고, 다음 모금에서는 삼킨 뒤 어떤 향이 오래 남는지 살펴보면 한 잔의 인상이 더 선명해집니다.",
      "매장에서 메뉴를 테스트할 때는 실제로 손님에게 내는 잔에 담아 보는 것이 좋습니다. 완성 직후 한 모금, 몇 분 뒤에 다시 한 모금을 맛보세요. 시간에 따라 달라지는 온도와 농도를 함께 기록하면 원하는 맛을 찾는 데 도움이 됩니다.",
    ],
    [
      "Tilt the cup and take a small first sip. The aroma you notice before tasting can be quite different from the sweetness that lingers afterwards. Pay attention to texture first, then take another sip and see which flavours stay with you.",
      "When testing a drink for your café, serve it in the glass or cup your guests will use. Taste it as soon as it is ready and again a few minutes later. Note how its temperature and concentration change between the two tastings.",
    ],
  ],
  bean: [
    [
      "분쇄한 원두에 물을 붓기 전, 마른 상태의 향을 먼저 맡아 보세요. 추출을 마친 뒤에는 잔을 살짝 돌려 올라오는 향을 비교해 보세요. 같은 원두도 뜨거울 때와 한 김 식었을 때 느껴지는 단맛과 산미의 균형이 다릅니다.",
      "평소 쓰는 도구로 첫 잔을 내려 기준을 잡은 다음, 두 번째 잔에서는 분쇄도나 물의 양 중 하나만 바꿔 보세요. 입안에서 느껴지는 무게감과 마지막 한 모금의 여운을 짧게 적어 두면 취향에 맞았던 추출을 다시 찾기 쉽습니다.",
    ],
    [
      "Smell the freshly ground beans before adding water. After brewing, swirl the cup gently and compare the aromas. Taste the coffee while it is hot and again as it cools, paying attention to the changing balance of acidity and sweetness.",
      "Brew the first cup with your usual equipment. For the next cup, change just the grind size or the amount of water. A short note about body and finish makes it easier to repeat the version you enjoyed most.",
    ],
  ],
  dessert: [
    [
      "먼저 작은 조각을 나누어 단면을 살펴보세요. 가장자리부터 맛보면 표면의 질감이 잘 느껴지고, 가운데 부분을 함께 먹으면 한입에 담긴 식감의 차이가 또렷해집니다. 커피를 곁들이기 전에 디저트만 한입 맛보는 것도 좋습니다.",
      "접시에 담을 때는 실제로 제공할 크기로 잘라 한 조각의 양을 확인해 보세요. 따뜻한 커피와 번갈아 맛보며 단맛이 얼마나 오래 남는지 살펴보면, 매장에서 함께 추천할 음료와 한 접시의 구성을 정하기 좋습니다.",
    ],
    [
      "Cut a small piece and look at the cross section. Taste an edge first to notice the surface texture, then include some of the centre in the next bite. Try a bite on its own before introducing coffee.",
      "Plate the portion you would actually serve. Alternate small bites with sips of warm coffee and notice how long the sweetness lingers. This tasting can help you choose a drink pairing and a serving size for your café.",
    ],
  ],
};
export default function ProductDetail({
  product,
  memberId,
}: {
  product: Product;
  memberId: string;
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const key = bookmarkPrefix(memberId) + productHref(product);
  const saved = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return Boolean(memberId && localStorage.getItem(key));
      } catch {
        return false;
      }
    },
    () => false,
  );
  const [message, setMessage] = useState<"storage" | "purchase" | null>(null);
  const title = product.name[lang];
  const uploaded = "id" in product && product.coverPath;
  const photo = uploaded
    ? mediaUrl(uploaded)
    : "/photos/detail/" + product.photo + ".jpg";
  function toggleSave() {
    try {
      if (
        !window.confirm(
          saved
            ? t("보관함에서 삭제하시겠습니까?", "Remove from your collection?")
            : t("보관함에 저장하시겠습니까?", "Save to your collection?"),
        )
      )
        return;
      if (saved) localStorage.removeItem(key);
      else localStorage.setItem(key, "1");
      window.dispatchEvent(new Event("bookmark-change"));
      window.alert(
        saved
          ? t("보관함에서 삭제했습니다.", "Removed from your collection.")
          : t("보관함에 저장했습니다.", "Saved to your collection."),
      );
      setMessage(null);
    } catch {
      setMessage("storage");
    }
  }
  const saveLabel = saved
    ? t("보관함에서 삭제", "Remove from collection")
    : t("보관함 저장", "Save to collection");
  const buyLabel = t("구매하기", "Buy now");
  return (
    <main className="detail">
      <div className="wrap">
        <nav className="detail-path" aria-label={t("현재 위치", "Breadcrumb")}>
          <Link href="/products">{t("상품 목록", "Products")}</Link>
          <FiChevronRight aria-hidden="true" />
          <Link href={productListHref(product.group)}>
            {labels[product.group][lang]}
          </Link>
        </nav>
        <section className="detail-summary">
          <div className="detail-image">
            <Image
              src={photo}
              unoptimized={!!uploaded}
              fill
              sizes="(max-width: 680px) calc(100vw - 32px), (max-width: 1112px) 52vw, 540px"
              alt={title}
              preload
            />
          </div>
          <div className="detail-info">
            <div className="detail-caption">
              <p className="detail-stats">
                {t("구매", "Purchases")} 0 · {t("조회", "Views")} 0
              </p>
              <h1>{title}</h1>
              <div className="detail-seller">
                {"id" in product && !product.sellerAvatar ? (
                  <FiUser size={24} aria-hidden="true" />
                ) : (
                  <Image
                    src={
                      "id" in product
                        ? product.sellerAvatar!
                        : "/photos/" + sellerPhotos[product.seller] + ".jpg"
                    }
                    unoptimized={"id" in product}
                    width={24}
                    height={24}
                    sizes="24px"
                    alt=""
                  />
                )}
                <strong>{product.seller}</strong>
              </div>
            </div>
            {"id" in product ? (
              product.hashtags.length > 0 && (
                <p className="detail-tags">
                  {product.hashtags.map((tag) => "#" + tag).join(" ")}
                </p>
              )
            ) : (
              <p className="detail-tags">
                #{labels[product.group][lang].replaceAll(" ", "")}　#
                {product.seller.replaceAll(" ", "")}
              </p>
            )}

            <strong className="detail-price">
              {lang ? "₩" : ""}
              {product.price.toLocaleString("ko-KR")}
              {lang ? "" : "원"}
            </strong>
            <div className="detail-actions">
              {memberId ? (
                <button onClick={toggleSave} aria-pressed={saved}>
                  <FiBookmark fill={saved ? "currentColor" : "none"} />
                  {saveLabel}
                </button>
              ) : (
                <Link href="/login">
                  <FiBookmark />
                  {saveLabel}
                </Link>
              )}
              {memberId ? (
                <button
                  className="detail-buy"
                  onClick={() => setMessage("purchase")}
                >
                  {buyLabel}
                </button>
              ) : (
                <Link className="detail-buy" href="/login">
                  {buyLabel}
                </Link>
              )}
            </div>
            <p role="status">
              {message === "purchase"
                ? t(
                    "결제 기능을 준비 중입니다.",
                    "Checkout is not yet available.",
                  )
                : message === "storage"
                  ? t(
                      "이 브라우저에서 보관함을 저장할 수 없습니다.",
                      "Your browser could not save this item.",
                    )
                  : ""}
            </p>
            <small>
              {t(
                "구매 후 취소 및 환불은 불가능합니다.",
                "Purchases cannot be cancelled or refunded.",
              )}
            </small>
          </div>
        </section>
        <section className="detail-description">
          <h2>{t("상품 설명", "Product description")}</h2>
          {"id" in product ? (
            <>
              <p style={{ whiteSpace: "pre-line" }}>{product.description}</p>
              {product.galleryPaths.length > 0 && (
                <ProductGallery product={product} />
              )}
            </>
          ) : (
            <>
              <p>{notes[product.photo][lang]}</p>
              {tastingNotes[product.group][lang].map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <ProductGallery product={product} />
            </>
          )}
        </section>
      </div>
    </main>
  );
}
