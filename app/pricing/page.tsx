import StrategyPrice from '@/app/_components/StrategyPrice';
import ServiceShelf from '@/app/_components/ServiceShelf';
import Link from 'next/link';
import { CAT_INFO, type CatKey } from '@/lib/report-categories';
import { purchaseGuide } from '@/lib/purchase-guide';
import { productPageByKey } from '@/lib/product-pages';
import { PRICE_BALJU_PASS, PRICE_MYEONGDANG_TOP, won } from '@/lib/constants';
import { bizFooterLine } from '@/lib/bizinfo';
import { CARD_START } from '@/lib/nav';
import { ogCard } from '@/lib/og';
import SiteTop from '@/app/_components/SiteTop';
import HelpNav from '@/app/_components/HelpNav';
import '../contact/support.css';
import '../faq/help.css';
import './pricing.css';

export const metadata = {
  title: '이용안내·요금 · 무료 시작부터 리포트 다시 보기까지',
  description: '고민 선택과 생년월일 입력부터 무료 결과 확인, 선택 구매, 결제한 사주 다시 보기까지 안내합니다. 상품별 요금과 무료·유료 범위도 확인하세요.',
  alternates: { canonical: '/pricing' },
  openGraph: { url: 'https://nakchalsaju.com/pricing', type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard({ seal: '案', k: '처음 이용 가이드', t: '이용안내 · 요금', s: '무료 시작부터 결제한 사주 다시 보기까지' }) },
};

type PriceKey = CatKey | 'pass' | 'top1';
const GROUPS: {key:string; title:string; sub:string; items:PriceKey[]; compare?:string}[] = [
  { key:'owner', title:'대표와 동업자', sub:'네 가지 운 · 10년 재물운 · 동업자', items:['daepyo','decade','duo'], compare:'대표 사주와 10년 재물운은 처음 3년이 겹칩니다. 두 사람의 사주를 나란히 보려면 동업자 심층 궁합을 고르세요.' },
  { key:'deep', title:'신년과 연간 계획', sub:'2027년 고정판 · 지금부터 1년 · 종합', items:['newyear','annual','strategy'], compare:'양력 2027년을 보고 싶다면 신년 사업운을, 지금부터 열두 달의 거래 사례와 질문 48개를 원한다면 연간 사업운 분석을 고르세요. 일부 기간이 겹칠 수 있습니다.' },
  { key:'people', title:'동업과 협정', sub:'동업자나 협정 회사와의 궁합', items:['gunghap'] },
  { key:'company', title:'일정과 회사', sub:'이달 계약운 · 연간 일정 · 회사 대운과 자리', items:['calendar','calendar_year','daeun','ijeon'] },
  { key:'date', title:'입찰과 발주처', sub:'투찰 택일 · 날짜 비교 · 발주처 한 곳', items:['sajeong','bigyo','balju'] },
  { key:'pass', title:'발주처 전용 패스', sub:'목록의 발주처 전체 상세 풀이', items:['pass'] },
  { key:'spot', title:'개운 명당', sub:'나에게 맞는 2027년 최고의 자리', items:['top1'] },
];

function PriceRow({item}:{item:PriceKey}) {
  if (item === 'top1') return <div className="guide-price-row">
    <dt>개운 명당 1위 열람권</dt>
    <dd className="guide-price">{won(PRICE_MYEONGDANG_TOP)}<span className="guide-price-meta">1회 결제</span></dd>
    <dd className="guide-desc">
      내 사주와 소원에 맞춰 뽑은 명당 세 곳 중 1위와 2027년 열두 달의 방문일을 엽니다. 소원 여덟 가지에 모두 적용되고, 2위와 3위는 무료예요. 생년월일 한 명분이라 다른 사주는 따로 결제합니다.
      <div className="guide-price-links"><Link href="/myeongdang">개운 명당 보기</Link></div>
    </dd>
  </div>;
  const page = item === 'pass' ? null : productPageByKey(item);
  const {name,price} = item === 'pass' ? {name:'발주처 프리미엄 패스',price:PRICE_BALJU_PASS} : CAT_INFO[item];
  const desc = item === 'pass' ? '목록에 있는 여러 발주처의 상세 풀이를 한 곳씩 볼 수 있습니다. 한 곳 요금은 추가로 내지 않아요.' : purchaseGuide[item].benefit;
  const href = page ? '/product/'+page.slug : item === 'pass' ? '/balju' : '/taekil';
  const label = item === 'pass' ? '발주처 목록 보기' : item === 'bigyo' ? '날짜 고르기' : '무료·유료 범위';
  return <div className="guide-price-row">
    <dt>{name}</dt>
    <dd className="guide-price">{won(price)}<span className="guide-price-meta">1회 결제</span></dd>
    <dd className="guide-desc">
      {desc}
      {item === 'strategy' && <><StrategyPrice /><p>10년 재물운과 2027년 신년 사업운은 별도예요.</p></>}
      {item === 'decade' && <p>성별이 필요해요. 입춘 기준 올해의 재물운은 무료입니다. 홈에서 본 8년 요약보다 한 해씩 자세히 풀어요.</p>}
      {item === 'newyear' && <p>내 사주로 보는 양력 2027년 1~2월은 무료입니다. <Link href="/fortune/2027#my-fortune">일간별 공통 운세는 12월까지 무료 →</Link></p>}
      <div className="guide-price-links">
        <Link href={href} aria-label={name+' '+label}>{label} →</Link>
        {page && <Link href={`/samples?product=${page.slug}#sample-report`} aria-label={name+' 내용 예시 보기'}>내용 예시 →</Link>}
      </div>
    </dd>
  </div>;
}

