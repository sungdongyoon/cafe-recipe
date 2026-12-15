"use client";
import { Agreements } from "../policies/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { browserAuth } from "../../lib/auth/browser";
import {
  requestSignupEmail,
  completeSignup,
  verifiedSignupEmail,
} from "../signup/actions";
import { isMember } from "../../lib/auth/config";
import { useLanguage } from "../language";
import {
  passwordPattern as signupPassword,
  normalizedPhone,
} from "../../lib/auth/validation";
type Mode = "login" | "signup";
export default function AuthForm({
  mode,
  checkEmail = false,
}: {
  mode: Mode;
  checkEmail?: boolean;
}) {
  const router = useRouter();
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [phone, setPhone] = useState(""),
    [name, setName] = useState("");
  const passwordHint = t(
    "영문, 숫자, 특수문자 포함한 8자 ~ 20자 이하로 입력해주세요",
    "Use 8–20 characters including a letter, a number and a special character",
  );
  const emailInput = useRef<HTMLInputElement>(null);
  const [agreed, setAgreed] = useState(false);
  const [verified, setVerified] = useState("");
  const [waitSeconds, setWaitSeconds] = useState(0);
  const cooldownUntil = useRef(0);
  const waiting = waitSeconds > 0;
  function startCooldown() {
    cooldownUntil.current = Date.now() + 60000;
    setWaitSeconds(60);
  }
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(
      () =>
        setWaitSeconds(
          Math.max(0, Math.ceil((cooldownUntil.current - Date.now()) / 1000)),
        ),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [waiting]);
  const [mailSent, setMailSent] = useState(false);
  const [busy, setBusy] = useState(false),
    [visible, setVisible] = useState(false);
  const [error, setError] = useState(""),
    [note, setNote] = useState("");

  const [checking, setChecking] = useState(mode === "signup");
  const [existing, setExisting] = useState(false);
  const title =
    mode === "login" ? t("로그인", "Log in") : t("회원가입", "Sign up");
  const limited = t(
    "메일 발송 또는 인증 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.",
    "Too many requests. Please try again later.",
  );
  useEffect(() => {
    if (mode !== "signup") return;
    let active = true;
    const failed =
      new URLSearchParams(window.location.search).get("verification") ===
      "failed";
    async function refresh(initial = false) {
      try {
        const address = await verifiedSignupEmail();
        if (!active) return;
        if (address) {
          setVerified(address);
          setEmail(address);
          setError("");
          setNote(
            lang
              ? "Email verified. Complete the remaining fields."
              : "이메일 인증을 완료했습니다. 나머지 정보를 입력해 주세요.",
          );
          sessionStorage.removeItem("signup-request");
        } else if (initial) {
          if (failed)
            setError(
              lang
                ? "Link expired or opened in a different browser. Request a new email."
                : "인증 링크가 만료됐거나 다른 브라우저에서 열렸습니다. 가입 화면에서 인증 메일을 다시 요청해 주세요.",
            );
          const pending = JSON.parse(
            sessionStorage.getItem("signup-request") || "null",
          );
          if (
            typeof pending?.email === "string" &&
            pending.sentAt > Date.now() - 3600000
          ) {
            setEmail(pending.email);
            setMailSent(true);
            cooldownUntil.current = pending.sentAt + 60000;
            setWaitSeconds(
              Math.max(
                0,
                Math.ceil((cooldownUntil.current - Date.now()) / 1000),
              ),
            );
          }
        } else {
          setVerified("");
          setNote("");
        }
      } catch {
      } finally {
        if (active) setChecking(false);
      }
    }
    void refresh(true);
    function onFocus() {
      void refresh();
    }
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
    };
  }, [mode, lang]);
  function registered() {
    setExisting(true);
    setMailSent(false);
    setVerified("");
    setNote("");
    setError(
      t(
        "이미 가입한 이메일입니다. 로그인하거나 비밀번호를 재설정해 주세요.",
        "Already registered. Sign in or reset your password.",
      ),
    );
  }
  async function sendEmail() {
    if (
      busy ||
      checking ||
      waiting ||
      verified ||
      !emailInput.current?.reportValidity()
    )
      return;
    if (
      !window.confirm(
        t("회원가입 인증 메일을 보내시겠습니까?", "Send a sign-up email?"),
      )
    )
      return;
    setBusy(true);
    setNote("");
    setError("");
    try {
      const result = await requestSignupEmail(email.trim());
      if (result === "registered") return registered();
      if (result === "limited") {
        startCooldown();
        return setError(limited);
      }
      if (result === "unsupported")
        return setError(
          t(
            "서비스 주소 또는 localhost:3000에서 가입해 주세요.",
            "Use the service domain or localhost:3000 to sign up.",
          ),
        );
      if (result !== "sent" && result !== "resume") throw Error();

      setMailSent(true);
      startCooldown();
      try {
        sessionStorage.setItem(
          "signup-request",
          JSON.stringify({ email: email.trim(), sentAt: Date.now() }),
        );
      } catch {}
      setNote(
        result === "resume"
          ? t(
              "이전에 이메일을 인증한 기록이 있어요. 가입을 이어가려면 이 브라우저에서 메일의 Sign in 링크를 열어 주세요.",
              "To resume registration, open the Sign in link in this browser.",
            )
          : t(
              "메일의 인증 링크를 이 브라우저에서 열어 주세요.",
              "Open the verification link in this browser.",
            ),
      );
      window.alert(
        t("회원가입 인증 메일을 보냈습니다.", "Sign-up email sent."),
      );
    } catch {
      setError(
        t(
          "인증 메일을 보내지 못했습니다. 이메일 주소를 확인해 주세요.",
          "Could not send the email. Check your email address.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setNote("");
    setBusy(true);
    try {
      const auth = browserAuth();
      if (mode === "login") {
        const { data, error } = await auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        router.replace(isMember(data.user) ? "/" : "/login?email=check");
        return;
      }
      if (!signupPassword.test(password)) {
        setError(passwordHint);
        return;
      }
      if (!verified || verified !== email) {
        setError(t("이메일을 먼저 인증해 주세요.", "Verify your email first."));
        return;
      }
      const number = normalizedPhone(phone);
      if (phone.length > 11 || !/^\+[1-9]\d{7,14}$/.test(number)) {
        setError(
          t(
            "010 번호 또는 국가번호를 포함한 휴대폰 번호를 입력해 주세요.",
            "Enter a mobile number with its country code.",
          ),
        );
        return;
      }
      if (!name.trim()) {
        setError(t("이름을 입력해 주세요.", "Enter your name."));
        return;
      }
      if (
        !window.confirm(
          t("회원가입을 완료하시겠습니까?", "Complete registration?"),
        )
      )
        return;
      const result = await completeSignup(
        verified,
        phone,
        name,
        password,
        agreed,
      );
      if (result === "expired") {
        setVerified("");
        setMailSent(false);
        return setError(
          t(
            "이메일 인증이 만료됐습니다. 다시 인증해 주세요.",
            "Verification expired. Verify your email again.",
          ),
        );
      }
      if (result !== "complete") throw Error();
      window.alert(
        t(
          "회원가입을 완료했습니다. 로그인해 주세요.",
          "Registration complete. Please sign in.",
        ),
      );
      router.replace("/login");
    } catch (cause) {
      const key =
        cause && typeof cause === "object" && "code" in cause ? cause.code : "";
      if (key === "email_not_confirmed")
        setError(
          t(
            "받은 메일에서 이메일 인증을 먼저 완료해 주세요.",
            "Verify your email before logging in.",
          ),
        );
      else if (key === "invalid_credentials")
        setError(
          t(
            "이메일과 비밀번호를 확인해 주세요.",
            "Check your email and password.",
          ),
        );
      else if (
        key === "over_email_send_rate_limit" ||
        key === "over_request_rate_limit"
      )
        setError(
          t("잠시 후 다시 요청해 주세요.", "Please wait before trying again."),
        );
      else
        setError(
          t(
            "요청을 처리하지 못했어요. 입력 내용을 확인하고 다시 시도해 주세요.",
            "We couldn’t complete your request. Check your details and try again.",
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
      <form onSubmit={submit}>
        {checkEmail && (
          <p role="status">
            {t(
              "인증 링크를 요청한 브라우저에서 열어 주세요. 링크가 만료됐다면 인증 메일을 다시 요청해 주세요.",
              "Open the link in the browser where you requested it. If it expired, request a new email.",
            )}
          </p>
        )}
        <div className="auth-email">
          <label htmlFor="account-email">{t("이메일", "Email")}</label>
          <div className="auth-email-row">
            <input
              id="account-email"
              ref={emailInput}
              type="email"
              autoComplete="email"
              required
              readOnly={checking || !!verified || busy}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (mailSent) {
                  try {
                    sessionStorage.removeItem("signup-request");
                  } catch {}
                  setWaitSeconds(0);
                }

                setExisting(false);
                setMailSent(false);
                setNote("");
                setError("");
              }}
            />
            {mode === "signup" && (
              <button
                type="button"
                disabled={checking || existing || busy || waiting || !!verified}
                onClick={sendEmail}
              >
                {verified
                  ? t("인증 완료", "Verified")
                  : waiting
                    ? t(waitSeconds + "초 대기", waitSeconds + "s")
                    : mailSent
                      ? t("재전송", "Resend")
                      : t("이메일 인증", "Verify email")}
              </button>
            )}
          </div>
          {note && <p role="status">{note}</p>}
          {mode === "signup" && !verified && error && (
            <p role="alert">{error}</p>
          )}
          {existing && (
            <Link className="underline" href="/forgot-password">
              {t("비밀번호 찾기", "Forgot password?")}
            </Link>
          )}
        </div>
        {mode === "signup" && (
          <>
            <label>
              {t("휴대폰 번호", "Mobile number")}
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]{1,11}"
                autoComplete="tel"
                placeholder={t(
                  "하이픈(-) 없이 입력해주세요",
                  "Enter without hyphens",
                )}
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/[^0-9]/g, "").slice(0, 11))
                }
                required
              />
            </label>
            <label>
              {t("이름", "Name")}
              <input
                type="text"
                autoComplete="name"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
          </>
        )}
        <div className="auth-password-group">
          <label>
            {t("비밀번호", "Password")}
            <span className="password-field">
              <input
                type={visible ? "text" : "password"}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={mode === "signup" ? 8 : undefined}
                maxLength={mode === "signup" ? 20 : undefined}
                pattern={mode === "signup" ? signupPassword.source : undefined}
                title={mode === "signup" ? passwordHint : undefined}
                aria-describedby={
                  mode === "signup" ? "password-characters" : undefined
                }
                placeholder={mode === "signup" ? passwordHint : undefined}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </span>
          </label>
          {mode === "signup" && (
            <p id="password-characters">
              {t("사용 가능한 특수 문자 :", "Allowed special characters:")} ! @
              # $ % ^ * + = -
            </p>
          )}
        </div>
        <button
          className="password-toggle"
          type="button"
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <FiEyeOff /> : <FiEye />}
          {t("비밀번호 표시", "Show password")}
        </button>
        {mode === "signup" && (
          <Agreements group="signup" disabled={busy} onChange={setAgreed} />
        )}
        {error && (mode === "login" || verified) && <p role="alert">{error}</p>}
        <button
          className="auth-submit"
          disabled={busy || (mode === "signup" && (!verified || !agreed))}
        >
          {busy
            ? t("처리 중…", "Please wait…")
            : mode === "login"
              ? title
              : t("회원가입 하기", "Create account")}
        </button>
      </form>
      {mode === "login" && (
        <div className="auth-links recovery-links">
          <Link href="/find-email">{t("이메일 찾기", "Find email")}</Link>
          <Link href="/forgot-password">
            {t("비밀번호 찾기", "Forgot password?")}
          </Link>
        </div>
      )}
      <div className="auth-links">
        {mode === "login" ? (
          <>
            <span>{t("아직 회원이 아니신가요?", "New here?")}</span>
            <Link className="signup-link" href="/signup">
              {t("회원가입하기", "Create an account")}
            </Link>
          </>
        ) : (
          <Link href="/login">{t("로그인으로 이동", "Go to login")}</Link>
        )}
      </div>
    </main>
  );
}
