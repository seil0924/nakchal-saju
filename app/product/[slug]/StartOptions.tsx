import Link from 'next/link';
import { won } from '@/lib/constants';
import { listings, partnerStart, coverKey } from '@/lib/offer-menu';
import { PRODUCT_GUIDES } from '@/lib/product-guide';
import type { ProductPage } from '@/lib/product-pages';

export default function StartOptions({page}:{page:ProductPage}) {
  const {key,href}=page;
  const group=coverKey(key);
  const focus=key==='strategy'?'1인 세트':key==='duo'?'동업 심층':key==='gunghap'?'공동도급과 동업 기본':null;
  const alternative=key==='strategy'?{href:partnerStart,label:'동업자 포함',price:listings.strategy.price}:
    key==='duo'?{href:'/product/gunghap',label:'기본',price:listings.gunghap.price}:
    key==='gunghap'?{href:'/product/duo',label:'동업 심층',price:listings.duo.price}:null;
  return <>
    <div className="product-actions">
      <Link className="product-primary" href={href}>{focus?focus+' 무료로 시작':PRODUCT_GUIDES[key].startLabel} →</Link>
      {alternative && <Link className="product-secondary" href={alternative.href}>{alternative.label}{key==='strategy'?' 무료로 시작':' '+won(alternative.price)+' 보기'} →</Link>}
    </div>
    {group==='calendar' && <nav className="product-starts" aria-label="사업 택일 달력의 다른 시작점">
      <p>필요한 일정으로 시작하세요. 같은 사람의 네 가지 풀이는 한 번만 결제해요.</p>
      {key!=='calendar'&&<Link href="/product/calendar">30일 계약 일정</Link>}
      {key!=='sajeong'&&<Link href="/product/taekil">투찰 택일</Link>}
      {key!=='calendar_year'&&<Link href="/product/calendar-year">연간 일정표</Link>}
      <Link href="/taekil">후보 2~3일 비교</Link>
    </nav>}
    {group==='annual'&&<p className="product-caption">신년과 앞으로 열두 달을 한 번에 봅니다. <Link href={key==='annual'?'/product/newyear':'/product/annual'}>{key==='annual'?'2027년 신년 풀이':'지금부터 열두 달'}부터 보기 →</Link></p>}
    {group==='daepyo'&&<p className="product-caption">결제 전 성별을 확인하면 두 풀이를 함께 볼 수 있어요. <Link href={key==='daepyo'?'/product/decade':'/product/daepyo'}>{key==='daepyo'?'10년 재물운':'일곱 고민'}부터 보기 →</Link></p>}
  </>;
}
