'use client';
import {recordAction} from '@/lib/visit-client';
// 내 사주에 맞는 명당 1위. 순위는 서버가 계산해 주고, 1위는 열람권을 산 뒤에만 내려온다.
import {useRef,useState} from 'react';
import Link from 'next/link';
import {trackFunnel} from '@/lib/funnel-client';
import FunnelObserver,{useToolJourney} from '@/app/_components/FunnelObserver';
import Checkout from '@/app/_components/Checkout';
import type {BuyerState} from '@/app/_components/BuyerFields';
import {startPurchase,requestJSON,PurchaseError,PURCHASE_PENDING} from '@/lib/purchase-client';
import {passBirth,cleanBirth,type BirthPass} from '@/lib/birth-pass';
import {won,PRICE_NEWYEAR,PRICE_DECADE} from '@/lib/constants';
import {wishes,type Wish} from '@/lib/lucky-guides';

export type TopDay={ymd:string;dow:string;ganji:string;reason:string};
export type TopData={
  open:boolean;admin?:boolean;price:number;year:number;
  rest:{name:string;primary:number}[];
  tease:{element:string;kind:string};
  first?:{name:string;primary:number;days:TopDay[]};
};
export const TOP_PRODUCT='개운 명당 1위 열람권';

const FAIL='추천 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
// 결제창으로 떠나기 전에 생년월일과 소원을 이 탭에만 적어 둔다. 돌아오면 같은 화면을 다시 연다.
const RETURN_KEY='nakchal_top1_return';
export function keepTopReturn(birth:BirthPass,wish:Wish){try{sessionStorage.setItem(RETURN_KEY,JSON.stringify({birth,wish}));}catch{}}
export function takeTopReturn():{birth:BirthPass;wish:Wish}|null{
  try{
    const raw=sessionStorage.getItem(RETURN_KEY);sessionStorage.removeItem(RETURN_KEY);
    const v=JSON.parse(raw||'null');const birth=cleanBirth(v?.birth);
    return birth&&wishes.includes(v.wish)?{birth,wish:v.wish}:null;
  }catch{return null;}
}

export async function loadTop(birth:BirthPass,wish:Wish):Promise<TopData>{
  const {ok,data}=await requestJSON('/api/myeongdang/top',{birth:birth.birth,cal:birth.cal,leap:birth.leap,time:birth.time||null,city:birth.city,wish}).catch(()=>({ok:false,data:null}));
  if(!ok||!data?.tease)throw new Error(data?.message||FAIL);
  return data;
}

