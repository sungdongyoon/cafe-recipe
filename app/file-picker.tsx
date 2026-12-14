"use client";
import { useEffect, useRef, useState } from "react";
import { FiUpload, FiX, FiFileText } from "react-icons/fi";
import { useLanguage } from "./language";
import styles from "./file-picker.module.css";

export function PdfRow({
  name,
  onRemove,
}: {
  name: string;
  onRemove: () => void;
}) {
  const [lang] = useLanguage();
  return (
    <div className="product-pdf-file">
      <FiFileText size={16} aria-hidden="true" />
      <span>{name}</span>
      <button
        type="button"
        aria-label={(lang ? "Remove PDF" : "PDF 제외") + " · " + name}
        onClick={() => {
          if (
            window.confirm(
              lang
                ? "Remove this PDF from the list?"
                : "첨부 목록에서 이 PDF를 제외하시겠습니까?",
            )
          )
            onRemove();
        }}
      >
        <FiX size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
function Thumbnail({ file }: { file: File }) {
  const photo = useRef<HTMLSpanElement>(null),
    video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (video.current) video.current.src = url;
    if (photo.current)
      photo.current.style.backgroundImage = 'url("' + url + '")';
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return file.type.startsWith("video/") ? (
    <video
      className={styles.thumb}
      ref={video}
      muted
      playsInline
      preload="metadata"
      aria-hidden="true"
    />
  ) : (
    <span className={styles.thumb} ref={photo} aria-hidden="true" />
  );
}
type Props = {
  children?: React.ReactNode;
  profile?: boolean;
  disabled?: boolean;
  name?: string;
  accept: string;
  label: string;
  required?: boolean;
  multiple?: boolean;
  onFilesChange?: (files: File[]) => void;
};
export default function FilePicker({
  children,
  name,
  accept,
  label,
  required,
  multiple,
  profile,
  disabled,
  onFilesChange,
}: Props) {
  const [lang] = useLanguage(),
    [files, setFiles] = useState<File[]>([]);
  const pdf = accept === "application/pdf";
  const input = useRef<HTMLInputElement>(null);
  const text = pdf
    ? lang
      ? "Choose PDF"
      : "PDF 불러오기"
    : accept.includes("video/")
      ? lang
        ? "Choose images or videos"
        : "이미지·영상 불러오기"
      : lang
        ? "Choose image"
        : "이미지 불러오기";
  function update(next: File[]) {
    setFiles(next);
    onFilesChange?.(next);
  }
  return (
    <div className={styles.picker}>
      <span
        className={
          profile ? [styles.trigger, styles.small].join(" ") : styles.trigger
        }
      >
        <FiUpload aria-hidden="true" />
        {text}
        <input
          ref={input}
          type="file"
          aria-label={label + " · " + text}
          name={name}
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          required={required}
          onChange={(e) => {
            const selected = Array.from(e.currentTarget.files ?? []);
            update(multiple ? [...files, ...selected] : selected);
            if (multiple) e.currentTarget.value = "";
          }}
        />
      </span>
      {children}
      {pdf &&
        files.map((file, index) => (
          <PdfRow
            key={index}
            name={file.name}
            onRemove={() => {
              if (input.current) input.current.value = "";
              update(files.filter((_, i) => i !== index));
            }}
          />
        ))}
      {!pdf && !profile && files.length > 0 && (
        <ul className={styles.list}>
          {files.map((file, index) => (
            <li key={index}>
              <Thumbnail file={file} />
              <span>{file.name}</span>
              {multiple && (
                <button
                  type="button"
                  aria-label={
                    (lang ? "Remove attachment" : "첨부 삭제") +
                    " · " +
                    file.name
                  }
                  onClick={() => {
                    if (
                      !window.confirm(
                        lang
                          ? "Remove this attachment?"
                          : "첨부 파일을 삭제하시겠습니까?",
                      )
                    )
                      return;

                    update(files.filter((_, i) => i !== index));
                    window.alert(
                      lang
                        ? "Attachment removed."
                        : "첨부 파일을 삭제했습니다.",
                    );
                  }}
                >
                  <FiX aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
