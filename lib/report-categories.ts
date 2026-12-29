// lib/report-categories.ts — 카테고리별 개별 상품(사주아이식)
// 각 카테고리는 자기 섹션(mk)만 보여주고, 자기 가격으로 개별 결제된다.
import { PRICE_OWNER, PRICE_FULL, PRICE_DUO, PRICE_DECADE, PRICE_NEWYEAR, PRICE_ANNUAL, PRICE_STRATEGY } from './constants';
import { parseCands, BIGYO_MIN } from './bigyo-input';
import { relatedDateError } from './reading-input';
import { kstYmd } from './kst';
import type { JariInput } from './taek-report';
export const deepKeys = ['duo','annual','strategy'] as const;
export type DeepKey=typeof deepKeys[number];
export function isDeep(key:unknown):key is DeepKey {return deepKeys.some(k=>key===k);}
export type CatKey = DeepKey | 'decade' | 'newyear' | 'daepyo' | 'sajeong' | 'balju' | 'gunghap' | 'daeun' | 'calendar' | 'calendar_year' | 'ijeon' | 'bigyo';

export type CatInfo = {
  name: string; hanja: string; oh: 'mok' | 'hwa' | 'to' | 'geum' | 'su';
  mks: string[];            // 이 카테고리에 포함되는 섹션 부호
  price: number;            // 개별 결제가
  needs: ('gender' | 'legal' | 'client' | 'partner' | 'ally' | 'cands')[]; // 추가 입력(cands: 후보 날짜 2개 이상)
  kicker: string; lead: string;
  // 결제하면 뭘 알게 되는지. 분량("5장·수십항목")이 아니라 내용을 적는다 —
  // 랜딩과 결제 벽에서 같이 쓴다. 전부 실제 섹션(mks)이 내놓는 것만 적을 것.
  gives: string[];
};

