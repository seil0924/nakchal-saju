import { PRICE_STRATEGY, STRATEGY_SEPARATE_TOTAL, won } from './constants';

// 공개 화면은 기본 가격과 예시만 안내한다. 실제 차감액은 주문에서 소유 기록으로 확인한다.
export const bundleComparison = `대표 사주 10년, 한 해 사업운, 동업 심층을 따로 사면 ${won(STRATEGY_SEPARATE_TOTAL)}, 동업자 포함 세트는 ${won(PRICE_STRATEGY)}으로 ${won(STRATEGY_SEPARATE_TOTAL-PRICE_STRATEGY)} 더 저렴해요.`;
export const bundleCredit = '같은 대표의 구매 기록이 계정이나 이 기기에서 확인되면 상품별로 한 번씩 결제액을 빼 드려요. 동업자 심층 궁합은 상대도 같아야 해요.';
export const bundleCap = `선택한 세트 가격까지 차감합니다. 남은 금액이 0원이면 카드 결제 없이 열리며, 차감 한도를 넘는 금액은 돌려드리지 않아요.`;
