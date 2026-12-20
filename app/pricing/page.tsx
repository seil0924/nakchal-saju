import ServiceShelf from '@/app/_components/ServiceShelf';
import Link from 'next/link';
import { CAT_INFO } from '@/lib/report-categories';
import { PRODUCT_PAGES } from '@/lib/product-pages';
import { PRICE_BALJU_PASS, won } from '@/lib/constants';
import { bizFooterLine } from '@/lib/bizinfo';
import { CARD_START } from '@/lib/nav';
import { ogCard } from '@/lib/og';
import SiteTop from '@/app/_components/SiteTop';
import HelpNav from '@/app/_components/HelpNav';
import '../contact/support.css';
import '../faq/help.css';

export const metadata = {
  title: '이용안내·요금: 무료 시작부터 리포트 다시 보기까지',
  description: '생년월일 입력, 무료 결과 확인, 선택 구매, 결제한 사주 다시 보기까지 순서대로 안내합니다. 상품별 요금과 무료·유료 범위도 확인하세요.',
  alternates: { canonical: '/pricing' },
  openGraph: { url: 'https://nakchalsaju.com/pricing', type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard({ seal: '案', k: '처음 이용 가이드', t: '이용안내 · 요금', s: '무료 시작부터 결제한 사주 다시 보기까지' }) },
};

const GROUPS = [
  { key: 'owner', title: '대표 사주', sub: '대표 한 명의 네 가지 운과 확장 풀이', names: ['대표 사주'] },
  { key:'deep',title:'심층 풀이 · 두 사람과 연간 계획',sub:'기존 상품과 겹치는 내용은 구매 전에 확인하세요',names:[CAT_INFO.duo.name,CAT_INFO.annual.name,CAT_INFO.strategy.name] },
  { key: 'people', title: '개별 풀이 · 동업과 협정', sub: '상대방 정보까지 넣는 궁합', names: ['협정·궁합 사주'] },
  { key: 'company', title: '개별 풀이 · 회사와 일정', sub: '캘린더, 회사 대운, 자리 사주', names: ['사업운 캘린더 · 이달', '사업운 캘린더 · 연간', '회사 대운', '자리 사주'] },
  { key: 'date', title: '개별 풀이 · 입찰과 발주처', sub: '투찰 택일, 후보 날짜, 발주처 한 곳', names: ['투찰 택일 사주', '후보 날짜 비교', '발주처 사주'] },
  { key: 'pass', title: '발주처 전용 패스', sub: '목록의 발주처 전체 상세 풀이', names: ['발주처 프리미엄 패스'] },
];