export const CAT_INFO: Record<CatKey, CatInfo> = {
  daepyo: {
    name:'대표 사주 10년', hanja: '代', oh: 'mok',
    mks: ['核', '器', '鏡', '診', '軸', '符', '五', '決', '人', '財', '方', '士'],
    price: PRICE_OWNER, needs: [],
    kicker: '代表 四柱', lead: '내 사업이 풀리는 때와 그 이유를 살펴보세요. 고른 고민의 답을 먼저 읽고 사업운·금전운·계약운·동업운을 한 권에서 이어 봅니다.',
    gives: [
      '선택한 고민의 답과 연도별 근거, 나머지 여섯 고민의 풀이',
      '사업운 · 내 강점을 살릴 업종과 운영 방법',
      '금전운 · 재물이 들어오는 길과 머무는 조건',
      '계약운과 동업운 · 내게 맞는 약속과 사람',
      '첫 3년의 고민별 풀이와 이어지는 7년의 재물운·사업 대운',
      '닮은 사업가와 나의 공통점과 차이',
      '열두 달 사업 수첩과 견적 계산기, 한글 PDF',
    ],
  },
  decade: {
    name:'대표 사주 10년', hanja:'財', oh:'su', price:PRICE_DECADE, needs:['gender'],
    mks:['財序','財今','財一','財二','財三','財四','財五','財六','財七','財八','財九','財轉','財結'],
    kicker:'財運 大運', lead:'새 거래가 늘어나는 해와 번 돈이 내 몫으로 남는 해는 어떻게 다를까요? 입춘을 기준으로 올해부터 10년을 한 해씩 읽습니다.',
    gives:['무료로 본 올해에 이어 다음 9년의 재물운과 사업운','해마다 천간과 지지를 개인 대운과 함께 읽은 근거','대운이 바뀌는 달 전후에 살필 일','새 거래가 들어올 때와 내 몫이 남는 조건 비교'],
  },
  newyear: {
    name:'한 해 사업운', hanja:'丁', oh:'hwa', price:PRICE_NEWYEAR, needs:[],
    mks:['丁序','丁命','丁春','丁夏','丁秋','丁冬','丁結'],
    kicker:'丁未年', lead:'2027년, 새 거래가 늘어도 내 몫이 남을까요? 태어난 날과 달에 따라 달라지는 계약운과 금전운을 읽어 보세요.',
    gives:['원국으로 비교하는 2026년과 2027년, 성별 선택 시 계산 가능한 대운','양력 2027년 3~12월과 지금부터 절기 기준 12개월을 함께 제공','네 분기의 변화와 새 거래·재계약·서명·수금 시기 비교','견적 회신이 끊겼을 때, 이익 계산과 동업·채용 사례','내 사주 보관함에서 다시 읽기와 PDF 저장'],
  },
  sajeong: {
    name:'사업 택일 달력', hanja: '擇', oh: 'su',
    mks: ['率', '擇'],
    price: PRICE_FULL, needs: [],
    kicker: '投札 擇日', lead: '오늘 해석·오늘의 시진·7일 흐름은 무료. 결제하면 30일 전체 흐름과 길일별 시진을 봅니다.',
    gives: [
      '무료 7일에 나머지 23일을 더한 30일 전체 명리 흐름',
      '30일 안의 명리 기준 길일 날짜',
      '길일마다 참고할 시간대와 시진',
    ],
  },
  balju: {
    name: '발주처 궁합 한 곳', hanja: '宮', oh: 'mok',
    mks: ['處'],
    price: PRICE_FULL, needs: ['client'],
    kicker: '發注處 宮合', lead: '발주처 설립일과 대표님 사주를 견줘 거래 전에 살필 조건을 짚어요.',
    gives: [
      '두 날짜의 상성에 맞춘 가상 거래와 금액 계산 예시',
      '확인할 서류와 공식 질의에 쓸 문장',
      '두 해의 세운을 비교해 살펴보는 점검 사항',
    ],
  },
  gunghap: {
    name: '공동도급과 동업 기본', hanja: '合', oh: 'hwa',
    mks: ['同點', '同', '協點', '協'],
    price: PRICE_FULL, needs: ['partner', 'ally'],
    kicker: '同業 · 協定 宮合', lead: '동업할 두 사람 또는 협정할 두 회사가 역할과 책임을 어떻게 나눌지 살펴보세요.',
    gives: [
      '두 사람이 지분·역할·최종 결정권을 나눌 때 살필 점',
      '협정할 두 회사의 궁합과 공동도급에서 살필 점',
      '도장 찍기 전에 함께 확인할 조건',
    ],
  },
  daeun: {
    name: '회사 대운', hanja: '運', oh: 'to',
    mks: ['今', '法', '運'],
    price: PRICE_FULL, needs: ['legal'],
    kicker: '會社 大運', lead: '회사 설립일로 본 장기 흐름을 대표님의 사주와 견줘 봅니다.',
    gives: [
      '법인 설립일 사주로 본 회사의 성향과 대표님과의 관계',
      '회사가 지금 대운의 어느 길목에 서 있는지',
      '앞으로 8년 동안 확장과 정비를 살필 시기',
    ],
  },
  calendar: {
    name:'사업 택일 달력', hanja: '曆', oh: 'hwa',
    mks: ['曆', '曆詳'],
    price: PRICE_FULL, needs: [],
    kicker: '事業運 月曆', lead: '오늘부터 30일의 계약운을 읽고 견적을 보낼 날, 계약서에 서명할 날, 잔금을 확인할 날을 비교해요.',
    gives: [
      '30일 안의 후보 6일에서 고른 핵심 3일과 그 이유',
      '견적·서명·수금별 대체 후보와 거래처에 건넬 말',
      '한 거래를 따라가는 4주 계획과 달력 앱에 넣을 파일',
    ],
  },
  ijeon: {
    name: '사업장 자리와 이전', hanja: '宅', oh: 'to',
    mks: ['宅'],
    price: PRICE_FULL, needs: [],
    kicker: '事務室 移轉 方位', lead: '사무실을 옮기기 전에 지금 자리의 문·책상 배치와, 옮길 곳의 방위·거리·이사 택일까지.',
    gives: [
      '지금 자리의 문·책상 배치에서 고칠 곳',
      '옮길 곳의 방위와 거리, 어느 쪽이 대표님을 받치는지',
      '이사에 좋은 날',
    ],
  },
  // 택일 화면(/taekil)에서 대표님이 고른 날 2~3개를 넘겨받는다. 날짜 없이는 팔지 않는다(needs: cands).
  bigyo: {
    name:'사업 택일 달력', hanja: '較', oh: 'su',
    mks: ['較', '較詳'],
    price: PRICE_FULL, needs: ['cands'],
    kicker: '候補日 比較', lead: '대표님이 고른 날 2~3개 중 어느 날이 대표님께 맞는지 순위와 근거, 날마다 맞는 시간까지 살펴봅니다.',
    gives: [
      '고른 날짜들의 순위와 대표님 일간을 살리는 날인지, 일지와 충하는 날인지까지 따진 결과',
      '날마다 통과한 조건과 걸린 조건을 그대로',
      '그날 안에서 맞는 시간과 피할 시간(오전 7시~오후 5시)',
    ],
  },
  calendar_year: {
    name:'사업 택일 달력', hanja: '曆', oh: 'hwa',
    mks: ['曆年要', '曆年'],
    price: PRICE_FULL, needs: [],
    kicker: '事業運 年曆', lead: '이달부터 양력 열두 달, 월운이 바뀌는 절기를 따라 견적·납기·수금 일정을 정리합니다.',
    gives: [
      '이달과 다음 달에 이어 볼 10개월의 일정',
      '달마다 월운이 바뀌는 절기와 챙길 일 한 가지',
      '열두 달을 세 달씩 나눈 네 구간의 조언',
    ],
  },
  duo: {
    name:'동업 심층',hanja:'伴',oh:'mok',price:PRICE_DUO,needs:['partner'],
    mks:['伴序','伴役','伴財','伴決','伴時'],
    kicker:'同業',lead:'두 사람의 생년월일로 역할과 돈, 결정권을 어떻게 나눌지 살펴봐요.',
    gives:['같은 두 사람의 기본 궁합과 역할 분담','비용·보수·적자 분담 계산 예시','계약 변경과 결별 전 합의 문안','두 사람의 세운을 대조한 3년 점검표'],
  },
  annual: {
    name:'한 해 사업운',hanja:'年',oh:'su',price:PRICE_ANNUAL,needs:[],
    mks:['年序','年一','年二','年三','年四','年策'],
    kicker:'一年',lead:'지금 속한 절기월부터 열두 달을 읽고, 거래 사례와 질문 48개로 분기별 계획을 점검해요.',
    gives:['열두 절기월별 사업·금전·계약·동업 질문 48개','세 달 단위의 실험과 중단 기준 네 가지','세운과 월운의 연결 및 지지 관계','2027년 신년 풀이와 연간 현금흐름·재계약 점검표'],
  },
  strategy: {
    name:'대표 세트 동업자 포함',hanja:'策',oh:'to',price:PRICE_STRATEGY,needs:['partner'],
    mks:['核','器','鏡','診','軸','符','五','決','人','財','方','士','伴序','伴役','伴財','伴決','伴時','年序','年一','年二','年三','年四','年策','策'],
    kicker:'事業',lead:'대표와 동업자의 사주로 누가 계약을 맡을지, 첫 입금 전까지 쓸 돈을 어떻게 나눌지 살펴봐요.',
    gives:['일곱 고민의 답과 대표 사주 여덟 장, 열두 달 사업 수첩','대표 사주 10년, 동업 심층과 한 해 사업운 포함','두 사람의 역할을 나눈 30·60·90일 실행안','90일 자금 계산표와 입금 지연 비교','같은 대표의 구성 상품 구매액 차감 · 동업자는 같은 상대만 적용'],
  },
};

