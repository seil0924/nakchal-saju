import Link from 'next/link';
import { PRICE_ANNUAL, PRICE_DUO, PRICE_OWNER, PRICE_STRATEGY, STRATEGY_SEPARATE_TOTAL, won } from '@/lib/constants';
import { bundleCap, bundleCredit } from '@/lib/strategy-info';
import './strategy-price.css';

export default function StrategyPrice() {
  return <aside className="strategy-price" aria-label="종합 사업가 사주 가격 비교">
    <p>대표 사주 · 동업자 심층 궁합 · 연간 사업운 분석</p>
    <div><span>세 상품을 따로 사면</span><b>{won(STRATEGY_SEPARATE_TOTAL)}</b></div>
    <div><strong>종합 사업가 사주</strong><strong>{won(PRICE_STRATEGY)}</strong></div>
    <p>세 가지가 모두 필요하면 종합이 <b>{won(STRATEGY_SEPARATE_TOTAL-PRICE_STRATEGY)} 저렴해요.</b> 90일 실행안과 자금 계산표도 들어 있어요.</p>
    <details>
      <summary>이미 산 풀이가 있다면 얼마를 더 내나요?</summary>
      <p>{bundleCredit}</p>
      <div><span>대표 사주만 샀다면</span><b>{won(PRICE_STRATEGY-PRICE_OWNER)}</b></div>
      <div><span>동업자 심층 궁합만 샀다면</span><b>{won(PRICE_STRATEGY-PRICE_DUO)}</b></div>
      <div><span>연간 사업운 분석만 샀다면</span><b>{won(PRICE_STRATEGY-PRICE_ANNUAL)}</b></div>
      <div><span>대표 사주와 연간 분석을 샀다면</span><b>{won(PRICE_STRATEGY-PRICE_OWNER-PRICE_ANNUAL)}</b></div>
      <div><span>세 상품을 모두 샀다면</span><b>{won(Math.max(0,PRICE_STRATEGY-STRATEGY_SEPARATE_TOTAL))}</b></div>
      <p>현재 단품 가격으로 구입한 경우의 예시예요. {bundleCap}</p>
      <p>예전에 쓴 생년월일과 양력·음력, 출생 시각과 지역을 맞춰 주세요. 다른 기기에서 샀다면 구매 기록부터 찾고 주문 화면에서 차감액을 확인하세요.</p>
      <Link href="/find">기존 구매 기록 찾기 →</Link>
    </details>
  </aside>;
}
