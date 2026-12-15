"use client";
import { useEffect } from "react";
import { useLanguage } from "../language";
import { titles, PolicyLinks, FeeSummary } from "./shared";
export default function Policies() {
  const [lang] = useLanguage();
  useEffect(() => {
    function showSection() {
      const id = window.location.hash.slice(1);
      if (Object.hasOwn(titles, id))
        document.getElementById(id)?.scrollIntoView();
    }
    showSection();
    window.addEventListener("hashchange", showSection);
    return () => window.removeEventListener("hashchange", showSection);
  }, [lang]);
  const t = (ko: string, en: string) => (lang ? en : ko);
  return (
    <main className="policy-page wrap">
      <h1>{t("약관 및 정책", "Terms and policies")}</h1>
      <PolicyLinks />
      <section id="terms">
        <h2>{titles.terms[lang]}</h2>
        <h3>{t("제1조 목적", "1. Purpose")}</h3>
        <p>
          {t(
            "이 약관은 Café Recipe가 제공하는 디지털 레시피 거래 서비스에서 회사와 회원의 권리, 의무 및 책임을 정합니다.",
            "These terms define the rights and responsibilities of Café Recipe and its members on the digital recipe marketplace.",
          )}
        </p>
        <h3>{t("제2조 서비스", "2. Services")}</h3>
        <p>
          {t(
            "회원은 음료와 디저트 레시피를 검색하고 구매한 PDF를 구매목록에서 열람하거나 다운로드할 수 있습니다. 승인된 판매자는 상품을 등록하고 판매 내역과 정산 정보를 관리할 수 있습니다.",
            "Members can browse beverage and dessert recipes and view or download purchased PDFs from Purchases. Approved sellers can list products and manage sales and payout details.",
          )}
        </p>
        <h3>{t("제3조 회원의 의무", "3. Member responsibilities")}</h3>
        <p>
          {t(
            "회원은 정확한 정보를 제공하고 계정을 안전하게 관리해야 합니다. 타인의 계정 도용, 허위 상품 등록, 저작권 침해, 부정 거래 및 서비스 운영을 방해하는 행위를 금지합니다.",
            "Provide accurate information and secure your account. Identity theft, deceptive listings, copyright infringement, fraudulent transactions and disruption of the service are prohibited.",
          )}
        </p>
        <h3>{t("제4조 판매자의 의무", "4. Seller responsibilities")}</h3>
        <p>
          {t(
            "판매자는 판매 권한이 있는 자료만 등록하고 상품 설명과 실제 파일이 일치하도록 관리해야 합니다.",
            "Sellers must have the right to sell their materials and ensure files match their descriptions.",
          )}
        </p>
        <h3>{t("제5조 콘텐츠 이용", "5. Content use")}</h3>
        <p>
          {t("구매자는 아래 ", "The ")}
          <a href="#rights">{titles.rights[lang]}</a>
          {t(
            "에 따라 레시피를 사용할 수 있습니다. 구매해도 저작권은 이전되지 않습니다.",
            " governs use of recipes. A purchase does not transfer copyright.",
          )}
        </p>
        <h3>{t("제6조 회사의 역할", "6. Our role")}</h3>
        <p>
          {t(
            "회사는 판매자와 구매자 간 거래를 중개합니다. 거래에 관한 분쟁이 발생하면 해결에 필요한 조치를 취하고 관계 법령에 따른 책임을 부담합니다.",
            "Café Recipe facilitates transactions, assists with disputes and meets its responsibilities under applicable law.",
          )}
        </p>
      </section>
      <section id="privacy">
        <h2>{titles.privacy[lang]}</h2>
        <h3 id="collection">{titles.collection[lang]}</h3>
        <p>
          {t(
            "회원 식별, 로그인, 계정 관리 및 본인 확인을 위해 이메일, 비밀번호, 이름, 휴대폰 번호를 수집합니다. 이메일 인증 요청 시 인증용 계정이 생성됩니다.",
            "We collect your email, password, name and mobile number for authentication, identity checks and account management. Requesting verification creates a provisional account.",
          )}
        </p>
        <p>
          <strong>
            {t(
              "보유 기간은 회원 탈퇴 시까지입니다.",
              "We retain membership data until account closure.",
            )}
          </strong>{" "}
          {t(
            "수집 및 이용에 동의하지 않을 수 있으나, 동의를 거부하면 회원가입이 어렵습니다.",
            "You may refuse consent. Registration requires these details.",
          )}
        </p>
        <h3>
          {t(
            "서비스 이용 중 처리하는 정보",
            "Data processed when using the service",
          )}
        </h3>
        <ul>
          <li>
            {t(
              "프로필 표시 및 회원 구분을 위해 등록한 닉네임과 프로필 이미지를 사용합니다.",
              "We use your chosen nickname and profile image to identify your profile.",
            )}
          </li>
          <li>
            {t(
              "주문 관리와 구매 내역 제공을 위해 주문 번호, 구매 상품, 결제 금액과 결제 내역을 처리합니다.",
              "We process order IDs, products, amounts and payment records to manage orders and purchases.",
            )}
          </li>
          <li>
            {t(
              "판매자 심사와 정산을 위해 판매자 유형, 상호명, 대표자명, 사업자등록번호와 은행명, 계좌번호, 예금주명을 처리합니다.",
              "Seller review and payouts use seller type, company name, representative, business registration number, bank, account number and account holder.",
            )}
          </li>
          <li>
            {t(
              "접속 기록, IP 주소와 쿠키는 로그인 상태 유지와 부정 이용 방지에 사용됩니다. 브라우저에서 쿠키를 차단하면 로그인이 제한될 수 있습니다.",
              "Logs, IP addresses and cookies support sessions and fraud prevention. Blocking cookies in your browser may prevent sign-in.",
            )}
          </li>
        </ul>
        <h3>{t("보관 및 파기", "Retention and deletion")}</h3>
        <p>
          {t(
            "처리 목적을 달성한 정보는 지체 없이 파기합니다. 법령상 보관이 필요한 기록은 별도로 보관하며, 계약 및 청약철회 기록과 결제 및 공급 기록은 5년, 소비자 불만 및 분쟁 처리 기록은 3년간 보관합니다.",
            "We delete data when no longer needed. Where legally required, we retain contract, withdrawal, payment and supply records separately for five years and consumer complaint and dispute records for three years.",
          )}
        </p>
        <h3>{t("처리 위탁 및 외부 서비스", "Service providers")}</h3>
        <p>
          {t(
            "회원 인증과 데이터 및 파일 저장에는 Supabase, 서비스 호스팅에는 Vercel, 결제 처리에는 토스페이먼츠를 이용합니다.",
            "We use Supabase for authentication and storage, Vercel for hosting and Toss Payments for payment processing.",
          )}
        </p>
        <h3>{t("회원의 권리와 문의", "Your rights and requests")}</h3>
        <p>
          {t(
            "마이페이지에서 정보를 열람하거나 수정하고 탈퇴를 신청할 수 있습니다. 개인정보 열람, 정정, 삭제 및 처리 정지를 요청할 수 있습니다.",
            "View and edit your information or request account closure in My page. You can request access, corrections, deletion or restriction of processing.",
          )}
        </p>
      </section>
      <section id="seller">
        <h2>{titles.seller[lang]}</h2>
        <p>
          {t(
            "판매자 등록 승인 후 상품을 판매할 수 있습니다. 판매자는 회원 정보와 사업자 및 정산 정보를 정확하게 유지하고 변경 시 마이페이지에서 수정해야 합니다.",
            "You may sell after approval. Keep your membership, business and payout information up to date in My page.",
          )}
        </p>
        <p>
          {t(
            "판매자는 가격, 구성, 제공 파일과 이용 범위를 정확히 안내하고, 파일 오류나 권리 침해 신고가 접수되면 사실 확인과 문제 해결에 협조해야 합니다.",
            "Accurately describe pricing, contents, files and usage rights. Help investigate and resolve file errors and rights complaints.",
          )}
        </p>
      </section>
      <section id="fees">
        <h2>{titles.fees[lang]}</h2>
        <FeeSummary />
        <p>
          {t(
            "상품 등록은 무료입니다. 판매 수수료는 최종 결제 금액 기준이며 결제 대행 수수료와 부가가치세를 포함합니다. 취소되거나 환불된 거래는 정산에서 제외됩니다.",
            "Listing is free. The fee is based on the final payment and includes processing charges and VAT. Reversed transactions are excluded from payouts.",
          )}
        </p>
        <p>
          {t(
            "전월 판매분을 등록한 계좌에 지급합니다. 지급일이 공휴일이면 다음 영업일에 지급하며 정산액이 10,000원 미만이면 다음 달로 이월합니다.",
            "We pay the previous month's earnings to your registered account. Payouts on public holidays move to the next business day. Balances below KRW 10,000 roll over to the next month.",
          )}
        </p>
        <p>
          <strong>{t("정산 예시", "Example")}</strong> ·{" "}
          {t(
            "30,000원 판매 시 수수료 3,000원을 제외한 예상 정산액은 27,000원입니다. 판매자 유형에 따라 세금 등이 추가 공제될 수 있습니다.",
            "A KRW 30,000 sale less a KRW 3,000 fee yields KRW 27,000 before any applicable tax deductions.",
          )}
        </p>
      </section>
      <section id="rights">
        <h2>{titles.rights[lang]}</h2>
        <p>
          {t(
            "레시피 자료의 저작권은 권리자에게 있습니다. 판매자는 PDF, 사진 및 영상에 대한 판매 권한을 보유하고 구매자에게 다음 이용 범위를 허용해야 합니다.",
            "Copyright stays with the rights holder. Sellers must hold the necessary rights to PDFs, photos and videos and permit the following uses.",
          )}
        </p>
        <h3>{t("허용되는 이용", "Permitted use")}</h3>
        <p>
          {t(
            "구매자는 개인적으로 레시피를 사용하거나 직접 운영하는 매장에서 레시피를 활용한 메뉴를 제조하고 판매할 수 있습니다.",
            "Buyers may prepare recipes for personal use or make and sell menu items in cafés they operate.",
          )}
        </p>
        <h3>{t("제한되는 이용", "Restricted use")}</h3>
        <p>
          {t(
            "권리자의 별도 허락 없이 원본이나 편집본을 복제해 공유·배포·재판매하거나, 온라인에 원문을 게시하거나, 유료 교육 자료로 사용할 수 없습니다.",
            "Without permission, do not share, distribute or resell originals or edited copies, publish the material online or use it in paid training.",
          )}
        </p>
      </section>
    </main>
  );
}