for(const k of ['sajeong','calendar','calendar_year','bigyo'] as const){
  CAT_INFO[k].gives.push('한 번 구매하면 투찰 택일·후보일 비교·30일과 연간 일정표 모두 포함');
}
CAT_INFO.decade.gives.push('대표 사주의 일곱 고민과 업종·운영 조언도 함께 제공');
export const isCatKey = (s: any): s is CatKey => typeof s === 'string' && Object.prototype.hasOwnProperty.call(CAT_INFO, s);
export const catPrice = (cat?: string) => (isCatKey(cat) ? CAT_INFO[cat].price : 0);
export const catMks = (cat?: string) => (isCatKey(cat) ? CAT_INFO[cat].mks : null);

// 섹션 부호(mk) → 그 섹션을 파는 개별 상품(카테고리). 묶음('전체 리포트') 없이 낱개로 판다.
const _MK2CAT: Record<string, CatKey> = (() => {
  const m: Record<string, CatKey> = {};
  (Object.keys(CAT_INFO) as CatKey[]).forEach(k => CAT_INFO[k].mks.forEach(mk => { if (!(mk in m)) m[mk] = k; }));
  return m;
})();
// 무료 섹션(器·鏡·診·符 등)도 대표 사주 상품 소속이지만, 잠긴 섹션만 매핑이 쓰인다.
export const catOfMk = (mk: string): CatKey | null => _MK2CAT[mk] ?? null;
export const productOfMk = (mk: string): (CatInfo & { key: CatKey }) | null => {
  const k = _MK2CAT[mk]; return k ? { ...CAT_INFO[k], key: k } : null;
};

