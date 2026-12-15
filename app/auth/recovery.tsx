"use client";
import Link from "next/link";
import { useState, useEffect, type FormEvent } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { browserAuth } from "../../lib/auth/browser";
import { passwordPattern } from "../../lib/auth/validation";
import { useLanguage } from "../language";
import { changePassword } from "../reset-password/actions";

type Mode = "email" | "password" | "reset" | "expired";
export default function Recovery({ mode }: { mode: Mode }) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [hints, setHints] = useState<string[] | null>(null);
  const [sent, setSent] = useState(false);
  const [expired, setExpired] = useState(mode === "expired");
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  const title =
    mode === "email"
      ? t("이메일 찾기", "Find email")
      : mode === "password"
        ? t("비밀번호 찾기", "Forgot password?")
        : t("새 비밀번호 설정", "Reset password");
  const limit = t(
    "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    "Too many requests. Please try again later.",
  );
  const rule = t(
    "영문, 숫자, 특수문자를 포함해 8~20자로 입력해 주세요.",
    "Use 8–20 characters including a letter, a number and a special character.",
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || wait) return;
    const fields = new FormData(event.currentTarget);
    const value = (key: string) => String(fields.get(key) ?? "");
    setError("");
    setBusy(true);
    try {
      if (mode === "email") {
        setHints(null);
        const response = await fetch("/api/find-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: value("name").trim(), phone }),
        });
        if (response.status === 429)
          return setError(
            t(
              "조회 횟수를 초과했습니다. 15분 후 다시 시도해 주세요.",
              "Please try again in 15 minutes.",
            ),
          );
        if (response.status === 400)
          return setError(
            t(
              "이름과 휴대폰 번호를 확인해 주세요.",
              "Check your name and mobile number.",
            ),
          );
        if (!response.ok) throw Error();
        setHints((await response.json()).hints);
      } else if (mode === "password") {
        if (
          !window.confirm(
            t(
              "비밀번호 재설정 메일을 요청하시겠습니까?",
              "Request a password reset email?",
            ),
          )
        )
          return;
        setSent(false);
        const { error } = await browserAuth().resetPasswordForEmail(
          value("email").trim(),
          { redirectTo: window.location.origin + "/auth/callback" },
        );
        if (error?.status === 429) {
          setWait(60);
          return setError(limit);
        }
        if (error) throw error;
        setSent(true);
        setWait(60);
      } else if (mode === "reset") {
        const password = value("password");
        if (!passwordPattern.test(password)) return setError(rule);
        if (password !== value("repeat"))
          return setError(
            t("새 비밀번호가 일치하지 않습니다.", "Passwords do not match."),
          );
        if (
          !window.confirm(
            t("비밀번호를 변경하시겠습니까?", "Change your password?"),
          )
        )
          return;
        const result = await changePassword(password);
        if (result === "expired") return setExpired(true);
        if (result === "same")
          return setError(
            t(
              "기존 비밀번호와 다른 비밀번호를 입력해 주세요.",
              "Choose a different password.",
            ),
          );
        if (result !== "saved") throw Error();
        window.alert(
          t(
            "비밀번호를 변경했습니다. 새 비밀번호로 로그인해 주세요.",
            "Password changed. Sign in with your new password.",
          ),
        );
        window.location.replace("/login");
      }
    } catch {
      setError(
        t(
          "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
          "Could not complete your request. Please try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <Link className="wordmark" href="/" aria-label={t("홈", "Home")}>
        cafe <span>recipe</span>
      </Link>
      <h1>{title}</h1>
      {expired ? (
        <p role="alert">
          {t(
            "인증 링크가 만료되었거나 유효하지 않습니다. 재설정 메일을 다시 요청해 주세요.",
            "The link is invalid or expired. Request a new reset email.",
          )}
        </p>
      ) : (
        <form
          onSubmit={submit}
          onChange={() => {
            setError("");
            setHints(null);
            setSent(false);
          }}
        >
          {mode === "email" ? (
            <>
              <p>
                {t(
                  "가입할 때 입력한 이름과 휴대폰 번호를 입력해 주세요. 이메일 주소는 일부만 표시됩니다.",
                  "Enter the name and mobile number used at sign-up. Only part of your email will be shown.",
                )}
              </p>
              <label>
                {t("이름", "Name")}
                <input
                  required
                  maxLength={100}
                  name="name"
                  autoComplete="name"
                  readOnly={busy}
                />
              </label>
              <label>
                {t("휴대폰 번호", "Mobile number")}
                <input
                  required
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  pattern="[0-9]{8,11}"
                  placeholder={t("하이픈(-) 없이 입력해 주세요", "Digits only")}
                  readOnly={busy}
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))
                  }
                />
              </label>
            </>
          ) : mode === "password" ? (
            <>
              <p>
                {t(
                  "가입한 이메일로 비밀번호 재설정 링크를 보내드립니다.",
                  "Enter your email to request a password reset link.",
                )}
              </p>
              <label>
                {t("이메일", "Email")}
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="email"
                  readOnly={busy}
                />
              </label>
            </>
          ) : (
            <>
              <div className="auth-password-group">
                <label>
                  {t("새 비밀번호", "New password")}
                  <input
                    required
                    type={visible ? "text" : "password"}
                    autoComplete="new-password"
                    name="password"
                    maxLength={20}
                    placeholder={rule}
                    aria-describedby="password-characters"
                  />
                </label>
                <p id="password-characters">
                  {t("사용 가능한 특수 문자 :", "Allowed special characters:")}{" "}
                  ! @ # $ % ^ * + = -
                </p>
              </div>
              <label>
                {t("새 비밀번호 재확인", "Confirm new password")}
                <input
                  required
                  type={visible ? "text" : "password"}
                  name="repeat"
                  maxLength={20}
                  autoComplete="new-password"
                />
              </label>
              <button
                className="password-toggle"
                type="button"
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <FiEyeOff /> : <FiEye />}
                {t("비밀번호 표시", "Show password")}
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="auth-submit" disabled={busy || wait > 0}>
            {busy
              ? t("처리 중…", "Please wait…")
              : mode === "email"
                ? title
                : mode === "password"
                  ? wait
                    ? t(`다시 요청하기 (${wait}초)`, `Request again (${wait}s)`)
                    : t("재설정 메일 보내기", "Send reset email")
                  : t("비밀번호 변경", "Change password")}
          </button>
          {hints && (
            <div className="recovery-result" role="status">
              {hints.length
                ? hints.map((hint) => <strong key={hint}>{hint}</strong>)
                : t(
                    "입력한 정보와 일치하는 계정을 찾지 못했습니다.",
                    "No matching account found.",
                  )}
            </div>
          )}
          {sent && (
            <p role="status" className="recovery-result">
              {t(
                "가입된 이메일이라면 재설정 링크가 발송됩니다. 이 브라우저에서 링크를 열어 주세요. 메일이 보이지 않으면 스팸함도 확인해 주세요.",
                "If the email is registered, you’ll receive a reset link. Open it in this browser and check spam if needed.",
              )}
            </p>
          )}
        </form>
      )}
      <div className="auth-links recovery-links">
        <Link href="/login">{t("로그인으로 이동", "Back to login")}</Link>
        {mode === "password" ? (
          <Link href="/find-email">{t("이메일 찾기", "Find email")}</Link>
        ) : (
          <Link href="/forgot-password">
            {expired
              ? t("재설정 메일 다시 요청하기", "Request new link")
              : t("비밀번호 찾기", "Forgot password?")}
          </Link>
        )}
      </div>
    </main>
  );
}
