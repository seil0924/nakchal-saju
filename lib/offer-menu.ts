import { CAT_INFO, type CatKey } from './report-categories';
import { PRICE_BALJU_PASS, PRICE_MYEONGDANG_TOP, PRICE_SOLO, won } from './constants';

// 유료 메뉴는 9개, 구매 범위는 12개다. 이전 상품별 시작 주소는 같은 메뉴 안에서 고른다.
export const soloStart = '/reading?cat=strategy&solo=1';
export const partnerStart = '/reading?cat=strategy';
export const coverKey = (key:CatKey) => {
  if(key==='decade') return 'daepyo';
  if(key==='newyear') return 'annual';
  if(key==='sajeong'||key==='calendar_year'||key==='bigyo') return 'calendar';
  return key;
};

type Listing = { name:string; price:number; detail:string };
export const listings = {
  daepyo:{name:'대표 사주 10년',price:CAT_INFO.daepyo.price,detail:'일곱 고민과 첫 3년을 짚고, 이후 7년의 재물운과 사업 흐름을 이어 봅니다.'},
  annual:{name:'한 해 사업운',price:CAT_INFO.annual.price,detail:'양력 2027년과 지금부터 열두 절기월을 함께 봅니다. 거래 사례와 질문 48개를 담았어요.'},
  solo:{name:'대표 세트 1인',price:PRICE_SOLO,detail:'대표 사주 10년과 한 해 사업운에 90일 자금 계산표를 더했어요. 동업자 정보는 필요 없어요.'},
  strategy:{name:'대표 세트 동업자 포함',price:CAT_INFO.strategy.price,detail:'1인 세트에 동업자 한 명과의 심층 궁합과 공동 실행안을 더했어요.'},
  calendar:{name:'사업 택일 달력',price:CAT_INFO.calendar.price,detail:'30일 투찰과 계약 일정, 연간 일정표, 후보 2~3일 비교를 한 번에 봅니다.'},
  daeun:{name:'회사 대운',price:CAT_INFO.daeun.price,detail:'사업체 설립일을 대표 사주와 함께 보고 회사의 8년 흐름을 짚습니다.'},
  ijeon:{name:'사업장 자리와 이전',price:CAT_INFO.ijeon.price,detail:'지금 사무실의 문과 책상 배치, 이전 방향과 이사 후보일을 살펴요.'},
  top1:{name:'개운 명당 1위',price:PRICE_MYEONGDANG_TOP,detail:'한 사람의 소원 8가지에 맞는 1위 장소와 2027년 월별 방문일을 엽니다. 2·3위와 전국 지도는 무료예요.'},
  balju:{name:'발주처 궁합 한 곳',price:CAT_INFO.balju.price,detail:'한 곳의 거래 조건, 확인할 서류와 공식 질의 예시를 봅니다.'},
  pass:{name:'발주처 궁합 전체',price:PRICE_BALJU_PASS,detail:'목록의 모든 발주처를 봅니다. 같은 대표가 구매한 서로 다른 발주처 금액은 한 곳당 한 번씩 차감해요.'},
  gunghap:{name:'공동도급과 동업 기본',price:CAT_INFO.gunghap.price,detail:'협정 회사나 동업 상대와의 관계, 계약 전 질문 다섯 가지를 봅니다. 회사 간 협정은 기본만 필요해요.'},
  duo:{name:'동업 심층',price:CAT_INFO.duo.price,detail:'두 사람의 역할과 보수, 미수금 정산과 3년 흐름을 봅니다. 같은 두 사람의 기본 궁합 결제액은 차감해요.'},
} satisfies Record<string,Listing>;
export type ListingKey=keyof typeof listings;

export function startPrice(key:ListingKey) {
  return key==='strategy' ? won(PRICE_SOLO)+'부터' : won(listings[key].price);
}

export const shelf = [
  {key:'daepyo',href:'/product/daepyo'},
  {key:'annual',href:'/product/annual'},
  {key:'strategy',href:'/product/strategy',name:'대표 세트',detail:'혼자라면 1인 세트로 시작하세요. 대표 사주 10년, 한 해 사업운과 90일 자금 계산표가 담겨요. 동업자 포함은 '+won(CAT_INFO.strategy.price)+'입니다.'},
  {key:'calendar',href:'/product/calendar'},
  {key:'balju',href:'/product/balju',name:'발주처 궁합',detail:'한 곳씩 보거나 전체 '+won(PRICE_BALJU_PASS)+'으로 모든 발주처를 비교하세요.'},
  {key:'gunghap',href:'/product/gunghap',name:'공동도급과 동업',detail:'회사 간 협정이나 동업 기본을 살펴요. 사람끼리 역할과 정산까지 보려면 동업 심층 '+won(CAT_INFO.duo.price)+'을 고르세요.'},
  {key:'daeun',href:'/product/daeun'},
  {key:'ijeon',href:'/product/jari'},
  {key:'top1',href:'/myeongdang'},
] as const satisfies ReadonlyArray<{key:ListingKey;href:string;name?:string;detail?:string}>;
