"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { browserAuth } from "../../lib/auth/browser";
import { hasPasswordLogin, isMember } from "../../lib/auth/config";
import { useLanguage } from "../language";
const signupPassword =
  /^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[!@#$%^*+=\-])[A-Za-z0-9!@#$%^*+=\-]{8,20}$/;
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
  useEffect(() => {
    if (mode !== "signup") return;
    let active = true;
    let latest = 0;
    async function refresh() {
      const version = ++latest;
      const { data, error } = await browserAuth().getUser();
      if (!active || version !== latest) return;
      if (error || !isMember(data.user)) {
        setVerified("");
        return;
      }
      const { data: token } = await browserAuth().getClaims();
      if (!active || version !== latest) return;
      if (hasPasswordLogin(token?.claims.amr)) {
        router.replace("/");
        return;
      }
      const address = data.user?.email ?? "";
      setVerified(address);
      setEmail(address);
      setNote("");
      setError("");
    }
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [mode, router]);
  const title =
    mode === "login" ? t("로그인", "Log in") : t("회원가입", "Sign up");
  const redirect = () => ({
    emailRedirectTo: window.location.origin + "/auth/callback",
  });
  function normalizedPhone() {
    return /^010\d{8}$/.test(phone) ? "+82" + phone.slice(1) : "+" + phone;
  }
  async function sendEmail() {
    if (busy || waiting || verified || !emailInput.current?.reportValidity())
      return;
    if (
      !window.confirm(
        t("인증 메일을 보내시겠습니까?", "Send the verification email?"),
      )
    )
      return;
    setBusy(true);
    setNote("");
    setError("");
    try {
      const { error } = await browserAuth().signInWithOtp({
        email: email.trim(),
        options: redirect(),
      });
      if (error?.code === "over_email_send_rate_limit") {
        startCooldown();
        setError(
          t(
            "서비스의 이메일 발송 한도에 도달했어요. 이미 받은 인증 메일을 사용하거나 나중에 다시 요청해 주세요.",
            "Email delivery has reached its limit. Use your previous verification email or try again later.",
          ),
        );
        return;
      }
      if (error?.status === 429) {
        startCooldown();
        setError(
          t(
            "요청이 너무 잦아요. 잠시 후 다시 요청해 주세요.",
            "Too many requests. Please try again later.",
          ),
        );
        return;
      }
      if (error) throw error;
      startCooldown();
      window.alert(t("인증 메일을 보냈습니다.", "Verification email sent."));
      setMailSent(true);
      setNote(
        t(
          "받은 메일의 인증 링크를 열어 주세요.",
          "Open the verification link in your inbox.",
        ),
      );
    } catch {
      setError(
        t(
          "인증 메일을 보내지 못했어요. 이메일을 확인하고 잠시 후 다시 시도해 주세요.",
          "Could not send the link. Check your email and try again shortly.",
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
        if (!window.confirm(t("로그인하시겠습니까?", "Log in?"))) return;
        const { data, error } = await auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        window.alert(t("로그인했습니다.", "You are logged in."));
        router.replace(isMember(data.user) ? "/" : "/login?email=check");
        return;
      }
      if (!signupPassword.test(password)) {
        setError(passwordHint);
        return;
      }
      const { data: current } = await auth.getUser();
      if (
        !verified ||
        current.user?.email !== verified ||
        !isMember(current.user)
      ) {
        setVerified("");
        setError(t("이메일을 먼저 인증해 주세요.", "Verify your email first."));
        return;
      }
      const number = normalizedPhone();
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
      const { error } = await auth.updateUser({
        password,
        data: { full_name: name.trim(), contact_phone: number },
      });
      if (error && error.code !== "same_password") throw error;
      if (error) {
        const retry = await auth.updateUser({
          data: { full_name: name.trim(), contact_phone: number },
        });
        if (retry.error) throw retry.error;
      }
      const login = await auth.signInWithPassword({
        email: verified,
        password,
      });
      if (login.error) throw login.error;
      window.alert(t("회원가입을 완료했습니다.", "Registration complete."));
      router.replace("/");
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
              "로그인해서 인증을 이어가세요. 이메일 미인증으로 표시되면 가입에 사용한 브라우저에서 인증 링크를 열어 주세요.",
              "Log in to continue. If your email is unverified, open the link in the browser you used to sign up.",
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
              readOnly={!!verified || busy}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setMailSent(false);
                setNote("");
                setError("");
              }}
            />
            {mode === "signup" && (
              <button
                type="button"
                disabled={busy || waiting || !!verified}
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
        {error && <p role="alert">{error}</p>}
        <button
          className="auth-submit"
          disabled={busy || (mode === "signup" && !verified)}
        >
          {busy
            ? t("처리 중…", "Please wait…")
            : mode === "login"
              ? title
              : t("회원가입 하기", "Create account")}
        </button>
      </form>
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
