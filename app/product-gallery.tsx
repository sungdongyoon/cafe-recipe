"use client";

import { mediaUrl } from "./product-media";
import Image from "next/image";
import { useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiPlay, FiX } from "react-icons/fi";
import { type Product } from "./catalog";
import { useLanguage } from "./language";

const collections = {
  drink: ["brew", "coffee", "beans", "roast"],
  bean: ["beans", "roast", "brew", "coffee", "latte"],
  dessert: ["bakery", "pastry", "dessert", "brew"],
};

export default function ProductGallery({ product }: { product: Product }) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [edges, setEdges] = useState({ first: true, last: false });
  const title = product.name[lang];
  const photos = collections[product.group].filter(
    (name) => name !== product.photo,
  );
  const media =
    "id" in product
      ? product.galleryPaths.map((path) => ({
          src: mediaUrl(path),
          video: /\.(mp4|webm)$/i.test(path),
          thumbnail: /\.(mp4|webm)$/i.test(path)
            ? product.coverPath
              ? mediaUrl(product.coverPath)
              : "/photos/" + product.photo + ".jpg"
            : mediaUrl(path),
        }))
      : [
          { photo: product.photo, video: false },
          { photo: product.photo, video: true },
          ...photos.map((photo) => ({ photo, video: false })),
        ].map((item) => ({
          src: item.video
            ? "/previews/" + item.photo + ".webm"
            : "/photos/detail/" + item.photo + ".jpg",
          thumbnail: "/photos/" + item.photo + ".jpg",
          video: item.video,
        }));
  const active = selected === null ? null : media[selected];

  function move(direction: number) {
    const el = track.current;
    if (el)
      el.scrollBy({ left: direction * el.clientWidth, behavior: "instant" });
  }
  return (
    <>
      <div className="gallery-heading">
        <h2>{t("사진 및 영상", "Photos and video")}</h2>
      </div>
      <div className="gallery-slider">
        {media.length > 5 && (
          <div className="gallery-controls">
            <button
              disabled={edges.first}
              onClick={() => move(-1)}
              aria-label={t("이전 미디어", "Previous media")}
            >
              <FiChevronLeft />
            </button>
            <button
              disabled={edges.last}
              onClick={() => move(1)}
              aria-label={t("다음 미디어", "Next media")}
            >
              <FiChevronRight />
            </button>
          </div>
        )}
        <div
          className="detail-media"
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setEdges({
              first: el.scrollLeft <= 1,
              last: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1,
            });
          }}
        >
          {media.map((item, index) => (
            <button
              key={item.src}
              aria-label={
                title +
                " · " +
                (item.video
                  ? t("영상 재생", "Play video")
                  : t("사진 확대", "Enlarge photo")) +
                " " +
                (index + 1)
              }
              onClick={() => {
                setSelected(index);
                dialog.current?.showModal();
              }}
            >
              <Image
                src={item.thumbnail}
                unoptimized={"id" in product}
                alt=""
                fill
                sizes="(max-width: 1100px) 20vw, 200px"
              />
              {item.video && (
                <span>
                  <FiPlay />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <dialog
        ref={dialog}
        className="gallery-viewer"
        aria-label={title}
        onClose={() => setSelected(null)}
      >
        <button
          autoFocus
          aria-label={t("닫기", "Close")}
          onClick={() => dialog.current?.close()}
        >
          <FiX />
        </button>
        {active &&
          (active.video ? (
            <video
              src={active.src}
              autoPlay
              controls
              playsInline
              aria-label={title}
            />
          ) : (
            <Image
              src={active.src}
              unoptimized={"id" in product}
              alt={
                title +
                " · " +
                t("갤러리 사진", "Gallery photo") +
                " " +
                ((selected ?? 0) + 1)
              }
              width={1080}
              height={810}
              sizes="90vw"
            />
          ))}
      </dialog>
    </>
  );
}
