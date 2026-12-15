"use client";
import { useState, type FormEvent } from "react";
import { manage } from "./actions";
import styles from "./admin.module.css";
const actions = {
  approve: "판매자 승인",
  reject: "판매자 반려",
  withdraw: "회원 탈퇴 승인",
  publish: "공지 등록",
  edit: "공지 수정",
  remove: "공지 삭제",
};
type Action = keyof typeof actions;
export type NoticeData = {
  id: string;
  title_ko: string;
  body_ko: string;
  title_en?: string;
  body_en?: string;
  pinned: boolean;
};
export default function Controls({
  kind,
  id,
  label,
  notice,
}: {
  kind: "seller" | "withdraw" | "notice";
  id?: string;
  label?: string;
  notice?: NoticeData;
}) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false);
  async function run(op: Action, form = new FormData()) {
    const name = actions[op];
    const target = String(form.get("title_ko") || label || "");
    if (
      busy ||
      !confirm(
        target +
          " · " +
          name +
          " 처리를 진행하시겠습니까?" +
          (op === "withdraw" ? "\n계정이 삭제되며 복구할 수 없습니다." : ""),
      )
    )
      return;
    if (id) form.set("id", id);
    setBusy(true);
    try {
      if (!(await manage(op, form))) throw Error();
      setOpen(false);
      alert(name + " 처리가 완료되었습니다.");
    } catch {
      alert(
        name + " 처리에 실패했습니다. 권한과 현재 처리 상태를 확인해 주세요.",
      );
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void run(notice ? "edit" : "publish", new FormData(e.currentTarget));
  }
  return (
    <div className={styles.controls}>
      {kind === "seller" ? (
        <>
          <button
            disabled={busy}
            onClick={() => run("approve")}
            className={styles.primary}
          >
            승인
          </button>
          <button disabled={busy} onClick={() => run("reject")}>
            반려
          </button>
        </>
      ) : kind === "withdraw" ? (
        <button
          className={styles.danger}
          disabled={busy}
          onClick={() => run("withdraw")}
        >
          탈퇴 승인
        </button>
      ) : open ? (
        <form
          className={styles.editor}
          onSubmit={submit}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !busy) setOpen(false);
          }}
        >
          <label>
            제목
            <input
              required
              maxLength={150}
              name="title_ko"
              defaultValue={notice?.title_ko}
            />
          </label>
          <label>
            내용
            <textarea
              required
              maxLength={10000}
              rows={6}
              name="body_ko"
              defaultValue={notice?.body_ko}
            />
          </label>
          <label>
            영문 제목 (선택)
            <input
              name="title_en"
              maxLength={150}
              defaultValue={notice?.title_en ?? ""}
            />
          </label>
          <label>
            영문 내용 (선택)
            <textarea
              name="body_en"
              maxLength={10000}
              defaultValue={notice?.body_en ?? ""}
            />
          </label>
          <label>
            <input
              type="checkbox"
              name="pinned"
              defaultChecked={notice?.pinned}
            />{" "}
            상단 고정
          </label>
          <div className={styles.controls}>
            <button
              type="button"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              취소
            </button>
            <button className={styles.primary} disabled={busy}>
              {notice ? "변경사항 저장" : "공지 등록"}
            </button>
          </div>
        </form>
      ) : (
        <>
          <button
            disabled={busy}
            className={!notice ? styles.primary : undefined}
            onClick={() => setOpen(true)}
          >
            {notice ? "수정" : "공지사항 작성"}
          </button>
          {notice && (
            <button
              disabled={busy}
              className={styles.danger}
              onClick={() => run("remove")}
            >
              삭제
            </button>
          )}
        </>
      )}
    </div>
  );
}