// 잠긴 1위 카드와 결제 확인창.
export function TopLock({top,wish,birth,reload}:{top:TopData;wish:Wish;birth:BirthPass;reload:()=>Promise<TopData|null>}){
  const journey=useToolJourney('myeongdangTop',top.admin?null:JSON.stringify([birth,wish]));
  const [owned,setOwned]=useState(false);
  const [modal,setModal]=useState(false);
  const [buyer,setBuyer]=useState<BuyerState>({name:'',phone:'',agree:false});
  const [consent,setConsent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [recovery,setRecovery]=useState(false);
  const paying=useRef(false);
  async function check(){
    recordAction('check_again');
    setBusy(true);
    try{const next=await reload();if(next?.open){trackFunnel(journey,'paid_open');setModal(false);setError('');setRecovery(false);}else setError(owned?'이 성함과 번호로 산 기록이 있어요. 구매 기록 찾기에서 성함과 번호를 확인하면 이 기기에서도 열립니다.':PURCHASE_PENDING);}
    finally{setBusy(false);}
  }
  async function pay(){
    if(paying.current||recovery)return;
    paying.current=true;setBusy(true);setError('');
    let confirmed=false,leaving=false;
    try{
      keepTopReturn(birth,wish);
      const outcome=await startPurchase({sku:'myeongdangTop',birth:birth.birth,cal:birth.cal,leap:birth.leap,buyerName:buyer.name,buyerPhone:buyer.phone,agree:buyer.agree},journey,top.price);
      if(outcome==='redirect'){leaving=true;return;}
      if(outcome==='cancelled'){setError('결제창을 닫았습니다. 2위와 3위는 그대로 볼 수 있어요.');return;}
      confirmed=true;
      const next=await reload();
      if(!next?.open)throw new PurchaseError(PURCHASE_PENDING,true);
      trackFunnel(journey,'paid_open');
      setModal(false);
    }catch(e){
      setError(e instanceof Error?e.message:PURCHASE_PENDING);
      setRecovery(confirmed||(e instanceof PurchaseError&&e.recover));
      setOwned(!confirmed&&e instanceof PurchaseError&&e.recover);
    }finally{if(!leaving){setBusy(false);paying.current=false;}}
  }
  return <>
    <FunnelObserver journey={journey} event="preview_view"><div className="md-row md-recommend md-locked">
      <span className="md-place-no">1<span>위</span></span>
      <span className="md-veil" aria-hidden="true"><b>?</b></span>
      <span className="md-rowcopy">
        <span className="md-area">{top.tease.element} 기운 · {top.tease.kind}</span>
        <b>나에게 맞는 {top.year}년 최고의 자리</b>
        <span className="md-reason">내 사주에서 가장 적은 {top.tease.element} 기운을 채울 {top.tease.kind} 가운데 내 사주와 {wish}에 맞춰 뽑은 세 곳 중 첫째 자리입니다.</span>
        <span className="md-gives">열면 1위 장소와 선정 이유, {top.year}년 열두 달의 방문하기 좋은 날을 함께 보여 드려요. 소원을 바꿔도 다시 결제하지 않아요. 열람권은 이 생년월일 한 명분입니다.</span>
        <button className="md-primary" onClick={()=>{recordAction('top_cta');if(!recovery)setError('');setModal(true);}}>{won(top.price)} · 명당 1위 주문 확인</button>
        <Link className="md-find" onClick={()=>recordAction('find_order')} href="/find">이미 구매하셨나요? 구매 기록 찾기</Link>
      </span>
    </div>
    </FunnelObserver>
    {modal&&<Checkout journey={journey} name={TOP_PRODUCT} price={top.price} subject="입력한 생년월일과 고른 소원 기준"
      details={['내 사주에 맞는 명당 1위와 선정 이유',top.year+'년 열두 달의 방문하기 좋은 날','소원 여덟 가지 모두의 1위 (추가 결제 없음)','이 생년월일 한 명분 (다른 사주는 따로 결제)']}
      buyer={buyer} setBuyer={p=>setBuyer(v=>({...v,...p}))} consent={consent} setConsent={setConsent} busy={busy}
      error={error} recovery={recovery} onPay={()=>pay()} onClose={()=>setModal(false)} onCheck={check}/>}
  </>;
}

// 1위를 연 뒤: 한 해 방문일과, 같은 생년월일로 이어서 볼 수 있는 풀이.
export function TopAfter({top,place,birth}:{top:TopData;place:string;birth:BirthPass}){
  if(!top.first)return null;
  const carry=()=>{passBirth(birth);};
  return <section className="md-after">
    {top.admin&&<p className="md-admin" role="status">관리자 권한으로 열람 중입니다. 결제 없이 열렸어요.</p>}
    <span className="md-kicker">{top.year}년 방문 달력</span>
    <h2>{place}, 언제 가면 좋을까요?</h2>
    <p>{top.year}년 열두 달에서 달마다 하루씩 골랐어요. 내 일지와 부딪히는 날과 전통 택일에서 피하는 날은 뺐습니다.</p>
    <ul className="md-year">{top.first.days.map(d=><li key={d.ymd}>
      <time dateTime={d.ymd}>{Number(d.ymd.slice(5,7))}월 {Number(d.ymd.slice(8))}일 ({d.dow})</time><span>{d.ganji} · {d.reason}</span>
    </li>)}</ul>
    <small>휴무·예약·날씨는 반영되지 않아요. 방문 전 운영 여부를 확인하세요.</small>
    <h3>어디로 갈지 정했다면, 이제 언제 움직일지 볼 차례예요</h3>
    <p>{top.year}년 달마다의 사업운과 앞으로 10년의 재물운도 같은 생년월일로 이어서 볼 수 있어요. 방금 넣은 생년월일이 그대로 넘어가요.</p>
    <div className="md-nextread">
      <Link href="/reading?cat=newyear&bp=1" onClick={()=>{recordAction('next_year');carry();}}>
        <b>{top.year}년 신년 사업운</b>
        <span>새 거래, 재계약, 수금 시기를 분기별로 읽어요. 1~2월은 무료로 먼저 봅니다.</span>
        <em>{won(PRICE_NEWYEAR)} · 무료 부분부터 보기 →</em>
      </Link>
      <Link href="/reading?cat=decade&bp=1" onClick={()=>{recordAction('next_decade');carry();}}>
        <b>10년 재물운과 사업 대운</b>
        <span>올해부터 10년을 한 해씩 읽어요. 올해는 무료로 먼저 봅니다.</span>
        <em>{won(PRICE_DECADE)} · 무료 부분부터 보기 →</em>
      </Link>
    </div>
  </section>;
}
