import StrategyPrice from '@/app/_components/StrategyPrice';
import TopicPanels from '../product/TopicPanels';
import GuideDetails from './GuideDetails';
import { listings, soloStart, partnerStart, type ListingKey } from '@/lib/offer-menu';
import ReportCover from '@/app/_components/ReportCover';
import Link from 'next/link';
import { CAT_INFO } from '@/lib/report-categories';
import { productPageByKey } from '@/lib/product-pages';
import { won } from '@/lib/constants';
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

const GROUPS: {key:string; title:string; intro:string; items:ListingKey[]}[] = [
  {key:'owner',title:'나와 회사',intro:'나의 긴 흐름, 한 해의 계획, 회사의 성장 중 무엇이 궁금하세요?',items:['daepyo','annual','daeun']},
  {key:'deep',title:'대표 세트',intro:'대표 사주 10년과 한 해 사업운이 모두 필요할 때 하나만 고르세요. 결제 전 성별을 확인해요.',items:['solo','strategy']},
  {key:'company',title:'날짜와 장소',intro:'일을 진행할 날짜, 일하는 공간, 소원을 빌러 갈 곳을 따로 살펴요.',items:['calendar','ijeon','top1']},
  {key:'date',title:'궁합과 거래',intro:'발주처는 몇 곳을 볼지, 동업은 얼마나 자세히 볼지 고르세요.',items:['balju','pass','gunghap','duo']},
];

function PriceRow({item}:{item:ListingKey}) {
  const key=item==='solo'?'strategy':item==='pass'?'balju':item;
  const page = key==='top1' ? null : productPageByKey(key);
  const {name,price,detail}=listings[item];
  const href=item==='solo'?soloStart:item==='strategy'?partnerStart:item==='pass'?'/balju':page?'/product/'+page.slug:'/myeongdang';
  const label=item==='top1'?'개운 명당 보기':item==='pass'?'발주처 목록 보기':key==='strategy'?'무료 풀이 시작':'무료·유료 범위';
  const anchor=item==='top1'?'prices-spot':item==='gunghap'?'prices-people':item==='pass'?'prices-pass':undefined;
  return <div className="guide-price-row" id={anchor}>
    <dt>{name}</dt><dd className="guide-price">{won(price)}</dd>
    <dd className="guide-desc"><ReportCover item={key}/>
      {detail}
      {item==='duo'&&<p>같은 두 사람이 기본 {won(listings.gunghap.price)}을 결제했다면 추가 {won(price-listings.gunghap.price)}입니다.</p>}
      {item==='pass'&&<p>서로 다른 발주처를 {Math.ceil(price/listings.balju.price)}곳 이상 보려면 전체가 저렴해요.</p>}
      <div className="guide-price-links">
        <Link href={href} aria-label={name+' '+label}>{label} →</Link>
        {key==='strategy' ? <Link href="/product/strategy">두 세트 비교 →</Link> : page && <Link href={`/samples?product=${page.slug}#sample-report`} aria-label={name+' 내용 예시 보기'}>내용 예시 →</Link>}
      </div>
    </dd>
  </div>;
}

