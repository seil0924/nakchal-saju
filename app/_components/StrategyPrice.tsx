import Link from 'next/link';
import {PRICE_ANNUAL, PRICE_DUO, PRICE_OWNER, PRICE_SOLO, PRICE_STRATEGY, STRATEGY_SEPARATE_TOTAL, won} from '@/lib/constants';
import {bundleCap, bundleCredit} from '@/lib/strategy-info';
import CashRunwaySample from './CashRunwaySample';
import ReviewStrip from './ReviewStrip';
import './strategy-price.css';

export default function StrategyPrice() {
  const single=PRICE_OWNER+PRICE_ANNUAL;
  return <aside className="strategy-price" aria-label="대표 세트 구성과 가격 비교">
    <div><strong>대표 세트 1인</strong><strong>{won(PRICE_SOLO)}</strong></div>
    <p>대표 사주 10년과 한 해 사업운에 90일 자금 계산표를 더해요. 동업자 정보 없이 볼 수 있어요.</p>
    <p>두 상품을 따로 사면 {won(single)}입니다. 1인 세트로 <b>{won(single-PRICE_SOLO)} 절약</b></p>
    <CashRunwaySample/>
    <ReviewStrip products={['solo']}/>
    <div><strong>대표 세트 동업자 포함</strong><strong>{won(PRICE_STRATEGY)}</strong></div>
    <p>1인 세트에 동업 심층 궁합 한 건과 두 사람의 90일 실행안을 더해요.</p>
    <p>세 상품을 따로 사면 {won(STRATEGY_SEPARATE_TOTAL)}입니다. 동업자 포함 세트로 <b>{won(STRATEGY_SEPARATE_TOTAL-PRICE_STRATEGY)} 절약</b></p>
    <ReviewStrip products={['strategy']}/>
    <details>
      <summary>이미 산 풀이가 있다면 얼마를 더 내나요?</summary>
      <p>{bundleCredit}</p>
      <div><span>대표 사주 10년에서 1인 세트로</span><b>{won(PRICE_SOLO-PRICE_OWNER)}</b></div>
      <div><span>한 해 사업운에서 1인 세트로</span><b>{won(PRICE_SOLO-PRICE_ANNUAL)}</b></div>
      <div><span>1인 세트에서 동업자 포함 세트로</span><b>{won(PRICE_STRATEGY-PRICE_SOLO)}</b></div>
      <div><span>동업 심층에서 동업자 포함 세트로</span><b>{won(PRICE_STRATEGY-PRICE_DUO)}</b></div>
      <p>현재 단품 가격으로 구입한 경우의 예시예요. {bundleCap}</p>
      <p>예전에 쓴 생년월일과 양력·음력, 출생 시각과 지역을 맞춰 주세요. 다른 기기에서 샀다면 먼저 구매 기록을 복원하세요.</p>
      <Link href="/find">기존 구매 기록 찾기 →</Link>
    </details>
  </aside>;
}