export default function Pricing() {
  return <div className="app"><SiteTop /><main className="support-page help-page pricing-page" id="main-content" tabIndex={-1}>
    <div id="help-top" />
    <HelpNav current="/pricing" />
    <span className="help-eyebrow">처음 이용 가이드</span>
    <h1>무료로 시작하고,<br />필요한 풀이만 선택하세요</h1>
    <p className="support-lead">홈에서 지금 내 상황에 맞는 고민을 누르세요. 일곱 가지 기본 풀이는 회원가입과 결제 없이 모두 읽을 수 있어요.</p>
    <Link className="guide-start" href={CARD_START.href}>{CARD_START.label} →</Link>
    <nav className="help-jumps" aria-label="이용안내 바로가기"><a href="#steps">이용 순서</a><a href="#free-paid">무료·유료 차이</a><a href="#prices">상품별 요금</a><a href="#prices-deep">종합 가격과 차감 조건</a><a href="#reopen">구매 후 다시 보기</a><a href="#help">문의·환불</a></nav>

    <ServiceShelf />
    <section className="support-card" id="steps" aria-labelledby="steps-title">
      <h2 id="steps-title">처음이라면 이 순서대로</h2>
      <p className="support-caption">홈에서 내 사주를 처음 보는 순서예요.</p>
      <ol className="guide-steps">
        <li><h3>지금 내 고민 고르기</h3><p>가장 마음에 걸리는 고민 하나를 누르고 예비창업자와 현직 대표 중 하나를 고르세요.</p></li>
        <li><h3>생년월일로 기본 풀이 보기</h3><p>양력·음력과 생년월일을 확인하세요. 태어난 시간은 몰라도 괜찮아요. ‘무료 풀이 보기’를 누른 뒤 ‘다른 고민 보기’에서 나머지 여섯 가지도 무료로 읽을 수 있어요.</p></li>
        <li><h3>더 보고 싶을 때만 구매</h3><p>무료 내용을 읽은 뒤 상품·대상·가격을 확인하세요. 구매자 성함과 휴대폰 번호를 입력하고 카드 결제를 완료하면 구매한 풀이가 열립니다.</p></li>
        <li><h3>다음에는 보관함에서 다시 보기</h3><p>같은 기기에서는 보관함을 확인하세요. 다른 기기이거나 기록이 안 보이면 결제할 때 입력한 구매자 정보로 다시 찾을 수 있습니다.</p></li>
      </ol>
      <p className="guide-note">휴대폰 번호는 결제한 사주를 다시 찾는 데 쓰입니다. 사주 대상자와 구매자가 다르면, 결제할 때 입력한 <b>구매자의 성함과 번호</b>를 기억해주세요.</p>
    </section>

    <section className="support-card" id="free-paid" aria-labelledby="free-paid-title">
      <h2 id="free-paid-title">무료와 유료, 무엇이 다른가요?</h2>
      <p>대표 사주는 한 분의 사주를 봐요. 일곱 고민과 네 주제가 한 권에 들어 있어 질문마다 다시 결제할 필요가 없습니다.</p>
      <div className="guide-compare">
        <article><span className="guide-label">결제 없이 확인</span><h3>무료 기본 풀이</h3><ul><li>나의 대표 유형과 오행 분포</li><li>일곱 고민의 기본 풀이</li><li>나와 닮은 사업가와 비교</li><li>앞으로 8년의 사업운 요약과 성별 선택 시 대운표</li></ul></article>
        <article><span className="guide-label">대표 사주 · {won(CAT_INFO.daepyo.price)}</span><h3>상세 리포트 한 건</h3><ul>{CAT_INFO.daepyo.gives.map(x => <li key={x}>{x}</li>)}</ul><p className="support-caption">네 주제 포함 · 1회 결제 · 부가세 포함</p></article>
      </div>
      <p className="support-inline"><Link href="/product/daepyo#owner-topics">내 고민에 맞는 대표 사주 예시 고르기 →</Link></p>
      <p className="support-caption">명리 기반 참고·오락용 정보입니다. 실제 사정률·낙찰 확률을 예측하거나 낙찰을 보장하지 않으며, 투찰금액 산정 근거로 사용할 수 없습니다.</p>
    </section>

    <section className="support-card" id="prices" aria-labelledby="prices-title">
      <h2 id="prices-title">상품별 요금과 구매 범위</h2>
      <p>표시 가격은 <b>부가세 포함</b>입니다. 자동 갱신은 없어요. 종합 사업가 사주는 이미 산 구성 상품의 금액을 확인해 빼 드려요.</p>
      <p className="support-caption">리포트는 구매 화면에 표시된 대상과 상품에 적용됩니다. 한 상품을 샀다고 다른 상품이나 새로 만든 리포트가 모두 열리지는 않습니다. 발주처 패스는 아래 안내 범위에 적용됩니다.</p>
      <nav className="guide-groups" aria-label="상황별 상품">{GROUPS.map(g => <a key={g.key} href={`#prices-${g.key}`}><b>{g.title}</b><span>{g.sub}</span></a>)}</nav>
      {GROUPS.map(g => (
        <div key={g.key} id={`prices-${g.key}`} className="guide-group">
          {g.key === 'people' && <div id="single-products" className="single-products">동업과 협정, 일정과 회사, 입찰과 발주처는 상품 한 건에 {won(CAT_INFO.gunghap.price)}입니다. 발주처 전체 패스는 별도입니다.</div>}
          <h3>{g.title}</h3>
          {g.compare && <p>{g.compare} <Link href={g.key==='deep'?'/samples?product=newyear&compare=annual#compare-report':'/samples?product=daepyo&compare=decade#compare-report'}>두 상품 비교 →</Link></p>}
          <dl className="guide-price-list">{g.items.map(item => <PriceRow key={item} item={item} />)}</dl>
        </div>
      ))}
      <p className="support-caption">신용·체크카드(NHN KCP)로 결제합니다. 결제 전 구매 화면에서 상품명·대상·최종 금액과 <Link href="/refund">환불 기준</Link>을 확인해주세요.</p>
      <Link href="/samples">리포트 예시 먼저 보기 →</Link>
    </section>

    <section className="support-card" id="reopen" aria-labelledby="reopen-title">
      <h2 id="reopen-title">구매한 리포트, 다시 결제하지 마세요</h2>
      <div className="support-quick"><Link href="/vault"><b>같은 기기에서 다시 보기 →</b><span>내 사주 보관함에서 원하는 결과 열기</span></Link><Link href="/find"><b>다른 기기·기록이 없을 때 →</b><span>결제할 때 입력한 성함과 휴대폰 번호로 찾기</span></Link></div>
      <p>보관함은 기기와 브라우저에 따라 목록이 다를 수 있습니다. 구매 기록 찾기는 구매한 리포트와 패스를 다시 여는 기능이며, 다른 기기의 무료 결과를 옮기지는 않습니다.</p>
      <p className="guide-note">결제했는데 잠겨 있거나 결제 완료 여부가 불확실하면, <Link href="/find">구매 기록부터 확인</Link>해주세요. 해결되지 않으면 <Link href="/contact?topic=pay#write">결제·열람 문제 문의</Link>로 알려주세요.</p>
    </section>

    <section className="support-card help-ending" id="help" aria-labelledby="help-title">
      <h2 id="help-title">이용 중 막히면 여기서 확인하세요</h2>
      <p>입력 방법과 결제·열람 문제는 자주 묻는 질문에서 확인할 수 있습니다. 환불을 원하면 상황별 기준과 요청 순서를 먼저 살펴보세요.</p>
      <div className="guide-reopen-links"><Link href="/faq">자주 묻는 질문 →</Link><Link href="/refund">환불 안내·요청 방법 →</Link><Link href="/contact">문의하기 →</Link></div>
      <p className="support-caption">문의는 이메일로 받습니다. 문의 화면에서 내용만 작성하면 접수되지 않으며, 메일 앱에서 직접 보내야 합니다.</p>
    </section>
    <p className="support-fine">{bizFooterLine()}</p><p className="support-fine"><Link href="/terms">이용약관</Link> · <Link href="/privacy">개인정보처리방침</Link></p>
  </main></div>;
}