const PRODUCTS = [
  { name:CAT_INFO.duo.name, price:CAT_INFO.duo.price, href:'/product/duo',desc:'동업자 한 명과 이익 배분, 역할 교대, 3년 흐름을 비교합니다. 회사 협정 제외.'},
  { name:CAT_INFO.annual.name,price:CAT_INFO.annual.price,href:'/product/annual',desc:'거래 사례 12개와 네 가지 운세 질문 48개를 읽고, 석 달마다 사업을 늘리거나 멈출 기준을 짚습니다.'},
  { name:CAT_INFO.strategy.name,price:CAT_INFO.strategy.price,href:'/product/strategy',desc:'대표 사주, 동업자 심층 궁합, 연간 사업운 분석에 90일 실행안과 자금 계산표를 더합니다. 동업자 필수 · 기존 구매 차감 없음.'},
  { name: '투찰 택일 사주', price: CAT_INFO.sajeong.price, href: '/product/taekil', desc: '무료 7일에 나머지 23일을 더한 30일 전체 명리 흐름, 길일 날짜와 길일별 시진(시간대).' },
  { name: '대표 사주', price: CAT_INFO.daepyo.price, href: '/product/daepyo', desc: '사업운·금전운·계약운·동업운부터 닮은 사업가와 3년 흐름까지 여덟 장의 풀이와 PDF를 제공합니다.' },
  { name: '발주처 사주', price: CAT_INFO.balju.price, href: '/reading?cat=balju', desc: '선택한 한 곳의 궁합에 맞춘 가상 거래 한 건, 금액 계산, 확인할 서류와 질문, 두 해의 흐름을 읽어요.' },
  { name: '발주처 프리미엄 패스', price: PRICE_BALJU_PASS, href: '/balju', desc: '여러 곳을 비교할 때 선택하세요. 목록에서 발주처를 한 곳씩 골라 같은 구성의 상세 풀이를 볼 수 있어요. 한 곳 요금을 추가로 내지 않습니다.' },
  { name: '협정·궁합 사주', price: CAT_INFO.gunghap.price, href: '/product/gunghap', desc: '동업·협정 상대와의 성향, 지분·역할·결정권을 나눌 때 참고할 풀이.' },
  { name: '후보 날짜 비교', price: CAT_INFO.bigyo.price, href: '/taekil', desc: '택일 화면에서 고른 날짜 2~3개의 비교 순위와 근거, 날짜별 참고 시간대.' },
  { name: '자리 사주', price: CAT_INFO.ijeon.price, href: '/product/jari', desc: '사무실 이전 방위·거리, 문·책상 배치와 앞으로 석 달의 이사 날짜·시간대 풀이.' },
  { name: '회사 대운', price: CAT_INFO.daeun.price, href: '/product/daeun', desc: '회사 설립일로 보는 성향, 10년 단위의 큰 흐름과 연도별 풀이.' },
  { name: '사업운 캘린더 · 이달', price: CAT_INFO.calendar.price, href: '/product/calendar', desc: '오늘부터 30일간 계약·채용·발표 등 용도별로 참고할 날짜와 주차별 흐름.' },
  { name: '사업운 캘린더 · 연간', price: CAT_INFO.calendar_year.price, href: '/product/calendar-year', desc: '이달과 다음 달은 무료입니다. 이후 10개월의 월별 일정과 세 달씩 나눈 네 구간의 조언을 이어 봅니다.' },
];

