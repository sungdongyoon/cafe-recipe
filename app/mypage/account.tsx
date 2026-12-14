"use client";

import FilePicker from "../file-picker";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import { FiUser, FiCheck } from "react-icons/fi";
import { browserClient } from "../../lib/auth/browser";
import { useLanguage } from "../language";
import styles from "./account.module.css";
const menus = [
  ["info", "내 정보", "My information"],
  ["sales", "판매 관리", "Sales management"],
  ["purchases", "구매목록", "Purchases"],
  ["bookmarks", "보관함", "Saved items"],
  ["password", "비밀번호 변경", "Change password"],
  ["withdraw", "회원 탈퇴", "Close account"],
];
const reasons = [
  ["잦은 오류가 발생해요", "Frequent errors"],
  ["상품 퀄리티가 낮아요", "Low product quality"],
  ["이용하고 싶은 상품이 없어요", "No products I want"],
  ["대체할 만한 서비스를 찾았어요", "I found another service"],
  ["기타", "Other"],
];
type Settings = {
  nickname?: string;
  avatar?: string;
  bank?: string;
  account_number?: string;
  account_holder?: string;
};
type Props = {
  tab?: string;
  settings: Settings;
  email: string;
  pendingEmail: string;
  id: string;
  requested: boolean;
  children: ReactNode;
};
async function avatarData(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const size = Math.min(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d")!;
    // JPEG cannot store alpha. Composite transparent pixels onto white first.
    context.fillStyle = "oklch(100% 0 0)";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(
      bitmap,
      (bitmap.width - size) / 2,
      (bitmap.height - size) / 2,
      size,
      size,
      0,
      0,
      192,
      192,
    );
    return canvas.toDataURL("image/jpeg", 0.88);
  } finally {
    bitmap.close();
  }
}
export default function Account(props: Props) {
  const [lang] = useLanguage();
  const current = menus.find((m) => m[0] === props.tab) ?? menus[0];
  return (
    <div className={styles.layout}>
      <aside>
        <h1>{lang ? "My page" : "마이페이지"}</h1>
        <nav aria-label={lang ? "My page" : "마이페이지"}>
          {menus.map(([key, ko, en]) => (
            <Link
              key={key}
              aria-current={current[0] === key ? "page" : undefined}
              href={key === "info" ? "/mypage" : "/mypage?tab=" + key}
            >
              {lang ? en : ko}
            </Link>
          ))}
        </nav>
      </aside>
      <div className={styles.content}>
        {["sales", "bookmarks", "purchases"].includes(current[0]) ? (
          props.children
        ) : (
          <Panel
            key={current[0]}
            {...props}
            section={current[0]}
            title={current[lang + 1]}
          />
        )}
      </div>
    </div>
  );
}
function Panel({
  settings,
  email: initialEmail,
  pendingEmail: initialPendingEmail,
  id,
  requested,
  section,
  title,
}: Props & { section: string; title: string }) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const [values, setValues] = useState(settings),
    [edit, setEdit] = useState(""),
    [reason, setReason] = useState(""),
    [ack, setAck] = useState(false),
    [sent, setSent] = useState(requested),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [inbox, setInbox] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState(initialPendingEmail);
  useEffect(() => {
    if (section !== "info" || busy || !pendingEmail) return;
    let active = true,
      checking = false;
    async function refreshEmail() {
      if (checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        const { data, error } = await browserClient().auth.getUser();
        if (active && !error && data.user?.id === id && data.user.email) {
          const progress = data.user.new_email
            ? await browserClient().rpc("pending_inbox")
            : null;
          if (!active) return;
          setInbox(progress?.data ?? null);
          setEmail(data.user.email);
          setPendingEmail(data.user.new_email || "");
        }
      } finally {
        checking = false;
      }
    }
    void refreshEmail();
    window.addEventListener("focus", refreshEmail);
    document.addEventListener("visibilitychange", refreshEmail);
    const timer = window.setInterval(refreshEmail, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshEmail);
      document.removeEventListener("visibilitychange", refreshEmail);
    };
  }, [pendingEmail, section, id, busy]);
  const [draftPhoto, setDraftPhoto] = useState("");
  useEffect(
    () => () => {
      if (draftPhoto) URL.revokeObjectURL(draftPhoto);
    },
    [draftPhoto],
  );
  const photo = draftPhoto || values.avatar;
  const input = (
    name: string,
    label: string,
    type = "text",
    value = "",
    attrs: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <label>
      <span
        className={section === "withdraw" ? styles.question : styles.fieldLabel}
      >
        {label}
      </span>
      <input name={name} type={type} required defaultValue={value} {...attrs} />
    </label>
  );
  async function cancelEmailChange() {
    if (busy || !pendingEmail) return;
    setBusy(true);
    setMessage("");
    try {
      const db = browserClient();
      const {
        data: { user },
        error,
      } = await db.auth.getUser();
      if (error || !user || user.id !== id) throw Error();
      if (
        user.email !== email ||
        user.new_email !== pendingEmail ||
        !user.email_change_sent_at
      ) {
        window.location.reload();
        return;
      }
      const result = await db.rpc("cancel_email_change", {
        expected_email: pendingEmail,
        expected_sent_at: user.email_change_sent_at,
      });
      if (result.error) throw result.error;
      if (!result.data) {
        window.location.reload();
        return;
      }
      setPendingEmail("");
      setInbox(null);
      if (edit === "email") setEdit("");
    } catch {
      window.alert(
        t(
          "이메일 변경 요청을 취소하지 못했습니다. 잠시 후 다시 시도해 주세요.",
          "Could not cancel the email change. Please try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function resendEmail() {
    if (
      busy ||
      !pendingEmail ||
      !window.confirm(
        t(
          "이메일 변경 인증 메일을 다시 보내시겠습니까?",
          "Resend email change verification?",
        ),
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      const db = browserClient();
      const { data, error } = await db.auth.getUser();
      if (
        error ||
        data.user?.id !== id ||
        data.user.new_email !== pendingEmail ||
        data.user.email !== email
      ) {
        window.alert(
          t(
            "이메일 상태가 변경되었습니다. 새로고침 후 확인해 주세요.",
            "Refresh to check the current email status.",
          ),
        );
        return;
      }
      const result = await db.auth.resend({
        type: "email_change",
        email,
        options: {
          emailRedirectTo:
            window.location.origin + "/auth/callback?change=email",
        },
      });
      if (result.error) throw result.error;
      const progress = await db.rpc("pending_inbox");
      setInbox(progress.data);
      window.alert(
        t(
          "인증 메일을 다시 요청했습니다. 각 받은편지함에서 가장 최근에 받은 인증 메일을 확인해 주세요.",
          "Verification requested. Check your inboxes for the latest links.",
        ),
      );
    } catch (error) {
      window.alert(
        error instanceof Error && "status" in error && error.status === 429
          ? t(
              "메일 발송 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.",
              "Email rate limit reached. Try again later.",
            )
          : t(
              "인증 메일을 다시 보내지 못했습니다. 잠시 후 다시 시도해 주세요.",
              "Could not resend verification. Try again later.",
            ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget,
      fd = new FormData(form),
      v = (s: string) => String(fd.get(s) ?? "").trim();
    const db = browserClient();
    setBusy(true);
    setMessage("");
    try {
      if (section === "withdraw") {
        if (!ack || v("email").toLowerCase() !== email.toLowerCase())
          throw Error(
            t(
              "가입 이메일을 정확히 입력해 주세요.",
              "Enter your account email.",
            ),
          );
        const detail = reason === "기타" ? v("detail") : reason;
        if (!detail)
          throw Error(t("탈퇴 이유를 입력해 주세요.", "Enter a reason."));
        if (
          !window.confirm(
            t(
              "회원 탈퇴를 신청하시겠습니까?",
              "Submit your account closure request?",
            ),
          )
        )
          return;
        const { error } = await db
          .from("member_withdrawal_requests")
          .insert({ user_id: id, reason: detail });
        if (error && error.code !== "23505") throw error;
        window.alert(
          error
            ? t(
                "이미 접수된 탈퇴 신청이 있습니다.",
                "A closure request already exists.",
              )
            : t(
                "회원 탈퇴 신청을 접수했습니다.",
                "Account closure request submitted.",
              ),
        );
        setSent(true);
        return;
      }
      if (section === "password") {
        const password = String(fd.get("new"));
        if (password !== fd.get("repeat"))
          throw Error(
            t(
              "새 비밀번호가 일치하지 않습니다.",
              "The new passwords do not match.",
            ),
          );
        if (
          !window.confirm(
            t("비밀번호를 변경하시겠습니까?", "Change your password?"),
          )
        )
          return;
        const { error } = await db.auth.updateUser({
          current_password: String(fd.get("current")),
          password,
        });
        if (error) throw error;
        window.alert(
          t("비밀번호를 변경했습니다.", "Your password has been changed."),
        );
        window.location.reload();
        return;
      } else if (edit === "email") {
        if (
          !window.confirm(
            t(
              "이메일 변경 인증을 요청하시겠습니까?",
              "Request an email address change?",
            ),
          )
        )
          return;
        if (v("email").toLowerCase() === email.toLowerCase())
          throw Error(
            t(
              "현재 이메일과 다른 주소를 입력해 주세요.",
              "Enter a different email address.",
            ),
          );
        const { data, error } = await db.auth.updateUser(
          { email: v("email") },
          {
            emailRedirectTo:
              window.location.origin + "/auth/callback?change=email",
          },
        );
        setInbox(null);
        if (error) throw error;
        setPendingEmail(data.user?.new_email || "");
        window.alert(
          t(
            "기존 이메일과 변경할 이메일로 보낸 인증 링크를 각각 확인해 주세요.",
            "Confirm the links sent to both your current and new email addresses.",
          ),
        );
        setEdit("");
        return;
      } else {
        let patch: Settings;
        if (edit === "avatar") {
          const f = fd.get("avatar") as File;
          if (
            !f ||
            !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
            f.size > 8 * 1024 * 1024
          )
            throw Error(
              t(
                "8MB 이하의 JPG, PNG, WebP 이미지를 선택해 주세요.",
                "Choose a JPG, PNG or WebP up to 8 MB.",
              ),
            );
          patch = { avatar: await avatarData(f) };
        } else if (edit === "nickname") {
          patch = { nickname: v("nickname") };
        } else {
          patch = {
            bank: v("bank"),
            account_number: v("account_number"),
            account_holder: v("account_holder"),
          };
        }
        if (Object.values(patch).some((x) => !x))
          throw Error(
            t("필수 정보를 입력해 주세요.", "Complete the required fields."),
          );
        const subject = fields.find(([key]) => key === edit)?.[1];
        if (
          !window.confirm(
            t(
              subject + " 변경사항을 저장하시겠습니까?",
              "Save changes to " + subject + "?",
            ),
          )
        )
          return;
        const { error } = await db
          .from("member_settings")
          .upsert(
            { user_id: id, ...patch },
            { onConflict: "user_id", defaultToNull: false },
          );
        if (error) throw error;
        setValues({ ...values, ...patch });
        setDraftPhoto("");
        setEdit("");
      }
      window.alert(t("변경사항을 저장했습니다.", "Changes saved."));
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : t(
              "저장하지 못했습니다. 다시 시도해 주세요.",
              "Could not save. Please try again.",
            ),
      );
    } finally {
      setBusy(false);
    }
  }
  const fields = [
    ["avatar", t("프로필", "Profile")],
    ["nickname", t("닉네임", "Nickname")],
    ["email", t("이메일", "Email")],
    ["account", t("계좌 정보", "Bank account")],
  ];
  return (
    <>
      <h2>{title}</h2>
      <div className={styles.card}>
        {section === "info" ? (
          fields.map(([key, label]) => (
            <div className={styles.row} key={key}>
              <div className={styles.heading}>
                <h3 className={styles.fieldLabel}>{label}</h3>
                <button
                  disabled={busy}
                  onClick={() => {
                    setDraftPhoto("");
                    setEdit(edit === key ? "" : key);
                    setMessage("");
                  }}
                >
                  {edit === key ? t("취소", "Cancel") : t("변경", "Edit")}
                  <span className={styles.sr}> {label}</span>
                </button>
              </div>
              {key === "avatar" ? (
                <div className={styles.avatar}>
                  {photo ? (
                    <Image
                      width={72}
                      height={72}
                      unoptimized
                      alt={label}
                      src={photo}
                    />
                  ) : (
                    <FiUser aria-label={label} />
                  )}
                </div>
              ) : (
                <p className={styles.fieldValue}>
                  {key === "email"
                    ? email
                    : key === "nickname"
                      ? values.nickname || t("미등록", "Not set")
                      : values.account_number
                        ? values.bank +
                          " · •••• " +
                          values.account_number.slice(-4)
                        : t(
                            "등록된 계좌가 없습니다.",
                            "No bank account registered.",
                          )}
                </p>
              )}
              {key === "email" && pendingEmail && (
                <div className={styles.emailPending} role="status">
                  <strong>{t("인증 대기 중", "Pending verification")}</strong>
                  <p>
                    {inbox === "current"
                      ? t(
                          "새 이메일 인증이 끝났습니다. 기존 이메일로 받은 인증 링크를 눌러 주세요.",
                          "New address verified. Confirm the link in your current inbox.",
                        )
                      : inbox === "new"
                        ? t(
                            "기존 이메일 인증이 끝났습니다. 새 이메일로 받은 인증 링크를 눌러 주세요.",
                            "Current address verified. Confirm the link in your new inbox.",
                          )
                        : t(
                            "기존 이메일과 변경할 이메일로 받은 인증 링크를 각각 눌러 주세요.",
                            "Open the confirmation link in both your current and new inboxes.",
                          )}
                  </p>
                  <p>
                    {t("변경할 이메일", "New email")} · {pendingEmail}
                  </p>
                  <p>
                    {t(
                      "링크가 만료됐다면 인증 메일을 다시 요청해 주세요.",
                      "If the link has expired, request a new email.",
                    )}
                  </p>
                  <div className={styles.emailActions}>
                    <button type="button" disabled={busy} onClick={resendEmail}>
                      {t("인증 메일 다시 보내기", "Resend verification email")}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={cancelEmailChange}
                    >
                      {t("이메일 변경 취소", "Cancel email change")}
                    </button>
                  </div>
                </div>
              )}
              {edit === key && (
                <form onSubmit={save}>
                  {key === "avatar" ? (
                    <FilePicker
                      profile
                      disabled={busy}
                      onFilesChange={([file]) => {
                        setDraftPhoto(file ? URL.createObjectURL(file) : "");
                        setMessage("");
                      }}
                      name="avatar"
                      required
                      accept="image/jpeg,image/png,image/webp"
                      label={label}
                    />
                  ) : key === "account" ? (
                    <>
                      {input("bank", t("은행명", "Bank"), "text", values.bank)}
                      {input(
                        "account_number",
                        t("계좌번호", "Account number"),
                        "text",
                        "",
                        { inputMode: "numeric", pattern: "[0-9]{6,24}" },
                      )}
                      {input(
                        "account_holder",
                        t("예금주명", "Account holder"),
                        "text",
                        values.account_holder,
                      )}
                    </>
                  ) : (
                    <input
                      name={key}
                      type={key === "email" ? "email" : "text"}
                      required
                      aria-label={label}
                      maxLength={key === "nickname" ? 40 : undefined}
                      placeholder={
                        key === "email"
                          ? t(
                              "새로운 이메일을 입력해주세요",
                              "Enter your new email address",
                            )
                          : t(
                              "새로운 닉네임을 입력해주세요",
                              "Enter your new nickname",
                            )
                      }
                    />
                  )}
                  <button
                    className={
                      key === "avatar"
                        ? [styles.action, styles.smallAction].join(" ")
                        : styles.action
                    }
                    disabled={busy || (key === "avatar" && !draftPhoto)}
                  >
                    {key === "email"
                      ? t("인증 메일 보내기", "Send confirmation email")
                      : t("변경사항 저장", "Save changes")}
                  </button>
                </form>
              )}
            </div>
          ))
        ) : section === "password" ? (
          <form className={styles.accountForm} onSubmit={save}>
            {input(
              "current",
              t("현재 비밀번호", "Current password"),
              "password",
              "",
              { autoComplete: "current-password" },
            )}
            <div className={styles.passwordField}>
              {input(
                "new",
                t("변경할 비밀번호", "New password"),
                "password",
                "",
                {
                  autoComplete: "new-password",
                  "aria-describedby": "new-password-hint",
                  pattern:
                    "(?=.*[A-Za-z])(?=.*[0-9])(?=.*[!@#$%\\^*+=\\-])[A-Za-z0-9!@#$%\\^*+=\\-]{8,20}",
                },
              )}
              <small id="new-password-hint">
                {t(
                  "영문, 숫자, 특수문자를 포함한 8~20자 · 사용 가능한 특수문자",
                  "8–20 characters including letters, numbers and one of",
                )}{" "}
                ! @ # $ % ^ * + = -
              </small>
            </div>
            {input(
              "repeat",
              t("변경할 비밀번호 재확인", "Confirm new password"),
              "password",
              "",
              { autoComplete: "new-password" },
            )}
            <button className={styles.action} disabled={busy}>
              {title}
            </button>
          </form>
        ) : sent ? (
          <div className={styles.receipt} role="status">
            <span className={styles.receiptIcon}>
              <FiCheck aria-hidden="true" />
            </span>
            <div>
              <h3>
                {t(
                  "회원 탈퇴 신청이 접수되었습니다.",
                  "Your account closure request has been received.",
                )}
              </h3>
            </div>
          </div>
        ) : (
          <form className={styles.accountForm} onSubmit={save}>
            <fieldset>
              <legend className={styles.question}>
                {t("탈퇴 이유를 알려주세요", "Why are you leaving?")}
              </legend>
              {reasons.map(([ko, en]) => (
                <label className={styles.choice} key={ko}>
                  <input
                    name="reason"
                    type="radio"
                    required
                    checked={reason === ko}
                    onChange={() => setReason(ko)}
                  />
                  {t(ko, en)}
                </label>
              ))}
            </fieldset>
            {reason === "기타" && (
              <input
                name="detail"
                required
                maxLength={500}
                aria-label={t("기타 탈퇴 이유", "Other reason for leaving")}
                placeholder={t("직접 입력", "Enter your reason")}
              />
            )}
            {input(
              "email",
              t("이메일 확인", "Confirm your account email"),
              "email",
            )}
            <div className={styles.notice}>
              <h3>{t("탈퇴 전 주의사항", "Before closing your account")}</h3>
              <ul>
                <li>
                  {t(
                    "보관할 레시피와 거래 내역을 미리 확인해 주세요.",
                    "Review recipes and transactions you want to keep.",
                  )}
                </li>
                <li>
                  {t(
                    "판매 중인 상품과 진행 중인 정산을 확인해 주세요.",
                    "Review active listings and outstanding payouts.",
                  )}
                </li>
              </ul>
            </div>
            <label className={styles.choice}>
              <input
                type="checkbox"
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
              />
              {t(
                "주의사항을 모두 확인했습니다.",
                "I have reviewed all notices.",
              )}
            </label>
            <button className={styles.action} disabled={!ack || busy}>
              {t("회원 탈퇴 신청", "Request account closure")}
            </button>
          </form>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </>
  );
}
