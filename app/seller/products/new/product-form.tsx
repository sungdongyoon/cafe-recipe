"use client";
import FilePicker from "../../../file-picker";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "../../../../lib/auth/browser";
import {
  mediaBucket,
  mediaExtension,
  fileLimit,
  imageTypes,
  mediaTypes,
} from "../../../product-media";
import { groups, labels } from "../../../catalog";
import { useLanguage } from "../../../language";
export default function ProductForm() {
  const [lang] = useLanguage(),
    router = useRouter();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("");
  const [gallery, setGallery] = useState<File[]>([]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const values = new FormData(e.currentTarget);
    setMessage("");
    const pdf = values.get("pdf");
    const cover = values.get("cover");
    const db = browserClient();
    const bucket = db.storage.from(mediaBucket);
    const uploaded: string[] = [];
    const recipePath = crypto.randomUUID() + ".pdf";
    let uploadedPdf = false;
    try {
      if (
        !(pdf instanceof File) ||
        pdf.type !== "application/pdf" ||
        pdf.size > fileLimit ||
        (await pdf.slice(0, 5).text()) !== "%PDF-"
      ) {
        setMessage(
          t(
            "50MB 이하의 PDF 파일을 선택해 주세요.",
            "Select a PDF up to 50 MB.",
          ),
        );
        setBusy(false);
        return;
      }
      if (
        !(cover instanceof File) ||
        !cover.size ||
        !imageTypes.split(",").includes(cover.type) ||
        [cover, ...gallery].some(
          (file) =>
            !file.size || !mediaExtension(file) || file.size > fileLimit,
        )
      ) {
        setMessage(
          t(
            "이미지는 JPG, PNG, WebP, 영상은 MP4, WebM 파일을 선택해 주세요. 파일당 최대 50MB입니다.",
            "Choose JPG, PNG, WebP, MP4 or WebM files up to 50 MB each.",
          ),
        );
        setBusy(false);
        return;
      }
      if (
        !window.confirm(t("상품을 등록하시겠습니까?", "Register this product?"))
      ) {
        setBusy(false);
        return;
      }
      for (const file of [cover, ...gallery]) {
        const path = crypto.randomUUID() + "." + mediaExtension(file);
        const { error } = await bucket.upload(path, file, {
          contentType: file.type,
        });
        if (error) throw error;
        uploaded.push(path);
      }

      const result = await db.storage
        .from("recipe-pdfs")
        .upload(recipePath, pdf, { contentType: "application/pdf" });
      if (result.error) throw result.error;
      uploadedPdf = true;
      const { error } = await db.from("seller_products").insert({
        recipe_path: recipePath,
        cover_path: uploaded[0],
        gallery_paths: uploaded.slice(1),
        hashtags: [
          ...new Set(
            String(values.get("tags") ?? "")
              .split(/[#，,\s]+/u)
              .filter(Boolean),
          ),
        ],
        title: String(values.get("title")).trim(),
        category: values.get("category"),
        price: Number(values.get("price")),
        description: String(values.get("description")).trim(),
      });
      if (error) throw error;
      window.alert(t("상품을 등록했습니다.", "Product registered."));
      router.replace("/seller");
      router.refresh();
    } catch {
      if (uploadedPdf)
        await db.storage
          .from("recipe-pdfs")
          .remove([recipePath])
          .catch(() => {});
      if (uploaded.length) await bucket.remove(uploaded).catch(() => {});
      setBusy(false);
      setFailed(true);
    }
  }
  return (
    <main className="seller-page">
      <h1>{t("판매 상품 등록", "Add product")}</h1>
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <section className="product-registration-fields">
            <label>
              {t("상품명", "Product name")}
              <input name="title" required maxLength={120} pattern=".*\S.*" />
            </label>
            <label>
              {t("카테고리", "Category")}
              <select name="category" defaultValue="" required>
                <option value="" disabled>
                  {t("카테고리 선택", "Choose a category")}
                </option>
                {groups
                  .filter((g) => g !== "all")
                  .map((g) => (
                    <option key={g} value={g}>
                      {labels[g][lang]}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              {t("판매 가격 (원)", "Price (KRW)")}
              <input
                name="price"
                required
                type="number"
                min={1}
                step={1}
                max={2147483647}
              />
            </label>
            <label>
              {t("상품 설명", "Description")}
              <textarea
                name="description"
                required
                rows={5}
                maxLength={10000}
              />
            </label>
            <div className="grid gap-2 text-sm font-medium">
              <span>{t("대표 이미지", "Cover image")}</span>
              <FilePicker
                label={t("대표 이미지", "Cover image")}
                name="cover"
                required
                accept={imageTypes}
              />
            </div>
            <label>
              {t("해시태그", "Hashtags")}
              <input
                name="tags"
                placeholder={t("예: #라테 #시그니처", "e.g. #latte #signature")}
              />
            </label>
            <div className="grid gap-2 text-sm font-medium">
              <span>{t("상품 사진 및 영상", "Product photos and videos")}</span>
              <FilePicker
                label={t("상품 사진 및 영상", "Product photos and videos")}
                multiple
                accept={mediaTypes}
                onFilesChange={setGallery}
              />
              <p className="product-media-hint">
                {t(
                  "JPG, PNG, WebP 이미지와 MP4, WebM 영상 · 파일당 최대 50MB",
                  "JPG, PNG, WebP images and MP4, WebM videos · up to 50 MB per file",
                )}
              </p>
            </div>
            <div className="grid gap-2 text-sm font-medium">
              <span>{t("레시피 PDF", "Recipe PDF")}</span>
              <FilePicker
                label={t("레시피 PDF", "Recipe PDF")}
                name="pdf"
                accept="application/pdf"
                required
              />
              <p className="product-media-hint">
                {t(
                  "구매자만 열람하고 다운로드할 수 있어요. PDF 1개 · 최대 50MB",
                  "Buyers can preview and download one PDF up to 50 MB.",
                )}
              </p>
            </div>
          </section>
        </fieldset>
        {message && <p role="alert">{message}</p>}
        {failed && (
          <p role="alert">
            {t(
              "상품을 등록하지 못했습니다. 입력 내용과 승인 상태를 확인해 주세요.",
              "Could not register this product. Check the details and your seller status.",
            )}
          </p>
        )}
        <button className="seller-submit" disabled={busy}>
          {busy
            ? t("등록 중…", "Saving…")
            : t("상품 등록하기", "Register product")}
        </button>
      </form>
    </main>
  );
}