// ── 카테고리별 입력/결과 UI 스키마 (reading 폼 단일 소스) ─────────
// 각 카테고리가 "어떤 입력 카드를 보이고 / 무엇을 필수로 요구하고 /
// 결과에서 무엇을 보일지"를 한 곳에서 선언한다.
// 예전엔 reading/page.tsx에 cat=== 조건이 10곳 넘게 흩어져 있었다.
// key '' = 통합(카테고리 미선택) 기본값.
export type LegalMode = 'hidden' | 'show' | 'required';
export type CatRelKind = 'client' | 'partner' | 'ally';
export type CatUI = {
  calToggle: boolean;        // 사업운 캘린더 기간(이달/연간) 토글 카드
  situation: boolean;        // 상황 카드(입찰유형·고민)
  selfImmediate: boolean;    // 대표정보 카드를 birth/bidType 이전에도 노출
  legal: LegalMode;          // 회사정보 카드: 숨김 / 표시 / 필수
  baljuCard: boolean;        // 발주처 선택 카드
  relation: CatRelKind[];    // 관계·궁합 카드 대상(빈 배열이면 카드 숨김)
  yearBar: boolean;          // 결과: 연도(세운) 전환 바
  gauge: boolean;            // 결과: 소수점 정밀 사정률 노출
  requires: 'gender' | 'legal' | 'client' | 'partnerOrAlly' | null; // 제출 필수 조건
};

const CAT_UI_DEFAULT: CatUI = {
  calToggle: false, situation: true, selfImmediate: false, legal: 'show',
  baljuCard: false, relation: ['client', 'partner', 'ally'],
  yearBar: true, gauge: true, requires: null,
};

export const CAT_UI: Record<string, CatUI> = {
  decade: {calToggle:false,situation:false,selfImmediate:true,legal:'hidden',baljuCard:false,relation:[],yearBar:false,gauge:false,requires:'gender'},
  newyear: {calToggle:false,situation:false,selfImmediate:true,legal:'hidden',baljuCard:false,relation:[],yearBar:false,gauge:false,requires:null},
  duo: {calToggle:false,situation:false,selfImmediate:true,legal:'hidden',baljuCard:false,relation:['partner'],yearBar:false,gauge:false,requires:'partnerOrAlly'},
  strategy: {calToggle:false,situation:false,selfImmediate:true,legal:'hidden',baljuCard:false,relation:['partner'],yearBar:false,gauge:false,requires:'partnerOrAlly'},
  annual: {calToggle:false,situation:false,selfImmediate:true,legal:'hidden',baljuCard:false,relation:[],yearBar:false,gauge:false,requires:null},
  '':             { calToggle: false, situation: true,  selfImmediate: false, legal: 'show',     baljuCard: false, relation: [],                             yearBar: true,  gauge: true,  requires: null },
  daepyo:         { calToggle: false, situation: false, selfImmediate: true,  legal: 'hidden',   baljuCard: false, relation: [],                             yearBar: false, gauge: false, requires: null },
  sajeong:        { calToggle: false, situation: true,  selfImmediate: false, legal: 'hidden',   baljuCard: false, relation: [],                             yearBar: false, gauge: true,  requires: null },
  balju:          { calToggle: false, situation: false, selfImmediate: true,  legal: 'hidden',   baljuCard: true,  relation: [],                             yearBar: true,  gauge: false, requires: 'client' },
  gunghap:        { calToggle: false, situation: false, selfImmediate: true,  legal: 'hidden',   baljuCard: false, relation: ['partner', 'ally'],            yearBar: true,  gauge: false, requires: 'partnerOrAlly' },
  daeun:          { calToggle: false, situation: false, selfImmediate: true,  legal: 'required', baljuCard: false, relation: [],                             yearBar: true,  gauge: false, requires: 'legal' },
  calendar:       { calToggle: true,  situation: false, selfImmediate: true,  legal: 'hidden',   baljuCard: false, relation: [],                             yearBar: false, gauge: false, requires: null },
  ijeon:          { calToggle: false, situation: false, selfImmediate: true,  legal: 'hidden',   baljuCard: false, relation: [],                             yearBar: false, gauge: false, requires: null },
  bigyo:          { calToggle: false, situation: false, selfImmediate: true,  legal: 'hidden',   baljuCard: false, relation: [],                             yearBar: false, gauge: false, requires: null },
  calendar_year:  { calToggle: true,  situation: false, selfImmediate: true,  legal: 'hidden',   baljuCard: false, relation: [],                             yearBar: false, gauge: false, requires: null },
};

