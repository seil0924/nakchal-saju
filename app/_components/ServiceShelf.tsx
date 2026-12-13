import Link from 'next/link';
import { PRICE_FULL, PRICE_BALJU_PASS, won } from '@/lib/constants';
import { CAT_INFO } from '@/lib/report-categories';
import { purchaseGuide } from '@/lib/purchase-guide';
import { TigerScene } from './TigerMotion';
import './service-shelf.css';

function report(key:'daepyo'|'duo'|'annual'|'strategy',need:string) {
  const {name,price}=CAT_INFO[key];
  return {name,price,need,text:purchaseGuide[key].benefit,note:purchaseGuide[key].limit,
    href:'/product/'+key,action:'구성과 예시 보기'};
}
const options=[
  report('daepyo','내 사업에 돈이 남는 조건'),
  { name:'개별 풀이',price:PRICE_FULL,need:'궁합·회사·날짜 중 한 가지',
    text:'동업 궁합, 회사 대운, 투찰 택일, 사업운 캘린더 등에서 필요한 상품을 하나씩 고르세요.',
    note:'상품 한 건당 990원입니다. 아래 심층 궁합과 연간 사업운 분석은 별도 상품이에요.',
    href:'/pricing#single-products',action:'990원 상품 비교하기'},
  report('duo','동업자와 역할·수익 나누기'),
  report('annual','월별 계획과 재계약 시기'),
  report('strategy','동업자와 첫 90일 자금 계획'),
  {name:'발주처 패스',price:PRICE_BALJU_PASS,need:'여러 발주처 비교',
    text:'핵심 발주처 전체의 상성, 거래 시나리오와 주의할 점, 연도별 흐름을 비교해요.',
    note:'발주처 전용입니다. 대표 사주와 별도로 구매해요.',href:'/balju',action:'해당 발주처 확인하기'},
];

export default function ServiceShelf() {
  return <section className="service-shelf" id="paid-services" aria-labelledby="shelf-heading">
    <header className="shelf-heading">
      <div><span>유료 서비스</span><h2 id="shelf-heading">어떤 결정이 고민인가요?</h2></div>
      <TigerScene mood="read" />
    </header>
    <p>상품을 눌러 추가되는 내용을 비교하세요. 목록을 펼쳐도 결제되지 않아요.</p>
    <div className="shelf-options">
      {options.map(item=><details key={item.name}>
        <summary>
          <span><b>{item.name}</b><small>{item.need}</small></span>
          <strong>{won(item.price)}</strong>
          <svg width="18" height="18" aria-hidden="true" viewBox="0 0 20 20"><path d="M3 7l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
        </summary>
        <div className="shelf-description">
          <p>{item.text}</p><small>{item.note}</small>
          <Link href={item.href}>{item.action} →</Link>
        </div>
      </details>)}
    </div>
    <p>부가세 포함 · 1회 결제 · 자동 갱신 없음</p>
    <footer><Link href="/pricing#prices">전체 요금표</Link><Link href="/find">구매한 리포트 찾기</Link></footer>
  </section>;
}
