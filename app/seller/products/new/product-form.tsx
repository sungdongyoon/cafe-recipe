"use client";
import { Agreements } from "../../../policies/shared";
import Select from "../../../select";
import Image from "next/image";
import { FiX } from "react-icons/fi";
import FilePicker, { PdfRow } from "../../../file-picker";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "../../../../lib/auth/browser";
import {
  mediaUrl,
  mediaBucket,
  mediaExtension,
  fileLimit,
  imageTypes,
  mediaTypes,
} from "../../../product-media";
import { groups, labels } from "../../../catalog";
import { useLanguage } from "../../../language";
type SavedPdf = { path: string; name: string };
type ExistingProduct = {
  extra_pdfs: SavedPdf[];
  id: string;
  revision: number;
  title: string;
  category: string;
  price: number;
  description: string;
  hashtags: string[];
  cover_path: string | null;
  gallery_paths: string[];
  recipe_path: string | null;
  recipe_filename: string | null;
};
export default function ProductForm({
  product,
}: {
  product?: ExistingProduct;
}) {
  const existingPdfs: SavedPdf[] = product?.recipe_path
    ? [
        {
          path: product.recipe_path,
          name: product.recipe_filename || product.title + ".pdf",
        },
        ...product.extra_pdfs,
      ]
    : [];
  const [savedPdfs, setSavedPdfs] = useState(existingPdfs);
  const [newPdfs, setNewPdfs] = useState<File[]>([]);
  const [retained, setRetained] = useState(product?.gallery_paths ?? []);
  const [lang] = useLanguage(),
    router = useRouter();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("");
  const [formKey, setFormKey] = useState(0);
  const [gallery, setGallery] = useState<File[]>([]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const values = new FormData(e.currentTarget);
    setMessage("");
    const selected = (field: string) => {
      const file = values.get(field);
      return file instanceof File && file.size ? file : null;
    };
    const cover = selected("cover");
    const db = browserClient();
    const bucket = db.storage.from(mediaBucket);
    const uploaded: string[] = [];
    const uploadedPdfs: string[] = [];
    try {
      if (!savedPdfs.length && !newPdfs.length) {
        setMessage(
          t(
            "레시피 PDF를 한 개 이상 첨부해 주세요.",
            "Attach at least one recipe PDF.",
          ),
        );
        setBusy(false);
        return;
      }
      for (const pdf of newPdfs) {
        if (
          pdf.type !== "application/pdf" ||
          pdf.size > fileLimit ||
          (await pdf.slice(0, 5).text()) !== "%PDF-"
        ) {
          setMessage(
            pdf.name +
              " · " +
              t(
                "50MB 이하의 PDF 파일을 선택해 주세요.",
                "Select a PDF up to 50 MB.",
              ),
          );
          setBusy(false);
          return;
        }
      }
      if (
        (cover
          ? !imageTypes.split(",").includes(cover.type)
          : !product?.cover_path) ||
        [...(cover ? [cover] : []), ...gallery].some(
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
        !window.confirm(
          product
            ? t(
                "상품 변경사항을 저장하시겠습니까?",
                "Save changes to this product?",
              )
            : t("상품을 등록하시겠습니까?", "Register this product?"),
        )
      ) {
        setBusy(false);
        return;
      }
      for (const file of [...(cover ? [cover] : []), ...gallery]) {
        const path = crypto.randomUUID() + "." + mediaExtension(file);
        const { error } = await bucket.upload(path, file, {
          contentType: file.type,
        });
        if (error) throw error;
        uploaded.push(path);
      }

      const pdfs = [...savedPdfs];
      for (const pdf of newPdfs) {
        const path = crypto.randomUUID() + ".pdf";
        const result = await db.storage
          .from("recipe-pdfs")
          .upload(path, pdf, { contentType: "application/pdf" });
        if (result.error) throw result.error;
        uploadedPdfs.push(path);
        pdfs.push({ path, name: pdf.name });
      }
      const [primary, ...extras] = pdfs;
      const fields = {
        recipe_filename: primary.name,
        recipe_path: primary.path,
        extra_pdfs: extras,
        cover_path: cover ? uploaded[0] : product?.cover_path,
        gallery_paths: [...retained, ...uploaded.slice(cover ? 1 : 0)],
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
      };
      const table = db.from("seller_products");
      const { error } = product
        ? await table
            .update(fields)
            .eq("id", product.id)
            .eq("revision", product.revision)
            .is("deleted_at", null)
            .select("id")
            .single()
        : await table.insert(fields);
      if (error) throw error;
    } catch {
      if (uploadedPdfs.length)
        await db.storage
          .from("recipe-pdfs")
          .remove(uploadedPdfs)
          .catch(() => {});
      if (uploaded.length) await bucket.remove(uploaded).catch(() => {});
      setBusy(false);
      setFailed(true);
      return;
    }
    if (!product) {
      // Next.js can preserve this page, including file picker previews, across navigation.
      setNewPdfs([]);
      setFormKey((key) => key + 1);
      setGallery([]);
      setBusy(false);
    }
    window.alert(
      product
        ? t("상품 변경사항을 저장했습니다.", "Product updated.")
        : t("상품을 등록했습니다.", "Product registered."),
    );
    router.replace("/mypage?tab=sales");
    router.refresh();
  }
  return (
    <main className="seller-page">
      <h1>
        {product
          ? t("판매 상품 수정", "Edit product")
          : t("판매 상품 등록", "Add product")}
      </h1>
      <form key={formKey} onSubmit={submit}>
        <fieldset disabled={busy}>
          <section className="product-registration-fields">
            <label>
              {t("상품명", "Product name")}
              <input
                name="title"
                defaultValue={product?.title}
                required
                maxLength={120}
                pattern=".*\S.*"
              />
            </label>
            <label>
              {t("카테고리", "Category")}
              <Select
                name="category"
                defaultValue={product?.category ?? ""}
                required
              >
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
              </Select>
            </label>
            <label>
              {t("판매 가격 (원)", "Price (KRW)")}
              <input
                name="price"
                defaultValue={product?.price}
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
                defaultValue={product?.description}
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
                required={!product?.cover_path}
                accept={imageTypes}
              >
                {product?.cover_path && (
                  <Image
                    width={88}
                    height={88}
                    className="size-22 rounded-lg object-cover"
                    src={mediaUrl(product.cover_path)}
                    alt={t("현재 대표 이미지", "Current cover")}
                    unoptimized
                  />
                )}
              </FilePicker>
            </div>
            <label>
              {t("해시태그", "Hashtags")}
              <input
                name="tags"
                defaultValue={product?.hashtags
                  .map((tag) => "#" + tag)
                  .join(" ")}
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
              >
                {retained.length > 0 && (
                  <ul className="flex flex-wrap gap-3">
                    {retained.map((path, index) => (
                      <li key={path} className="relative">
                        {/\.(mp4|webm)$/i.test(path) ? (
                          <video
                            controls
                            preload="metadata"
                            className="w-48 h-28 rounded-lg"
                            src={mediaUrl(path)}
                          />
                        ) : (
                          <Image
                            unoptimized
                            src={mediaUrl(path)}
                            width={112}
                            height={112}
                            className="size-28 object-cover rounded-lg"
                            alt={
                              t("기존 상품 이미지", "Existing product image") +
                              " " +
                              (index + 1)
                            }
                          />
                        )}
                        <button
                          type="button"
                          className="product-media-remove"
                          aria-label={
                            t("첨부 제외", "Remove attachment") +
                            " " +
                            (index + 1)
                          }
                          onClick={() => {
                            if (
                              window.confirm(
                                t(
                                  "저장할 상품에서 이 첨부파일을 제외하시겠습니까?",
                                  "Remove this attachment when saving?",
                                ),
                              )
                            )
                              setRetained((files) =>
                                files.filter((f) => f !== path),
                              );
                          }}
                        >
                          <FiX
                            size={16}
                            strokeWidth={2.25}
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </FilePicker>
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
                multiple
                onFilesChange={(files) => {
                  setMessage("");
                  setNewPdfs(files);
                }}
              >
                {savedPdfs.map((file) => (
                  <PdfRow
                    key={file.path}
                    name={file.name}
                    onRemove={() =>
                      setSavedPdfs((files) =>
                        files.filter((f) => f.path !== file.path),
                      )
                    }
                  />
                ))}
              </FilePicker>
              {savedPdfs.length < existingPdfs.length && (
                <button
                  type="button"
                  className="justify-self-start text-xs text-[var(--muted)]"
                  onClick={() => {
                    setSavedPdfs(existingPdfs);
                    setMessage("");
                  }}
                >
                  {t("기존 PDF 복원", "Restore existing PDFs")}
                </button>
              )}
            </div>
            {!product && <Agreements group="product" />}
          </section>
        </fieldset>
        {message && <p role="alert">{message}</p>}
        {failed && (
          <p role="alert">
            {product
              ? t(
                  "수정하지 못했습니다. 상품이 변경되었거나 삭제되었는지 확인해 주세요.",
                  "Could not save. Check whether the product changed or was deleted.",
                )
              : t(
                  "상품을 등록하지 못했습니다. 입력 내용과 승인 상태를 확인해 주세요.",
                  "Could not register this product. Check the details and your seller status.",
                )}
          </p>
        )}
        <div className="product-edit-actions">
          <button
            type="button"
            disabled={busy}
            className="rounded-lg border border-[var(--line)] py-3 w-full"
            onClick={() => {
              setNewPdfs([]);
              setFormKey((key) => key + 1);
              setGallery([]);
              setSavedPdfs(existingPdfs);
              setRetained(product?.gallery_paths ?? []);
              setMessage("");
              setFailed(false);
              router.replace("/mypage?tab=sales");
              router.refresh();
            }}
          >
            {t("취소", "Cancel")}
          </button>
          <button className="seller-submit" disabled={busy}>
            {busy
              ? t("저장 중…", "Saving…")
              : product
                ? t("변경사항 저장", "Save changes")
                : t("상품 등록하기", "Register product")}
          </button>
        </div>
      </form>
    </main>
  );
}
