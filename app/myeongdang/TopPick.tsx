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
import {VisitPlan} from './SpotReading';
import {ZHI} from '@/lib/manse-core';
import {DayReading,ShortDates,YearDates,visitLabel} from './VisitDates';
import type {Place} from '@/lib/lucky-places';
import {forVisit,visitDays,type VisitDay} from '@/lib/lucky-calendar';
import {wishLabel} from '@/lib/lucky-reading';
import {elements,type Reading} from '@/lib/lucky-visit';
import type {Terrain} from '@/lib/lucky-background';
import {cleanBirth,type BirthPass} from '@/lib/birth-pass';
import {won} from '@/lib/constants';
import {wishes,type Wish} from '@/lib/lucky-guides';

export type TopData={
  open:boolean;admin?:boolean;price:number;year:number;
  rest:{name:string;primary:number}[];
  tease:{element:string;kind:string;scene:string;background:string;reason:string;terrain:Terrain;
    preview:{why:string;ritual:string;prayer:string;after:string};
    selection:{total:number;clash:number;avoided:number;eligible:number;months:number}};
  first?:{name:string;primary:number;days:VisitDay[];onsite:string;source?:string};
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
export function TopLock({top,wish,birth,reload,r}:{top:TopData;r:Reading;wish:Wish;birth:BirthPass;reload:()=>Promise<TopData|null>}){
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
    <section className="md-first md-locked">
      <header className="md-landscape">
        <span className="md-seal">1위</span><div><span>{wishLabel(wish)} · 나와 가장 잘 맞는 명당</span>
        <h2>{top.tease.scene}</h2></div>
      </header>
      <VisitPlan top={top} r={r} wish={wish}/>
      <FunnelObserver journey={journey} event="preview_view"><div className="md-unseal">
        <h3>내 명당의 이름과 방문일이 궁금하다면</h3>
        <p>1위 장소와 사진, 지도, 그곳에서 해볼 일과 {top.year}년 매달 방문하기 좋은 날짜와 그날을 고른 이유를 확인하세요.</p>
        <small>이 생년월일 한 명분 · 한 번 결제로 소원 8가지 모두 열람</small>
        <button className="md-primary" onClick={()=>{recordAction('top_cta');if(!recovery)setError('');setModal(true);}}>{won(top.price)} · 명당 1위 주문 확인</button>
        <Link className="md-find" onClick={()=>recordAction('find_order')} href="/find">이미 구매하셨나요? 구매 기록 찾기</Link>
      </div></FunnelObserver>
    </section>
    {modal&&<Checkout journey={journey} name={TOP_PRODUCT} price={top.price} subject="입력한 생년월일과 고른 소원 기준"
      details={['내 사주에 맞는 명당 1위와 선정 이유',top.year+'년 열두 달의 방문하기 좋은 날','소원 여덟 가지 모두의 1위 (추가 결제 없음)','이 생년월일 한 명분 (다른 사주는 따로 결제)']}
      buyer={buyer} setBuyer={p=>setBuyer(v=>({...v,...p}))} consent={consent} setConsent={setConsent} busy={busy}
      error={error} recovery={recovery} onPay={()=>pay()} onClose={()=>setModal(false)} onCheck={check}/>}
  </>;
}

// 1위를 연 뒤: 한 해 방문일과, 같은 생년월일로 이어서 볼 수 있는 풀이.
const branches='자축인묘진사오미신유술해';
export function TopAfter({top,place,today,reading,wish}:{wish:Wish;top:TopData;place:Place;today:string;reading:Reading}){
  const [weekend,setWeekend]=useState(false);
  if(!top.first)return null;
  const {primary:i,days}=top.first;
  const next=days.find(d=>d.ymd>=today);
  const options=today?visitDays(today,forVisit(reading,place,wish,i),weekend,new Set(days.map(d=>d.ymd))):[];
  return <section className="md-after">
    {top.admin&&<p className="md-admin" role="status">관리자 권한으로 열람 중입니다. 결제 없이 열렸어요.</p>}
    <span className="md-kicker">{top.year}년 · {wishLabel(wish)}</span>
    <h2>{place.name}, 언제 가면 좋을까요?</h2>
    {next&&<div className="md-nextdate">
      <strong>가장 가까운 월별 추천일</strong>
      <time dateTime={next.ymd}>{visitLabel(next)} · {next.ganji}</time>
      <DayReading day={next}/>
    </div>}
    <p>태어난 날의 아래 글자 {ZHI[reading.branch]}({branches[reading.branch]})와 부딪히는 {ZHI[(reading.branch+6)%12]}({branches[(reading.branch+6)%12]})일과 전통 택일에서 피하는 날을 뺐어요. 남은 {top.tease.selection.eligible}일 중 내게 적은 {elements[i].name} 기운, 소원과 이곳의 풍경이 얼마나 잘 맞는지 살폈어요. 조건이 같으면 주말을 먼저 골랐어요.</p>
    <h3>{top.year}년 월별 추천일</h3>
    <p>한 달에 하루씩 골랐어요. 열두 날 중 편한 날을 골라 그달의 한마디를 떠올려 보세요.</p>
    <YearDates days={days} wish={wish} next={next}/>
    <div className="md-line"><h3>한 달 안에 가고 싶다면</h3><label className="md-check"><input type="checkbox" checked={weekend} onChange={e=>{recordAction('weekend');setWeekend(e.target.checked)}}/>주말만</label></div>
    <p>내일부터 30일 중 월별 추천일과 겹치지 않는 날이에요.</p>
    <ShortDates days={options}/>
    {!options.length&&<p>이 기간에 더 추천할 날이 없어요. 위 달력의 다음 방문일도 살펴보세요.</p>}
    <small>한국 날짜 기준입니다. 휴무·예약·날씨는 방문 전에 확인하세요.</small>
  </section>;
}
