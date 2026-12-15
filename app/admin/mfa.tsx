"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { FiShield } from "react-icons/fi";
import { browserAuth } from "../../lib/auth/browser";
import styles from "./admin.module.css";

// Supabase returns raw SVG in a data URL. Encode markup and trailing
// whitespace before Next.js validates the image source.
function qrImage(source: string) {
  const svg = source.slice(source.indexOf(",") + 1).trim();
  return svg.startsWith("<")
    ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
    : source.trim();
}

export default function Mfa({ factor }: { factor?: string }) {
  const [setup, setSetup] = useState<{ id: string; qr: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const id = factor || setup?.id;
  async function enroll() {
    if (busy || !confirm("관리자 계정에 인증 앱을 등록하시겠습니까?")) return;
    setBusy(true);
    setError("");
    try {
      const auth = browserAuth();
      const { data: list, error } = await auth.mfa.listFactors();
      if (error || list.totp.length) throw Error();
      for (const f of list.all)
        if (
          f.status === "unverified" &&
          f.factor_type === "totp" &&
          f.friendly_name === "Café Recipe Admin"
        )
          await auth.mfa.unenroll({ factorId: f.id });
      const result = await auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Café Recipe Admin",
        issuer: "Café Recipe",
      });
      if (result.error) throw result.error;
      setSetup({ id: result.data.id, qr: qrImage(result.data.totp.qr_code) });
    } catch {
      setError(
        "인증 앱 등록을 시작하지 못했습니다. 새로고침 후 다시 시도해 주세요.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={styles.gate}>
      <div className={styles.card}>
        <FiShield size={32} aria-hidden="true" />
        <h1>관리자 2단계 인증</h1>
        <p>
          {factor
            ? "인증 앱에 표시된 6자리 코드를 입력해 주세요."
            : setup
              ? "인증 앱에서 QR 코드를 스캔한 다음 6자리 코드를 입력해 주세요."
              : "관리자 페이지에 처음 접속할 때 Google Authenticator 등의 인증 앱을 등록해 주세요."}
        </p>
        {setup && (
          <Image
            unoptimized
            width={208}
            height={208}
            alt="인증 앱 등록용 QR 코드"
            src={setup.qr}
          />
        )}
        {id ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const code = String(new FormData(e.currentTarget).get("code"));
              setBusy(true);
              setError("");
              try {
                const { error } = await browserAuth().mfa.challengeAndVerify({
                  factorId: id,
                  code,
                });
                if (error) throw error;
                if (setup) alert("관리자 인증 앱을 등록했습니다.");
                window.location.reload();
              } catch {
                setBusy(false);
                setError("인증에 실패했습니다. 최신 인증번호를 확인해 주세요.");
              }
            }}
          >
            <input
              autoComplete="one-time-code"
              name="code"
              aria-label="인증번호"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              placeholder="인증번호 6자리"
            />
            <button disabled={busy} className={styles.primary}>
              관리자 인증하기
            </button>
          </form>
        ) : (
          <button className={styles.primary} disabled={busy} onClick={enroll}>
            인증 앱 등록하기
          </button>
        )}
        {error && <p role="alert">{error}</p>}
        <Link href="/">서비스로 돌아가기</Link>
      </div>
    </main>
  );
}
