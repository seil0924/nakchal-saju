import type { QuoteExample } from './quote-example';
import { compareQuote, type QuoteNumbers } from './quote-math';

// These are optional practice cases, independent of the reader's chart.
type Trade = Pick<QuoteExample, 'scope' | 'job' | 'work' | 'notes'> & QuoteNumbers;
export const trades = [
  {
    label:'시공·입찰', job:'계약 후 도면이 바뀐 현장', work:'현장을 다시 방문해 치수를 재는 시간', scope:'현장 재실측',
    notes:'처음 공사 범위에 없던 재실측 요청이에요. 계약 변경은 발주처의 승인 절차를 먼저 확인하세요.',
    fee:2400000, cost:1440000, hours:24, extra:4,
  },
  {
    label:'유통·납품', job:'납품 직전 들어온 매장별 포장 요청', work:'수량을 나누고 매장별 표를 붙이는 시간', scope:'매장별 분류와 재포장',
    notes:'한 곳에 보낼 물건을 여러 매장으로 나누는 상황이에요. 추가 포장재와 운송비는 별도로 확인하세요.',
    fee:1600000, cost:1240000, hours:12, extra:3,
  },
  {
    label:'외주·전문 서비스', job:'보고서 납품 뒤 요청받은 설명회', work:'발표 자료 준비와 질의응답 시간', scope:'설명회 준비와 진행',
    notes:'보고서 작성까지만 약속한 거래예요. 발표 당일뿐 아니라 자료를 다시 정리하는 시간도 세어 보세요.',
    fee:900000, cost:180000, hours:12, extra:4,
  },
  {
    label:'매장·예약', job:'단체 예약 손님의 매장 이용 연장', work:'예약 종료 뒤 추가 응대와 마감에 드는 시간', scope:'이용 시간 연장과 마감',
    notes:'예약 연장으로 대표님이 직접 매장에 더 남는 상황이에요. 추가 인건비가 있다면 따로 확인하세요.',
    fee:420000, cost:180000, hours:6, extra:2,
  },
] satisfies (Trade & { label:string })[];

export const quoteFields = [
  ['fee','받기로 한 금액','원'], ['cost','재료·외주 등 직접비','원'],
  ['hours','기본 작업 시간','시간'], ['extra','추가 작업 시간','시간'],
] as const;
export type QuoteInput = Record<keyof QuoteNumbers,string>;
export const money = (n:number) => n.toLocaleString('ko-KR') + '원';
export function normalizeQuoteValue(s:string, unit:'원'|'시간' = '원') {
  const text = s.normalize('NFKC').replace(/[,\s]/g,'');
  return unit === '원' ? text.replace(/^₩/,'').replace(/원$/,'') : text.replace(/시간$/,'');
}

// Once one field is edited, keep the four values together until an explicit reset.
export function quoteInput(trade:QuoteNumbers, edited:QuoteInput | null):QuoteInput {
  return edited ?? {
    fee:String(trade.fee), cost:String(trade.cost), hours:String(trade.hours), extra:String(trade.extra),
  };
}

export function quoteError(key:keyof QuoteInput, value:string) {
  if (key === 'fee' || key === 'cost') return /^\d{1,11}$/.test(value) ? '' : '11자리 이내의 원 단위 금액을 입력해 주세요.';
  if (!/^\d{1,4}$/.test(value) || (key === 'hours' && !Number(value))) {
    return key === 'hours' ? '기본 시간은 1~9,999 사이의 정수로 입력해 주세요.' : '추가 시간은 0~9,999 사이의 정수로 입력해 주세요.';
  }
  return '';
}

export function quotePractice(input:QuoteInput, scope = '추가 작업') {
  if (quoteFields.some(([key]) => quoteError(key,input[key]))) return null;
  const fee = Number(input.fee), hours = Number(input.hours), extra = Number(input.extra);
  const result = compareQuote({ fee, cost:Number(input.cost), hours, extra });
  if (!result) return null;
  const { additional } = result;
  const total = additional === null ? null : fee + additional;
  const agreement = additional === null
    ? '작업을 시작하기 전에 직접비와 작업 범위를 다시 확인하고 금액을 정해도 될까요?'
    : additional === 0
      ? '이번 견적은 처음 약속한 범위까지로 하고, 추가 요청은 비용을 먼저 협의해도 될까요?'
      : `${scope} ${extra.toLocaleString('ko-KR')}시간에 ${money(additional)}을 더해 총 ${money(total)}으로 진행해도 될까요?`;
  return { ...result, total, agreement };
}
