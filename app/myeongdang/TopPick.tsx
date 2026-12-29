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
import {GAN,ZHI,GAN_EL,ZHI_EL} from '@/lib/manse-core';
import {visitQuestion} from '@/lib/lucky-month';
import {wishLabel} from '@/lib/lucky-reading';
import {elements,visitDays,dateReason,type Reading} from '@/lib/lucky-visit';
import type {Terrain} from '@/lib/lucky-background';
import {cleanBirth,type BirthPass} from '@/lib/birth-pass';
import {won} from '@/lib/constants';
import {wishes,type Wish} from '@/lib/lucky-guides';

export type TopDay={ymd:string;dow:string;ganji:string;reason:string};
export type TopData={
  open:boolean;admin?:boolean;price:number;year:number;
  rest:{name:string;primary:number}[];
  tease:{element:string;kind:string;scene:string;background:string;reason:string;terrain:Terrain;
    preview:{why:string;ritual:string;prayer:string;after:string};
    selection:{total:number;clash:number;avoided:number;eligible:number;months:number}};
  first?:{name:string;primary:number;days:TopDay[];onsite:string;source?:string};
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
        <p>1위 장소와 사진, 지도, 그곳에서 해볼 일과 {top.year}년 열두 달의 방문일을 열어 보세요.</p>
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
const dayImage=['곧게 뻗는 나무','천천히 뻗어 가는 덩굴','멀리 비추는 해','가까운 곳을 밝히는 등불','흔들림 없는 산','씨앗을 품은 밭','다듬을수록 단단해지는 쇠','세공한 보석','넓게 흐르는 강','흙을 적시는 이슬'];
const prompts=['이번 달에 새로 시작해 보고 싶은 일','매일 조금씩 이어 갈 일','세상에 꺼내고 싶은 마음','조용히 응원하고 싶은 사람','내가 지키고 싶은 기준','정성 들여 돌보고 싶은 것','이제 그만 내려놓을 걱정','소중히 간직할 기억','다르게 풀어 보고 싶은 고민','나를 쉬게 해 줄 작은 습관'];
function dayText(d:TopDay,i:number){
  const g=GAN.findIndex(x=>x===d.ganji[0]), z=ZHI.findIndex(x=>x===d.ganji[1]);
  const stem=GAN_EL[g],branch=ZHI_EL[z];
  if(stem===i)return dayImage[g]+' 같은 날이에요. '+prompts[g]+(g===3?' 한 명을 떠올려 보세요.':' 한 가지를 마음에 담아 보세요.');
  if(branch===i)return '날의 두 번째 글자 '+d.ganji[1]+'에 '+elements[i].name+' 기운이 있어요.';
  if((stem+1)%5===i)return elements[stem].name+' 기운이 '+elements[i].name+' 기운을 북돋는 날로 봐요.';
  return '태어난 날의 지지와 충하지 않는 날이에요.';
}
export function TopAfter({top,place,today,reading,wish}:{wish:Wish;top:TopData;place:string;today:string;reading:Reading}){
  const [weekend,setWeekend]=useState(false);
  if(!top.first)return null;
  const {primary:i,days}=top.first;
  const next=days.find(d=>d.ymd>=today);
  const options=today?visitDays(today,reading.branch,i,weekend).filter(d=>!days.some(day=>day.ymd===d.ymd)):[];
  const e=elements[i];
  const format=(d:TopDay)=>Number(d.ymd.slice(5,7))+'월 '+Number(d.ymd.slice(8))+'일 ('+d.dow+')';
  return <section className="md-after">
    {top.admin&&<p className="md-admin" role="status">관리자 권한으로 열람 중입니다. 결제 없이 열렸어요.</p>}
    <span className="md-kicker">{top.year}년 · 나를 위한 방문일</span>
    <h2>{place}, 언제 가면 좋을까요?</h2>
    {next&&<div className="md-nextdate">
      <strong>가장 가까운 월별 추천일</strong>
      <time dateTime={next.ymd}>{format(next)} · {next.ganji}</time>
      <p>내 사주에 {reading.counts[i]===0?'드러나지 않는':reading.counts[i]+'번만 나오는'} <b>{e.name}({e.hanja}) 기운</b>과 이곳의 풍경을 함께 떠올릴 수 있는 날을 찾았어요.
      {GAN_EL[GAN.findIndex(x=>x===next.ganji[0])]===i&&<> 이날의 첫 글자 <b>{next.ganji[0]}({'갑을병정무기경신임계'[GAN.findIndex(x=>x===next.ganji[0])]})</b>는 오행에서 {e.name}에 해당해요.</>}</p>
      <p>{dayText(next,i)}</p>
    </div>}
    <p>태어난 날의 두 번째 글자는 {ZHI[reading.branch]}({branches[reading.branch]})예요. 전통적으로 이 글자와 부딪힌다고 보는 {ZHI[(reading.branch+6)%12]}({branches[(reading.branch+6)%12]})일과 택일에서 꺼리는 날을 제외했어요. 남은 {top.tease.selection.eligible}일 중 {e.name} 기운이 잘 드러나는 날을 우선하고, 조건이 같으면 주말을 먼저 골랐어요.</p>
    <h3>{top.year}년 월별 추천일</h3>
    <p>방문할 달에 적힌 한마디를 마음에 담아 보세요. 열두 번 모두 찾아갈 필요는 없어요.</p>
    <ul className="md-year">{days.map(d=><li key={d.ymd} data-next={d===next}>
      <time dateTime={d.ymd}>{format(d)}</time><span>{d.ganji} · {d.reason.startsWith('일간에')?dayImage[GAN.findIndex(x=>x===d.ganji[0])]:d.reason}</span>
      <div className="md-month-q">{visitQuestion(wish,d.ymd)}</div>
    </li>)}</ul>
    <div className="md-line"><h3>한 달 안에 가고 싶다면</h3><label className="md-check"><input type="checkbox" checked={weekend} onChange={e=>{recordAction('weekend');setWeekend(e.target.checked)}}/>주말만</label></div>
    <p>월별 추천일에 가기 어렵다면 내일부터 30일 안에 이런 날도 있어요.</p>
    {options.map(d=><p key={d.ymd}><b>{format(d)} · {d.ganji}</b>　{dateReason(d,i)}</p>)}
    {!options.length&&<p>이 기간에 더 추천할 날이 없어요. 위 달력의 다음 방문일도 살펴보세요.</p>}
    <small>한국 날짜 기준입니다. 휴무·예약·날씨는 방문 전에 확인하세요.</small>
  </section>;
}