export default function Pricing() {
  return <div className="app"><SiteTop /><main className="support-page help-page" id="help-top">
    <HelpNav current="/pricing" />
    <span className="help-eyebrow">처음 이용 가이드</span>
    <h1>무료로 시작하고,<br />필요한 풀이만 선택하세요</h1>
    <p className="support-lead">생년월일로 사업운·금전운·계약운·동업운을 먼저 확인하세요. 회원가입 없이 이용하며, 상세 풀이는 내용을 살펴본 뒤 구매할 수 있습니다.</p>
    <Link className="guide-start" href={CARD_START.href}>{CARD_START.label} →</Link>
    <nav className="help-jumps" aria-label="이용안내 바로가기"><a href="#steps">이용 순서</a><a href="#free-paid">무료·유료 차이</a><a href="#prices">상품별 요금</a><a href="#reopen">구매 후 다시 보기</a><a href="#help">문의·환불</a></nav>

    <ServiceShelf />
    <section className="support-card" id="steps" aria-labelledby="steps-title">
      <h2 id="steps-title">처음이라면 이 순서대로</h2>
      <p className="support-caption">‘내 사주 무료로 보기’를 기준으로 안내합니다.</p>
      <ol className="guide-steps">
        <li><h3>생년월일 입력</h3><p>양력·음력을 먼저 고르고 날짜를 입력하세요. 태어난 시간을 모르면 추가하지 않고 진행할 수 있습니다. 회사·궁합 서비스는 추가 정보가 필요할 수 있습니다.</p></li>
        <li><h3>무료 결과 보기</h3><p>‘무료 풀이 보기’를 누른 뒤 궁금한 주제를 골라 읽으세요. 더 보고 싶다면 대표 사주에서 내 풀이 일부를 미리 확인할 수 있어요.</p></li>
        <li><h3>더 보고 싶을 때만 구매</h3><p>무료 내용을 읽은 뒤 상품·대상·가격을 확인하세요. 구매자 성함과 휴대폰 번호를 입력하고 카드 결제를 완료하면 구매한 풀이가 열립니다.</p></li>
        <li><h3>다음에는 보관함에서 다시 보기</h3><p>같은 기기에서는 보관함을 확인하세요. 다른 기기이거나 기록이 안 보이면 결제할 때 입력한 구매자 정보로 다시 찾을 수 있습니다.</p></li>
      </ol>
      <p className="guide-note">휴대폰 번호는 결제한 사주를 다시 찾는 데 쓰입니다. 사주 대상자와 구매자가 다르면, 결제할 때 입력한 <b>구매자의 성함과 번호</b>를 기억해주세요.</p>
    </section>

    <section className="support-card" id="free-paid" aria-labelledby="free-paid-title">
      <h2 id="free-paid-title">무료와 유료, 무엇이 다른가요?</h2>
      <p>대표 사주를 예로 들면 아래와 같아요. 회사 설립일이나 동업 상대의 정보까지 넣는 풀이는 별도 상품입니다.</p>
      <div className="guide-compare">
        <article><span className="guide-label">결제 없이 확인</span><h3>무료 기본 풀이</h3><ul><li>나의 대표 유형과 오행 분포</li><li>사업·금전·계약·동업 기본 풀이</li><li>나와 닮은 사업가와 비교</li><li>연도별 흐름과 개인 대운(성별 선택 시)</li></ul></article>
        <article><span className="guide-label">대표 사주 · {won(CAT_INFO.daepyo.price)}</span><h3>상세 리포트 한 건</h3><ul>{CAT_INFO.daepyo.gives.slice(0,4).map(x => <li key={x}>{x}</li>)}</ul><p className="support-caption">네 주제 포함 · 1회 결제 · 부가세 포함</p></article>
      </div>
      <p className="support-inline"><Link href="/product/daepyo#owner-topics">내 고민에 맞는 대표 사주 예시 고르기 →</Link></p>
      <p className="support-caption">명리 기반 참고·오락용 정보입니다. 실제 사정률·낙찰 확률을 예측하거나 낙찰을 보장하지 않으며, 투찰금액 산정 근거로 사용할 수 없습니다.</p>
    </section>

    <section className="support-card" id="prices" aria-labelledby="prices-title">
      <h2 id="prices-title">상품별 요금과 구매 범위</h2>
      <p>모든 표시 금액은 <b>부가세 포함 최종 금액</b>입니다. 정기 구독이나 자동 갱신 없이 한 번 결제합니다.</p>
      <p className="support-caption">리포트는 구매 화면에 표시된 대상과 상품에 적용됩니다. 한 상품을 샀다고 다른 상품이나 새로 만든 리포트가 모두 열리지는 않습니다. 발주처 패스는 아래 안내 범위에 적용됩니다.</p>
      <nav className="guide-groups" aria-label="상황별 상품">{GROUPS.map(g => <a key={g.key} href={`#prices-${g.key}`}><b>{g.title}</b><span>{g.sub}</span></a>)}</nav>
      {GROUPS.map(g => (
        <div key={g.key} id={`prices-${g.key}`} className="guide-group">
          {g.key === 'people' && <div id="single-products" className="single-products">아래 개별 풀이는 선택한 상품 한 건당 {won(CAT_INFO.gunghap.price)}입니다.</div>}
          <h3>{g.title}</h3>
          <dl className="guide-price-list">{PRODUCTS.filter(p => g.names.includes(p.name)).map(p => {
            const sample = PRODUCT_PAGES.find(item => `/product/${item.slug}` === p.href || item.href === p.href);
            return <div className="guide-price-row" key={p.name}><dt>{p.name}</dt><dd className="guide-price">{won(p.price)}<span className="guide-price-meta">1회 결제</span></dd><dd className="guide-desc">{p.desc}<Link href={p.href}>{p.name === '후보 날짜 비교' ? '날짜 고르기' : '내용 살펴보기'} →</Link>{sample && <Link href={`/samples?product=${sample.slug}#sample-report`} aria-label={`${p.name} 내용 예시 보기`}>내용 예시 →</Link>}</dd></div>;
          })}</dl>
        </div>
      ))}
      <p className="support-caption">결제수단: 신용·체크카드(NHN KCP). 결제 전 구매 화면에서 상품명·대상·최종 금액과 <Link href="/refund">환불 기준</Link>을 확인해주세요.</p>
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
