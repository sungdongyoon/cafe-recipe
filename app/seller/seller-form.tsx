"use client";
import { FiInfo, FiArrowRight } from "react-icons/fi";
import Select from "../select";
import Loading from "../loading";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { browserClient } from "../../lib/auth/browser";
import { useLanguage } from "../language";

type Member = {
  name: string;
  email: string;
  phone: string;
  settings: {
    nickname: string;
    bank: string;
    account_number: string;
    account_holder: string;
  } | null;
};
type Status = "pending" | "approved" | "rejected";
const statuses = {
  pending: ["승인 대기", "Pending review"],
  approved: ["승인 완료", "Approved"],
  rejected: ["신청 반려", "Application declined"],
};

export default function SellerForm() {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const [member, setMember] = useState<Member | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [type, setType] = useState("individual");
  const [attempt, retry] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    async function load() {
      const db = browserClient();
      const {
        data: { user },
        error,
      } = await db.auth.getUser();
      if (error || !user) throw Error();
      const result = await db
        .from("seller_applications")
        .select("status")
        .eq("user_id", user.id)
        .maybeSingle();
      if (result.error) throw Error();
      const settings = result.data
        ? { data: null, error: null }
        : await db
            .from("member_settings")
            .select("nickname,bank,account_number,account_holder")
            .eq("user_id", user.id)
            .maybeSingle();
      if (settings.error) throw Error();
      if (active) {
        setMember({
          settings: settings.data,
          name: user.user_metadata.full_name || "",
          email: user.email || "",
          phone: user.user_metadata.contact_phone || "",
        });
        setStatus(result.data?.status ?? null);
      }
    }
    load().catch(() => {
      if (active) setLoadFailed(true);
    });
    return () => {
      active = false;
    };
  }, [attempt]);
  const settings = member?.settings;
  const hasAccount = Boolean(
    settings?.bank && settings.account_number && settings.account_holder,
  );
  const ready = Boolean(settings?.nickname && hasAccount);
  const missing = settings?.nickname
    ? t("계좌 정보를", "your bank account")
    : hasAccount
      ? t("닉네임을", "your nickname")
      : t("닉네임과 계좌 정보를", "your nickname and bank account");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !ready || !settings) return;
    if (
      !window.confirm(
        t("판매자 등록을 신청하시겠습니까?", "Submit your seller application?"),
      )
    )
      return;
    const values = new FormData(e.currentTarget);
    const field = (key: string) => String(values.get(key) ?? "").trim();
    setBusy(true);
    setFailed(false);
    try {
      const { error } = await browserClient()
        .from("seller_applications")
        .insert({
          seller_type: type,
          bank_name: settings.bank,
          account_number: settings.account_number,
          account_holder: settings.account_holder,
          company_name: type === "individual" ? null : field("company"),
          representative:
            type === "individual" ? null : field("representative"),
          business_number: type === "individual" ? null : field("registration"),
          terms_version: field("terms"),
        });
      if (error?.code === "23505") {
        setMember(null);
        retry((n) => n + 1);
        return;
      }
      if (error) throw error;
      window.alert(
        t("판매자 등록 신청을 접수했습니다.", "Seller application submitted."),
      );
      setStatus("pending");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="seller-page">
      <h1>{t("판매자 등록", "Seller registration")}</h1>
      {loadFailed ? (
        <div role="alert">
          {t(
            "신청 정보를 불러오지 못했습니다.",
            "Could not load your application.",
          )}{" "}
          <button
            onClick={() => {
              setLoadFailed(false);
              retry((n) => n + 1);
            }}
          >
            {t("다시 불러오기", "Retry")}
          </button>
        </div>
      ) : !member ? (
        <Loading />
      ) : status ? (
        <section role="status">
          <h2>{statuses[status][lang]}</h2>
          {status === "pending" && (
            <p>
              {t(
                "판매자 등록 신청이 접수되었습니다. 이 페이지에서 승인 상태를 확인할 수 있습니다.",
                "Your application has been received. Check its review status here.",
              )}
            </p>
          )}
          <Link href="/seller">
            {t("판매 관리로 이동", "Back to sales management")}
          </Link>
        </section>
      ) : (
        <form onSubmit={submit}>
          <section>
            <h2>{t("회원 정보", "Member information")}</h2>
            <dl>
              {[
                [t("이름", "Name"), member.name],
                [t("인증된 이메일", "Verified email"), member.email],
                [t("휴대폰 번호", "Mobile number"), member.phone],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value || "—"}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h2>{t("정산 정보", "Payout details")}</h2>
            <label>
              {t("정산 주체", "Payout recipient")}
              <Select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="individual">{t("개인", "Individual")}</option>
                <option value="sole_proprietor">
                  {t("개인사업자", "Sole proprietor")}
                </option>
                <option value="company">{t("법인사업자", "Company")}</option>
              </Select>
            </label>
            {type !== "individual" && (
              <>
                <label>
                  {t("상호", "Business name")}
                  <input
                    name="company"
                    required
                    maxLength={100}
                    pattern=".*\S.*"
                  />
                </label>
                <label>
                  {t("대표자명", "Representative name")}
                  <input
                    name="representative"
                    required
                    maxLength={100}
                    pattern=".*\S.*"
                  />
                </label>
                <label>
                  {t("사업자등록번호", "Business registration number")}
                  <input
                    name="registration"
                    required
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    placeholder={t("숫자 10자리", "10 digits")}
                  />
                </label>
              </>
            )}
          </section>
          <section>
            <h2>{t("판매 조건", "Seller conditions")}</h2>
            <p>
              {t(
                "신청 정보는 판매자 심사와 정산 준비에 사용합니다. 판매 수수료와 정산 주기는 확정 후 판매 시작 전에 안내합니다.",
                "Application details are used for seller review and payout setup. Fees and the payout schedule will be provided before sales begin.",
              )}
            </p>
            <label className="seller-consent">
              <input
                name="terms"
                value="application-v1"
                type="checkbox"
                required
              />
              {t(
                "위 신청 조건을 확인하고 판매자 등록을 신청합니다.",
                "I have reviewed these conditions and agree to apply.",
              )}
            </label>
          </section>
          {!ready && (
            <aside className="seller-requirements">
              <FiInfo size={18} aria-hidden="true" />
              <div>
                <p>
                  {t(
                    "판매자 등록을 신청하려면 먼저 " +
                      missing +
                      " 등록해 주세요.",
                    "Before applying, add " + missing + ".",
                  )}
                </p>
                <Link href="/mypage">
                  {t("내 정보로 이동", "Open my information")}{" "}
                  <FiArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </aside>
          )}
          {failed && (
            <p role="alert">
              {t(
                "신청을 저장하지 못했습니다. 입력 내용과 로그인 상태를 확인한 뒤 다시 시도해 주세요.",
                "Could not save your application. Check your details and sign-in status, then try again.",
              )}
            </p>
          )}
          <button className="seller-submit" disabled={busy || !ready}>
            {busy
              ? t("신청 중…", "Submitting…")
              : t("판매자 등록 신청", "Submit seller application")}
          </button>
        </form>
      )}
    </main>
  );
}
