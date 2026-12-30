'use client';
import FunnelObserver,{useToolJourney} from './FunnelObserver';
import {orderStory} from '@/lib/purchase-story';

import ReadingHistory from './ReadingHistory';
import Link from 'next/link';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import { kstYmd } from '@/lib/kst';
import { relatedSolarDate } from '@/lib/reading-input';
import DirectOrder, { type OrderInput } from './DirectOrder';
import './reading-offer.css';

const offers = {
  owner: {
    cat: 'daepyo', title: '내 사업에서 더 키울 일과 남에게 맡길 일은 뭘까요?',
    points: ['내 기질에 맞는 업종과 닮은 사업가', '일곱 고민과 첫 3년의 사업 흐름, 이후 7년의 재물운', '12개월 사업 수첩과 견적 계산기, 전체 풀이 PDF'],
  },
  newyear: {
    cat:'newyear', title:'내 사주로 본 2027년, 언제 무엇을 살필까요?',
    points:['내 사주로 읽는 월별 사업운과 분기별 변화','견적 뒤 연락이 없을 때 건넬 말과 수금 시기','채용과 동업 조건, 내 몫을 계산하는 예시'],
  },
  annual: {
    cat: 'annual', title: '사업을 넓힐 때와 지출을 줄일 때를 어떻게 가릴까요?',
    points: ['조회한 절기월부터 12개월간 매달 사업·금전·계약·동업을 짚는 질문 4개씩', '3개월마다 새로 시도할 일과 멈출 기준', '자금 흐름과 재계약을 점검하는 표'],
  },
  dates: {
    cat: 'calendar', title: '내 사주로 보면 언제 계약을 제안하면 좋을까요?',
    points: ['오늘부터 30일, 견적·서명·수금에 쓸 세 날짜와 대안', '각 날짜를 고른 이유와 거래처에 건넬 말'],
  },
  pair: {
    cat: 'duo', title: '한 사람은 돈을, 한 사람은 시간을 더 쓴다면요?',
    points: ['두 사람의 성향에 맞춰 역할과 결정권 나누기', '보수와 적자를 나눠 계산하는 예시', '동업 조건을 바꾸거나 그만둘 때 쓸 합의 문안'],
  },
} as const;

type Props = { focus?:'card-money'|'card-business'; title?: string; more?: { href: string; label: string }; onEdit?: () => void } & (
  { kind: 'pair'; input: OrderInput; partner: string } |
  { kind: 'newyear'; input: OrderInput; partner?: never; children:React.ReactNode } |
  { kind: 'owner'|'annual'|'dates'; input?: OrderInput; partner?: never }
);

export default function ReadingOffer(props: Props) {
  const {kind, focus, input, partner, title, more, onEdit}=props;
  const offer = offers[kind];
  const product = CAT_INFO[offer.cat];
  const price = won(product.price);
  // 저장한 프로필의 부가 필드가 주문에 섞이지 않도록 허용한 값만 넘긴다.
  const order = input && {birth:input.birth, cal:input.cal, leap:input.leap, time:input.time || undefined,
    city:input.time ? input.city : undefined, gender:input.gender || undefined};
  const invalid=!!order && (relatedSolarDate(order.birth,order.cal,order.leap)>kstYmd() ||
    (kind==='pair' && (!partner || partner>kstYmd())));
  const journey=useToolJourney(offer.cat,order&&!invalid ? JSON.stringify([order,partner]) : null);
  if(invalid)return null;
  const story=order?orderStory(offer.cat,order,{focusId:focus}):null;
  return <section id="reading-offer" className="reading-offer" aria-label={product.name+' 유료 상세 풀이'}>
    <div className="ro-end">여기까지 무료 풀이입니다</div>
    <FunnelObserver journey={journey} event="preview_view"><div className="ro-box">
      <div className="ro-price"><span>유료 · {product.name}</span><strong>{price} · 1회</strong></div>
      <h2>{title || (focus==='card-money'?'내게 재물운이 들어오는 해는 언제일까요?':offer.title)}</h2>
      {story && <p><b>{story.dayName} 일주</b> · {story.story}</p>}
      <p><b>구매 후</b> {kind==='newyear'?'3~12월의 개인 사업운과 분기별 흐름을 읽고 계약·수금 시기를 비교해요.':offer.points.join(' · ')}</p>
      {props.kind==='newyear' && props.children}
      {kind==='annual' && <p>처음 풀이한 절기월부터 열두 달과 양력 2027년 신년 풀이를 함께 읽어요.</p>}
      {kind==='owner' && !order?.gender && <p>태어난 해의 음양과 성별에 따라 대운을 읽는 방향이 달라져요. 10년 풀이를 주문할 때 성별을 선택해 주세요.</p>}
      {kind==='pair' && <p>동업에 관한 풀이입니다. 상대가 유료 풀이에 생년월일을 쓰는 데 동의한 경우에만 주문해 주세요.</p>}
      <ReadingHistory cat={offer.cat} />
      {order ? <DirectOrder journey={journey} key={JSON.stringify([order,partner,kind])} cat={offer.cat} input={order} partner={partner}
        focusId={kind==='owner'?(focus ?? 'card-business'):undefined} onEdit={onEdit}>
        {(open,pending)=><button className="ro-go" type="button" onClick={open}>{pending?'결제 상태 확인하기':price+' · 주문 확인하기'} →</button>}
      </DirectOrder> : <Link className="ro-go" href={'/reading?cat='+offer.cat}>생년월일 입력하고 기본 풀이 먼저 보기 →</Link>}
      <p className="ro-note">{order?'주문 확인 단계에서는 결제되지 않아요.':'다음 화면에서 생년월일을 입력해요.'} 카드 승인 후 전체 풀이가 열리고 <Link href="/vault">내 사주 보관함</Link>에서 다시 볼 수 있어요.{kind==='newyear' && ' PDF로도 저장할 수 있어요.'} 자동 결제는 없습니다.</p>
      <Link className="ro-find" href="/find">이미 결제한 사주 찾기</Link>
    </div>
    </FunnelObserver>
    {more && <a className="ro-more" href={more.href}>{more.label} ↓</a>}
  </section>;
}
