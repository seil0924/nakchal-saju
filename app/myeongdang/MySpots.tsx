'use client';
import {recordAction} from '@/lib/visit-client';
import {trackPassReturn} from '@/lib/funnel-client';
import {useEffect,useRef,useState} from 'react';
import BirthCity from '@/app/_components/BirthCity';
import SavedBirth from '@/app/_components/SavedBirth';
import {readBirthPass,type BirthPass} from '@/lib/birth-pass';
import {birthDateError,readNumericBirth,relatedSolarDate,validBirthTime} from '@/lib/reading-input';
import {chartFromInput} from '@/lib/preview';
import {kstYmd} from '@/lib/kst';

import {wishes,type Wish} from '@/lib/lucky-guides';
import {wishesText} from '@/lib/lucky-fit';
import {places,type Place} from '@/lib/lucky-places';
import {balance,closest,elements,type Reading} from '@/lib/lucky-visit';
import {loadTop,TopLock,TopAfter,type TopData,takeTopReturn} from './TopPick';
import {BrowserView,NearMap,LocationChoice,SpotDialog,RankRow,Scoring,Photo,Credit,type Origin,type OpenPlace} from './SpotViews';

const clean:BirthPass={birth:'',cal:'solar',leap:false};
type Tab='mine'|'ranking'|'map';
type Pick={p:Place;w:Wish|'';primary?:number};
const hero=places.find(p=>p.name==='남해 보리암')!;