export default function Pricing() {
  return <div className="app"><SiteTop /><main className="support-page help-page pricing-page" id="main-content" tabIndex={-1}>
    <div id="help-top" />
    <GuideDetails />
    <h1 id="paid-services">유료 풀이 가격표</h1>
    <p className="support-lead">고민별 풀이 8가지와 대표 세트 중에서 골라보세요. 금액은 부가세 포함이며 한 번 결제하면 자동 갱신되지 않아요.</p>
    <section id="prices" aria-label="상품별 요금과 구매 범위">
      <TopicPanels label="상품 종류" panels={GROUPS.map(g=>({
        id:'prices-'+g.key,label:g.title,content:<div className="guide-group">
          <p>{g.intro}</p>
          <dl className="guide-price-list" id={g.key==='owner'?'single-products':undefined}>{g.items.map(item=><PriceRow key={item} item={item} />)}</dl>
          {g.key==='deep'&&<StrategyPrice />}
        </div>
      }))}/>
      <p className="support-caption">상품 소개와 예시는 무료입니다. 결제는 대상과 최종 금액을 확인한 뒤 신용·체크카드로 진행합니다.</p>
      <div className="guide-reopen-links"><Link href="/vault">내 사주 보관함</Link><Link href="/find">구매 기록 찾기</Link></div>
    </section>
    <details className="support-card" id="steps">
      <summary id="steps-title">처음이라면 이 순서대로</summary>
      <p>홈에서 지금 내 상황에 맞는 고민을 누르세요.</p>
      <Link className="guide-start" href={CARD_START.href}>{CARD_START.label} →</Link>
      <ol className="guide-steps">
        <li><h3>지금 내 고민 고르기</h3><p>가장 마음에 걸리는 고민 하나를 누르고 예비창업자와 현직 대표 중 하나를 고르세요.</p></li>
        <li><h3>생년월일로 기본 풀이 보기</h3><p>양력·음력과 생년월일을 확인하세요. 태어난 시간은 몰라도 괜찮아요. ‘무료 풀이 보기’를 누른 뒤 ‘다른 고민 보기’에서 나머지 여섯 가지도 무료로 읽을 수 있어요.</p></li>
        <li><h3>더 보고 싶을 때만 구매</h3><p>무료 내용을 읽은 뒤 상품·대상·가격을 확인하세요. 구매자 성함과 휴대폰 번호를 입력하고 카드 결제를 완료하면 구매한 풀이가 열립니다.</p></li>
        <li><h3>다음에는 보관함에서 다시 보기</h3><p>같은 기기에서는 보관함을 확인하세요. 다른 기기이거나 기록이 안 보이면 결제할 때 입력한 구매자 정보로 다시 찾을 수 있습니다.</p></li>
      </ol>
      <p className="guide-note">휴대폰 번호는 결제한 사주를 다시 찾는 데 쓰입니다. 사주 대상자와 구매자가 다르면, 결제할 때 입력한 <b>구매자의 성함과 번호</b>를 기억해주세요.</p>
    </details>

    <details className="support-card" id="free-paid">
      <summary id="free-paid-title">무료와 유료, 무엇이 다른가요?</summary>
      <p>대표 사주 10년은 한 분의 일곱 고민과 네 주제, 10년의 흐름을 한 권에 담아요. 질문마다 다시 결제할 필요가 없습니다. 대운 계산을 위해 결제 전에 성별을 선택하세요.</p>
      <div className="guide-compare">
        <article><span className="guide-label">결제 없이 확인</span><h3>무료 기본 풀이</h3><ul><li>나의 대표 유형과 오행 분포</li><li>일곱 고민의 기본 풀이</li><li>나와 닮은 사업가와 비교</li><li>앞으로 8년의 사업운 요약과 성별 선택 시 대운표</li></ul></article>
        <article><span className="guide-label">대표 사주 10년 · {won(CAT_INFO.daepyo.price)}</span><h3>상세 리포트 한 건</h3><ul>{CAT_INFO.daepyo.gives.map(x => <li key={x}>{x}</li>)}</ul><p className="support-caption">네 주제 포함 · 1회 결제 · 부가세 포함</p></article>
      </div>
      <p className="support-inline"><Link href="/product/daepyo#owner-topics">내 고민에 맞는 대표 사주 예시 고르기 →</Link></p>
      <p className="support-caption">명리 기반 참고·오락용 정보입니다. 실제 사정률·낙찰 확률을 예측하거나 낙찰을 보장하지 않으며, 투찰금액 산정 근거로 사용할 수 없습니다.</p>
    </details>

    <details className="support-card" id="reopen">
      <summary id="reopen-title">구매한 리포트, 다시 결제하지 마세요</summary>
      <div className="support-quick"><Link href="/vault"><b>같은 기기에서 다시 보기 →</b><span>내 사주 보관함에서 원하는 결과 열기</span></Link><Link href="/find"><b>다른 기기·기록이 없을 때 →</b><span>결제할 때 입력한 성함과 휴대폰 번호로 찾기</span></Link></div>
      <p>보관함은 기기와 브라우저에 따라 목록이 다를 수 있습니다. 구매 기록 찾기는 구매한 리포트와 패스를 다시 여는 기능이며, 다른 기기의 무료 결과를 옮기지는 않습니다.</p>
      <p className="guide-note">결제했는데 잠겨 있거나 결제 완료 여부가 불확실하면, <Link href="/find">구매 기록부터 확인</Link>해주세요. 해결되지 않으면 <Link href="/contact?topic=pay#write">결제·열람 문제 문의</Link>로 알려주세요.</p>
    </details>

    <details className="support-card" id="help">
      <summary id="help-title">이용 중 막히면 여기서 확인하세요</summary>
      <p>입력 방법과 결제·열람 문제는 자주 묻는 질문에서 확인할 수 있습니다. 환불을 원하면 상황별 기준과 요청 순서를 먼저 살펴보세요.</p>
      <div className="guide-reopen-links"><Link href="/faq">자주 묻는 질문 →</Link><Link href="/refund">환불 안내·요청 방법 →</Link><Link href="/contact">문의하기 →</Link></div>
      <p className="support-caption">문의는 이메일로 받습니다. 문의 화면에서 내용만 작성하면 접수되지 않으며, 메일 앱에서 직접 보내야 합니다.</p>
    </details>
    <HelpNav current="/pricing" />
    <p className="support-fine">{bizFooterLine()}</p><p className="support-fine"><Link href="/terms">이용약관</Link> · <Link href="/privacy">개인정보처리방침</Link></p>
  </main></div>;
}