export const catUI = (cat?: string): CatUI => CAT_UI[cat ?? ''] ?? CAT_UI_DEFAULT;

type ProductInput = {
  solo?: boolean;
  gender?: string | null;
  legal?: string | null; client?: string | null; partner?: string | null; ally?: string | null;
  cands?: unknown; jari?: JariInput | null;
};

// 기존 통합 리포트와 상품별 리포트 모두 실제 본문을 만들 수 있을 때만 주문을 받는다.
export function hasProductInputs(cat: CatKey, input: ProductInput): boolean {
  if (cat==='strategy' && input.solo===true) return !input.partner && !input.ally;
  if (cat === 'gunghap') {
    // 동업자 생일과 협정 기업 설립일 중 한쪽만 있어도 각자 별도의 장이 생성된다.
    const dates = [input?.partner, input?.ally].filter(Boolean);
    return dates.length > 0 && dates.every(date => !relatedDateError(date));
  }
  if (cat === 'ijeon') {
    const { deg, door, desk } = input?.jari ?? {};
    const direction = (n?: number | null) => Number.isInteger(n) && n >= 0 && n <= 7;
    return (Number.isFinite(deg) && deg >= 0 && deg <= 360) || (direction(door) && direction(desk));
  }
  return CAT_INFO[cat].needs.every(field => {
    if (field === 'gender') return input?.gender === 'M' || input?.gender === 'F';
    if (field === 'cands') return parseCands(input?.cands).length >= BIGYO_MIN;
    const date = input?.[field];
    return !relatedDateError(date) && (field !== 'partner' || date <= kstYmd());
  });
}

/**
 * 이 리포트로 지금 팔 수 있는 상품 목록.
 *
 * 카테고리 없이 들어온 손님(홈·칼럼 등 36개 링크가 여기로 보낸다)은 리포트는 받는데
 * 살 게 정해져 있지 않다. 그렇다고 아무거나 팔면 안 된다 — 발주처 사주는 발주처
 * 설립일이 있어야 하고, 궁합은 상대 날짜가 있어야 한다.
 *
 * 그래서 needs 가 채워진 것만 돌려준다. 값이 있는 것만 파는 게 원칙이다.
 */
export function sellableCats(input: ProductInput): (CatInfo & { key: CatKey })[] {
  return (Object.keys(CAT_INFO) as CatKey[])
    // 전용 사전 풀이와 동업자 입력이 필요한 상품은 기존 통합 리포트에서 결제하지 않는다.
    .filter(k => k!=='calendar_year' && k!=='calendar' && k!=='bigyo' && canSellCat(k, input))
    .map(k => ({ ...CAT_INFO[k], key: k }));
}

/** 그 리포트에 이 카테고리를 붙여 팔아도 되는가. 결제 직전 서버 검증용. */
export function canSellCat(cat: unknown, input: ProductInput): cat is CatKey {
  // 신규 연도별 풀이와 심층 상품은 전용 리포트에서만 본문을 구성한다.
  return isCatKey(cat) && !isDeep(cat) && cat !== 'decade' && cat !== 'newyear' && hasProductInputs(cat, input);
}