export default function MySpots(){
  const [tab,setTab]=useState<Tab>('mine');
  const [form,setForm]=useState(clean);
  const [editing,setEditing]=useState(false);
  const [reading,setReading]=useState<Reading|null>(null);
  const [error,setError]=useState('');
  const [today,setToday]=useState('');
  const [wish,setWish]=useState<Wish|''>('');
  const [origin,setOrigin]=useState<Origin|null>(null);
  const [locating,setLocating]=useState(false);
  const [message,setMessage]=useState('');
  const [pick,setPick]=useState<Pick|null>(null);
  const [around,setAround]=useState<Place|null>(null);
  const [any,setAny]=useState(false);
  const [showMap,setShowMap]=useState(false);
  const [useGPS,setGPS]=useState(true);
  const [top,setTop]=useState<TopData|null>(null);
  const [topError,setTopError]=useState('');
  const [paid,setPaid]=useState<''|'restored'|'empty'>('');
  const asked=useRef(0);
  const request=useRef(0);
  const stage=useRef<HTMLDivElement>(null);
  const auto=useRef(false);
  useEffect(()=>{
    if(paid==='restored' && top && !top.admin)trackPassReturn('myeongdangTop',top.open?'paid_open':'payment_pending');
  },[paid,top]);
  function focusStage(){
    requestAnimationFrame(()=>{stage.current?.focus({preventScroll:true});stage.current?.scrollIntoView({block:'start'});});
  }
  function navigate(t:Tab){
    setTab(t);setPick(null);setAround(null);
    history.replaceState(history.state,'',location.pathname+(t==='mine'?'':'#'+t));
    focusStage();
  }
  function edit(){
    recordAction('birth_edit');
    setReading(null);setWish('');setEditing(true);setError('');navigate('mine');
  }
  function show(p:BirthPass,scroll=true){
    const problem=birthDateError(p.birth,p.cal,p.leap);
    if(problem||relatedSolarDate(p.birth,p.cal,p.leap)>kstYmd()){
      setError(problem||'오늘까지의 생년월일을 입력하세요.');return;
    }
    if(p.time && !validBirthTime(p.time)){setError('출생 시각을 확인해 주세요.');return;}
    const chart=chartFromInput(p.birth,p.time||null,p.cal,p.leap,p.time?p.city:undefined);
    if(!chart){setError('생년월일을 확인해 주세요.');return;}
    const next=balance(chart);
    setForm(p);setError('');setToday(kstYmd());setReading(next);setEditing(false);
    setWish('');
    if(scroll){recordAction('wish_view');focusStage();}
    return true;
  }
  useEffect(()=>{
    if(!auto.current){
      auto.current=true;
      const carried=readBirthPass(location.search);
      if(carried)show(carried,false);
      // 열람권 결제를 마치고 돌아온 경우: 떠나기 전의 생년월일과 소원으로 같은 화면을 다시 연다.
      const paid=new URLSearchParams(location.search).get('paid');
      const back=paid?takeTopReturn():null;
      if(back&&show(back.birth,false)){setWish(back.wish);void fetchTop(back.wish,back.birth);}
      if(paid==='1')setPaid(back?'restored':'empty');
    }
    const sync=()=>{
      const hash=location.hash.slice(1);
      const target=new URLSearchParams(hash).get('spot');
      const p=places.find(place=>place.name===target);
      if(p){setPick({p,w:''});return;}
      setPick(null);
      setTab(hash==='ranking'?'ranking':hash==='map'||hash==='spot-guide'?'map':'mine');
    };
    sync();
    if(places.some(p=>p.name===new URLSearchParams(location.hash.slice(1)).get('spot')))queueMicrotask(()=>recordAction('spot_entry'));
    const refresh=()=>setToday(kstYmd());
    refresh();
    const id=setInterval(refresh,60000);
    window.addEventListener('hashchange',sync);
    window.addEventListener('focus',refresh);
    return ()=>{clearInterval(id);window.removeEventListener('focus',refresh);window.removeEventListener('hashchange',sync);};
  },[]);
  function changeOrigin(p:Origin|null){
    ++request.current;setLocating(false);setOrigin(p);setMessage('');setAround(null);
  }
  function locate(){
    const key=++request.current;
    const fail=()=>{
      if(key!==request.current)return;
      setGPS(false);setLocating(false);
      setMessage('현재 위치를 확인하지 못했어요. 가까운 지역이나 장소를 기준으로 골라 주세요.');
    };
    if(!navigator.geolocation)return fail();
    setLocating(true);setMessage('');
    navigator.geolocation.getCurrentPosition(pos=>{
      if(key!==request.current)return;
      changeOrigin({label:'현재 위치',lat:pos.coords.latitude,lng:pos.coords.longitude});
    },fail,{enableHighAccuracy:false,timeout:9000,maximumAge:120000});
  }
  // 맞춤 순위는 서버가 계산한다. 1위는 열람권이 있을 때만 응답에 실린다.
  async function fetchTop(w:Wish,birth=form){
    const key=++asked.current;
    setTopError('');
    try{
      const data=await loadTop(birth,w);
      if(key===asked.current)setTop(data);
      return data;
    }catch(e){
      if(key===asked.current){recordAction('top_error');setTopError(e instanceof Error?e.message:'추천 결과를 불러오지 못했어요.');}
      return null;
    }
  }
  function decide(w:Wish){
    recordAction('wish');
    setWish(w);setAny(false);setAround(null);setShowMap(false);setTop(null);void fetchTop(w);
    if(!origin && useGPS && !locating)locate();
    focusStage();
  }
  const open:OpenPlace=(p,w,primary)=>{recordAction('spot_detail');setPick({p,w,primary});};
  const locationProps={origin,locate,locating,message,changeOrigin};
  const spot=(x:{name:string;primary:number})=>({...places.find(p=>p.name===x.name)!,primary:x.primary});
  const first=top?.first?spot(top.first):null;
  const rest=top?top.rest.map(spot):[];
  const kinds=top?Array.from(new Set([top.tease.kind,...rest.map(p=>elements[p.primary].kind)])):[];
  const near=origin?closest(origin,any?'':wish,origin.label):[];
  const local=useRef<HTMLElement>(null);
  const matches=reading?.tied.map(i=>elements[i].name).join('·');
  return <>
    <div className="md-title"><h1>개운 명당</h1><span>전국 {places.length}곳 · 순위와 지도 무료</span></div>
    {paid==='empty'&&!wish&&<p className="md-paid" role="status">결제가 끝났어요. 생년월일과 소원을 다시 고르면 나에게 맞는 최고의 자리가 열립니다.</p>}
    <nav className="md-nav" aria-label="개운 명당 둘러보기">
      {(['mine','ranking','map'] as const).map((t,i)=><button key={t} aria-current={tab===t?'page':undefined} onClick={()=>{recordAction(t);navigate(t);}}>{['내 명당 찾기','전국 순위','전국 지도'][i]}</button>)}
    </nav>
    <div ref={stage} className="md-stage" tabIndex={-1}>
    {tab==='mine' ? !reading ? <div className="md-intro">
      <div className="md-hero">
        <Photo p={hero} eager/>
        <div><span>나를 위한 명당 여행</span>
          <h2>내 소원과 사주에 맞는<br/>명당은 어디일까요?</h2>
          <p>나에게 맞는 세 곳과 가까운 세 곳,<br/>방문하기 좋은 날까지 찾아드려요.</p>
          <p className="md-heronote">2027년 명당자리 TOP 5와 맞춤 2위, 3위는 무료예요. 나에게 맞는 2027년 최고의 자리만 열람권으로 엽니다.</p>
        </div>
        <span className="md-caption">경남 남해 · 보리암</span>
      </div>
      <section className="md-start">
        <span className="md-kicker">첫 번째 · 내 사주</span>
        <h2>생년월일을 알려주세요</h2>
      <SavedBirth skip={editing} onNew={()=>setEditing(true)} action="이 생일로 소원 고르기" onUse={p=>{recordAction('birth_saved');setEditing(true);if(!show(p))recordAction('birth_error');}}>
        <form onSubmit={e=>{e.preventDefault();recordAction('birth_submit');if(!show({...form,birth:readNumericBirth(form.birth).date}))recordAction('birth_error');}}>
          <div className="md-line"><label htmlFor="md-birth">생년월일</label>
            <div className="md-toggle">{(['solar','lunar'] as const).map(c=><button type="button" key={c} aria-pressed={c===form.cal} onClick={()=>{setForm({...form,cal:c,leap:false});setError('');}}>{c==='solar'?'양력':'음력'}</button>)}</div>
          </div>
          <input id="md-birth" disabled={!today} inputMode="numeric" autoComplete="bday" placeholder="예시 19800804" value={form.birth}
            onChange={e=>{setError('');setForm({...form,birth:readNumericBirth(e.target.value).digits});}}/>
          {form.cal==='lunar' && <label className="md-check"><input type="checkbox" checked={form.leap} onChange={e=>setForm({...form,leap:e.target.checked})}/> 음력 윤달에 태어났어요</label>}
          <details open={form.time?true:undefined}><summary>태어난 시간과 출생지 입력 (선택)</summary>
            <label>태어난 시간<input aria-label="태어난 시간" type="time" value={form.time??''} onChange={e=>setForm({...form,time:e.target.value})}/></label>
            {form.time && <BirthCity city={form.city} onChange={city=>setForm({...form,city})}/>}
          </details>
          {error && <p role="alert">{error}</p>}
          <button className="md-primary" type="submit" disabled={!today}>내 사주로 소원 고르기 →</button>
          <small>생년월일은 추천 순위를 계산하는 데만 쓰고 저장하지 않아요. 열람권을 사면 알아볼 수 없게 바꾼 표식만 남깁니다. 시간을 모르면 여섯 글자로 봅니다.</small>
        </form>
      </SavedBirth>

        <button className="md-skip" onClick={()=>{recordAction('ranking');navigate('ranking');}}>생년월일 없이 전국 순위 보기 →</button>
      </section>
    </div> : !wish ? <section className="md-box md-intent">
      <div className="md-line"><span className="md-kicker">두 번째 · 소원 선택</span><button className="md-text" onClick={edit}>생년월일 수정</button></div>
      <h2>지금 가장 바라는 것은 무엇인가요?</h2>
      <p>하나만 고르면 내 사주에서 보완할 <strong>{matches} 기운</strong>에 맞춰 추천해요.</p>
      <label className="md-check"><input type="checkbox" checked={!!origin||useGPS} onChange={e=>{if(!e.target.checked)changeOrigin(null);setGPS(e.target.checked)}}/> {origin?origin.label+' 기준으로 가까운 곳도 보기':'위치를 허용해 가까운 명당도 함께 보기'}</label>
      {!origin&&<small>소원을 고를 때 위치 권한을 요청해요. 위치는 이 화면에서만 사용하며, 허용하지 않아도 지역을 고를 수 있어요.</small>}
      <div className="md-wishes">{wishes.map(w=><button key={w} onClick={()=>decide(w)}>
        <i aria-hidden="true">{wishesText[w][0]}</i>
        <span><b>{w==='마음정리'?'마음 정리':w}</b><small>{wishesText[w][1]}</small></span>
      </button>)}</div>
    </section> : <>
      <section className="md-report">
        <div className="md-line"><span className="md-kicker">{wish} · 나의 명당 여행</span>
          <button className="md-text" onClick={()=>{recordAction('wish_edit');setWish('');focusStage();}}>소원 변경</button></div>
        <h2>내 사주에 맞는 명당 TOP 3</h2>
        <p>사주에서 <strong>{matches} 기운</strong>이 {reading.counts[reading.first]}개로 가장 적어요. {kinds.length?kinds.join(', ')+'에서 보완할 기운을 찾아보세요.':''}</p>
        <button className="md-jump" onClick={()=>{recordAction('near_top');local.current?.scrollIntoView({block:'start'});}}>
          <span>{origin?origin.label+'에서 가까운 3곳':locating?'가까운 명당 찾는 중…':'가까운 명당 3곳 찾기'}</span>
          <b>{near[0]?near[0].name+' · '+near[0].km!.toFixed(1)+'km ':''}↓</b>
        </button>
        {paid==='restored'&&top&&<p className="md-paid" role="status">{top.open?'결제가 끝났어요. 나에게 맞는 '+top.year+'년 최고의 자리가 열렸습니다.':'결제 결과를 아직 확인하지 못했어요. 다시 결제하지 말고 잠시 뒤 [다시 불러오기]를 누르거나 구매 기록 찾기에서 확인해 주세요.'}{!top.open&&<button className="md-text" onClick={()=>{recordAction('top_retry');void fetchTop(wish);}}>다시 불러오기</button>}</p>}
        {topError&&<div className="md-topfail" role="alert"><p>{topError}</p><button className="md-text" onClick={()=>{recordAction('top_retry');void fetchTop(wish);}}>다시 불러오기</button></div>}
        {!top&&!topError&&<p className="md-toploading" role="status">내 사주에 맞는 세 곳을 고르는 중…</p>}
        {top&&<div className="md-deck" data-group="best">
          {first?<RankRow p={first} focus={first.primary} n={1} w={wish} open={open} reading={reading} today={today} mode="best"/>
            :<TopLock top={top} wish={wish} birth={form} reload={()=>fetchTop(wish)}/>}
          {rest.map((p,i)=><RankRow key={p.name} p={p} focus={p.primary} n={i+2} w={wish} open={open} reading={reading} today={today} mode="best"/>)}
        </div>}
        {top&&first&&<TopAfter top={top} place={first.name} birth={form}/>}
        <div className="md-line md-explain">
          <details><summary>내 오행과 추천 기준</summary>
            <p>{elements.map((e,i)=>e.name+' '+reading.counts[i]).join(' · ')}</p>
            <p>입력한 사주 {reading.counts.reduce((a,b)=>a+b)}글자에 드러난 오행 개수로 풍경을 골랐어요. 동률은 모두 반영해요. 용신을 판정하는 방식과는 달라요.</p>
            {reading.tied.map(i=><p key={i}><b>{elements[i].name} 기운</b> · {elements[i].text}</p>)}
            <Scoring/>
          </details><button className="md-text" onClick={edit}>생년월일 수정</button>
        </div>
      </section>
      <section ref={local} className="md-local">
        <span className="md-kicker">멀리 가기 어렵다면</span>
        <h2>가까운 명당 TOP 3</h2>
        <LocationChoice {...locationProps}/>
        {origin&&<>
          <div className="md-line"><span>{any?'전체 장소':wish+' 명당'} 중 직선거리순</span>
            <button className="md-text" onClick={()=>setAny(v=>!v)}>{any?wish+'만 보기':'소원 관계없이 보기'}</button></div>
          <div className="md-localrows" data-group="near">{near.map((p,i)=><RankRow key={p.name} p={p} km={p.km} n={i+1} w={any?'':wish} open={open} reading={reading} today={today}/>)}</div>
          <button className="md-skip" onClick={()=>{if(!showMap)recordAction('near_map');setShowMap(x=>!x);}}>{showMap?'지도 접기':'가까운 세 곳 지도에서 보기'}</button>
          {showMap&&<NearMap items={near} open={open} w={any?'':wish}/>}
        </>}
      </section>
      <div className="md-next"><button onClick={()=>{recordAction('ranking');navigate('ranking');}}>전국 순위 보기</button><button onClick={()=>{recordAction('map');navigate('map');}}>전국 지도 보기</button></div>
    </> : <BrowserView key={tab} tab={tab} open={open} around={around} locationProps={locationProps}/>}
    </div>
    {pick && <SpotDialog key={pick.p.name} {...pick} reading={reading} today={today} origin={origin}
      close={()=>{recordAction('spot_close');setPick(null);if(location.hash.startsWith('#spot='))history.replaceState(history.state,'',location.pathname);}}
      start={()=>{recordAction('visit_date');navigate('mine');}} nearby={()=>{
        recordAction('nearby');
        navigate('map');changeOrigin({...pick.p,label:pick.p.name});setAround(pick.p);
      }}/>}
    <details className="md-credits"><summary>사진 출처와 이용 조건</summary>
      <p>위키미디어 공용 사진과 축소본을 사용했습니다. 사진마다 제공자의 이용 조건이 적용됩니다. 화면 비율에 따라 일부가 잘려 보여요.</p>
      {places.map(p=><Credit key={p.name} p={p}/>)}
    </details>
  </>;
}
