import Link from 'next/link';
import { PRICE_OWNER, PRICE_FULL, PRICE_BALJU_PASS, won } from '@/lib/constants';
import { TigerScene } from './TigerMotion';
import './service-shelf.css';

const options = [
  { name: '대표 사주', unit: '대표 한 명 · 리포트 한 건', price: PRICE_OWNER, mood: 'read',
    text: '사업운·금전운·계약운·동업운에 열두 달 비교와 견적 계산표까지 담았어요.',
    note: '상대방과의 궁합은 별도 상품이에요.', href: '/product/daepyo#owner-topics', action: '네 가지 주제 살펴보기' },
  { name: '개별 풀이', unit: '선택한 상품 한 건', price: PRICE_FULL, mood: 'match',
    text: '동업 궁합, 회사 대운, 투찰 택일, 사업운 캘린더 중 필요한 상품을 골라요.',
    note: '상품마다 한 건씩 결제해요.', href: '/pricing#single-products', action: '개별 상품 비교하기' },
  { name: '발주처 패스', unit: '핵심 발주처 전체', price: PRICE_BALJU_PASS, mood: 'celebrate',
    text: '여러 발주처의 거래 시나리오와 주의할 점, 연도별 흐름을 비교해요.',
    note: '발주처 전용이며 대표 사주는 포함되지 않아요.', href: '/balju', action: '대상 발주처 확인하기' },
] as const;

export default function ServiceShelf() {
  return <section className="service-shelf" id="paid-services" aria-labelledby="shelf-heading">
    <div className="shelf-heading">
      <div><span>유료 서비스</span><h2 id="shelf-heading">어디까지 열리는지 비교해 보세요</h2></div>
      <Link href="/pricing#prices">전체 요금표 →</Link>
    </div>
    <div className="shelf-options">
      {options.map(item => <article key={item.name}>
        <TigerScene mood={item.mood} />
        <h3>{item.name}</h3>
        <strong>{won(item.price)}</strong>
        <b>{item.unit}</b>
        <p>{item.text}</p><small>{item.note}</small>
        <Link href={item.href}>{item.action} →</Link>
      </article>)}
    </div>
    <p>표시 금액은 부가세 포함입니다. 각 상품은 한 번만 결제하며 자동 갱신되지 않아요.</p>
  </section>;
}
