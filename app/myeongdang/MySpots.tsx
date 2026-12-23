'use client';
import dynamic from 'next/dynamic';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import BirthCity from '@/app/_components/BirthCity';
import SavedBirth from '@/app/_components/SavedBirth';
import {readBirthPass,type BirthPass} from '@/lib/birth-pass';
import {birthDateError,readNumericBirth,relatedSolarDate,validBirthTime} from '@/lib/reading-input';
import {chartFromInput} from '@/lib/preview';
import {kstYmd} from '@/lib/kst';
import {wishes} from '@/lib/lucky-guides';
import {places,regions} from '@/lib/lucky-places';
import {balance,elements,findSpots,symbols,visitDays,type Point} from '@/lib/lucky-visit';

const SpotMap=dynamic(()=>import('./SpotMap'),{ssr:false,loading:()=> <div className="md-leaf">지도를 불러오는 중…</div>});
const topics=['성장','새 출발','기반 다지기','결단','휴식'];
const distance=(n:number|null)=>n===null?'':n<0.1?'100m 이내':n.toFixed(1)+'km';
const clean:BirthPass={birth:'',cal:'solar',leap:false};

export default function MySpots(){
  const [form,setForm]=useState(clean);
  const [reading,setReading]=useState<ReturnType<typeof balance>|null>(null);
  const [error,setError]=useState('');
  const [today,setToday]=useState('');
  const [tag,setTag]=useState('');
  const [region,setRegion]=useState('');
  const [stories,setStories]=useState(false);
  const [wish,setWish]=useState('');
  const [prayer,setPrayer]=useState(false);
  const [search,setSearch]=useState('');
  const [origin,setOrigin]=useState<(Point & {label:string})|null>(null);
  const [locating,setLocating]=useState(false);
  const [message,setMessage]=useState('');
  const [copyFallback,setCopyFallback]=useState('');
  const [copied,setCopied]=useState('');
  const [selection,setSelection]=useState('');
  const [count,setCount]=useState(8);
  const [weekend,setWeekend]=useState(false);
  const [editing,setEditing]=useState(false);
  const request=useRef(0);
  const result=useRef<HTMLElement>(null);
  const mapTop=useRef<HTMLDivElement>(null);
  const auto=useRef(false);
  const detail=useRef<HTMLElement>(null);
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
    setTag(elements[next.first].name);setSearch('');setSelection('');setCount(8);
    if(scroll) requestAnimationFrame(()=>{result.current?.focus({preventScroll:true});result.current?.scrollIntoView({block:'start'});});
  }
  useEffect(()=>{
    if(!auto.current){
      auto.current=true;
      const carried=readBirthPass(location.search);
      if(carried)show(carried,false);
    }
    // 공유 링크에는 공개 장소명만 둔다. 입력값, 위치와 필터는 공유하지 않는다.
    function openSharedSpot(){
      const name=new URLSearchParams(location.hash.slice(1)).get('spot');
      if(!name||!places.some(p=>p.name===name))return;
      setRegion('');setTag('');setPrayer(false);setStories(false);setSearch('');setWish('');
      setSelection(name);
      requestAnimationFrame(()=>detail.current?.scrollIntoView({block:'start'}));
    }
    openSharedSpot();
    window.addEventListener('hashchange',openSharedSpot);
    const refresh=()=>setToday(kstYmd());
    const id=setInterval(refresh,60000);
    window.addEventListener('focus',refresh);
    return ()=>{window.removeEventListener('hashchange',openSharedSpot);clearInterval(id);window.removeEventListener('focus',refresh);};
  },[]);
  const items=useMemo(()=>findSpots(region,tag,search,origin,prayer,wish,stories),[region,tag,search,origin,prayer,wish,stories]);
  const active=items.find(p=>p.name===selection)??items[0];
  useEffect(()=>{
    if(!copied)return;
    const timer=setTimeout(()=>setCopied(''),2200);
    return ()=>clearTimeout(timer);
  },[copied]);
  useEffect(()=>setCopyFallback(''),[active?.name]);
  const choose=useCallback((name:string)=>setSelection(name),[]);
  const matched=reading?.tied.find(i=>active?.tags.includes(elements[i].name) && (!tag||tag===elements[i].name));
  const el=matched??reading?.first??-1;
  const focus=tag||(matched!==undefined?elements[matched].name:active?.tags[0]);
  const days=reading && today?visitDays(today,reading.branch,el,weekend):[];
  function resetChoice(){setSelection('');setCount(8);}
  function clearLocation(){++request.current;setOrigin(null);setMessage('');setLocating(false);resetChoice();}
  function nearby(){
    if(!navigator.geolocation){setMessage('위치 기능을 사용할 수 없어요. 지역을 고른 뒤 장소에서 주변을 찾아보세요.');return;}
    const key=++request.current;
    setLocating(true);setMessage('');
    navigator.geolocation.getCurrentPosition(pos=>{
      if(key!==request.current)return;
      setOrigin({label:'현재 위치',lat:pos.coords.latitude,lng:pos.coords.longitude});
      setRegion('');setSearch('');resetChoice();setLocating(false);
    },()=>{
      if(key!==request.current)return;
      setLocating(false);setMessage('현재 위치를 확인하지 못했어요. 지역을 고르고 원하는 장소에서 ‘이곳 주변 보기’를 누르세요.');
    },{enableHighAccuracy:false,timeout:9000,maximumAge:120000});
  }
  return <>
    {!reading ? <section className="md-box md-start">
      <h2>내게 필요한 오행 찾기</h2>
      <SavedBirth skip={editing} onNew={()=>setEditing(true)} action="내 명당 무료로 보기" onUse={p=>{setEditing(true);show(p);}}>
        <form onSubmit={e=>{e.preventDefault();show({...form,birth:readNumericBirth(form.birth).date});}}>
          <div className="md-line"><label htmlFor="md-birth">생년월일</label>
            <div className="md-toggle">{(['solar','lunar'] as const).map(c=><button type="button" key={c} aria-pressed={c===form.cal} onClick={()=>{setForm({...form,cal:c,leap:false});setError('');}}>{c==='solar'?'양력':'음력'}</button>)}</div>
          </div>
          <input id="md-birth" inputMode="numeric" autoComplete="bday" placeholder="예시 19800804" value={form.birth}
            onChange={e=>{setError('');setForm({...form,birth:readNumericBirth(e.target.value).digits});}}/>
          {form.cal==='lunar' && <label className="md-check"><input type="checkbox" checked={form.leap} onChange={e=>setForm({...form,leap:e.target.checked})}/> 음력 윤달에 태어났어요</label>}
          <details open={form.time?true:undefined}><summary>태어난 시간과 출생지 입력 (선택)</summary>
            <label>태어난 시간<input aria-label="태어난 시간" type="time" value={form.time??''} onChange={e=>setForm({...form,time:e.target.value})}/></label>
            {form.time && <BirthCity city={form.city} onChange={city=>setForm({...form,city})}/>}
          </details>
          {error && <p role="alert">{error}</p>}
          <button className="md-primary" type="submit">내 명당과 방문일 무료로 보기 →</button>
          <small>생년월일은 이 화면에서만 계산해요. 시간을 모르면 여섯 글자로 봅니다.</small>
        </form>
      </SavedBirth>
      <a className="md-skip" href="#spot-guide">생년월일 없이 전국 지도 보기 ↓</a>
    </section> : <section className="md-box" ref={result} tabIndex={-1}>
      <div className="md-line"><h2>내 사주에서 보완할 오행</h2>
        <button className="md-text" onClick={()=>{setReading(null);setTag('');setEditing(true);resetChoice();}}>다시 입력</button></div>
      <div className="md-counts">{elements.map((e,i)=><button key={e.name} style={{color:e.color}}
        aria-pressed={tag===e.name} onClick={()=>{setTag(e.name);setSearch('');resetChoice();}}>
        <b>{e.hanja}</b>{e.name} {reading.counts[i]}</button>)}</div>
      <p>사주 {reading.counts.reduce((a,b)=>a+b)}글자에서 <strong>{reading.tied.map(i=>elements[i].name).join('·')} 기운</strong>이 {reading.counts[reading.first]}개로 가장 적어요. {reading.tied.length>1?'동률이라 목·화·토·금·수 순서로 첫 오행을 먼저 보여드려요.':''}</p>
      <div className="md-reasons">{reading.tied.map(i=><div key={i}><h3 style={{color:elements[i].color}}>{elements[i].name} · {elements[i].kind}</h3>
        <p>{elements[i].text}</p></div>)}</div>
      <small>원국에 드러난 오행 개수로 고른 나들이 제안입니다. 용신 판정과는 달라요.</small>
    </section>}
    <section id="spot-guide" className="md-box">
      <h2>어떤 소원을 빌고 싶으세요?</h2>
      <div className="md-wishes" role="group" aria-label="소원별 장소">
        {['',...wishes].map(w=><button key={w} aria-pressed={wish===w}
          onClick={()=>{setWish(w);resetChoice();}}>{w==='마음정리'?'마음 정리':w||'모든 소원'}</button>)}
      </div>
      <small>소원과 오행을 함께 고르면 두 가지가 모두 맞는 곳을 찾아요. 소원 분류는 낙찰사주의 나들이 제안이에요.</small>
      <div className="md-location">
        <button type="button" disabled={locating} onClick={nearby}>{locating?'위치 확인 중…':'◎ 내 위치에서 가까운 순'}</button>
        <select aria-label="방문 지역" value={region} onChange={e=>{setRegion(e.target.value);setSearch('');resetChoice();setMessage('');}}>
          <option value="">전국</option>{regions.map(r=><option key={r}>{r}</option>)}</select>
      </div>
      <small>위치는 버튼을 눌러 허용할 때만 기기에서 거리 계산에 쓰며 저장하지 않아요. 지도 제공자에게는 표시한 지도 영역이 전달돼요.</small>
      {message && <p role="status">{message}</p>}
      {origin && <div className="md-line"><strong>{origin.label} 기준 · 직선거리</strong><button className="md-text" onClick={clearLocation}>기준 해제</button></div>}
      <div className="md-tags" role="group" aria-label="오행별 장소">
        <button aria-pressed={!tag} onClick={()=>{setTag('');resetChoice();}}>전체</button>
        {elements.map((e,i)=><button key={e.name} aria-pressed={tag===e.name} onClick={()=>{setTag(e.name);resetChoice();}}>
          {reading?.tied.includes(i)?'★ ':''}{e.name} · {topics[i]}</button>)}
      </div>
      <label className="md-check"><input type="checkbox" checked={prayer} onChange={e=>{setPrayer(e.target.checked);resetChoice();}}/> 사찰·기도처만 보기</label>
      <div><label className="md-check"><input type="checkbox" checked={stories} onChange={e=>{setStories(e.target.checked);resetChoice();}}/> 전설·유래가 있는 곳만 보기</label></div>
      <input type="search" aria-label="지역 또는 명당 검색" placeholder="예시  복돼지, 입찰, 가족, 소원바위" value={search} onChange={e=>{setSearch(e.target.value);resetChoice();}}/>
      <div className="md-line"><b aria-live="polite">{items.length}곳 {tag?'· '+elements.find(e=>e.name===tag)?.kind:''}</b>
        <button className="md-text" onClick={()=>{setSearch('');setTag('');setRegion('');setPrayer(false);setStories(false);setWish('');clearLocation();}}>전체 초기화</button></div>
      {active ? <>
        <small>지도에서 숫자를 누르면 확대되고, 오행 글자를 누르면 장소가 열려요.</small>
        <div ref={mapTop} className="md-frame">
          <SpotMap items={items} selected={selection} choose={choose} tag={tag}/>
          <article ref={detail} className="md-picked" aria-live="polite">
            <small>{active.area}　{active.tags.split('').join(' · ')} {matched!==undefined?' · 내 오행과 맞아요':''}</small>
            <h3>{active.name} {active.km!==null && <em>{distance(active.km)}</em>}</h3>
            <div className="md-story">
              <b>{active.guide.wish==='마음정리'?'마음 정리':active.guide.wish}</b>
              <h4>{active.guide.title}</h4>
              <strong>{active.reference?.label??'이곳을 고른 이유'}</strong>
              <p>{active.guide.why}</p>
              {active.reference && <a href={active.reference.url} target="_blank" rel="noopener noreferrer">이야기 출처 보기 ↗</a>}
              <div className="md-symbol">
                <strong>{matched!==undefined?'내 사주와 만나는 풍경':'오행으로 보는 풍경'}</strong>
                <p>{matched!==undefined && <>내 사주에서 {focus} 기운은 {reading!.counts[matched]}개로 가장 적어요. </>}
                  여기서는 <b>{active.guide.sights[focus]}</b>에 눈길을 줘 보세요.</p>
                <p>오행에서 {focus} 기운은 {symbols[focus]}{focus==='수'?'를':'을'} 상징해요.</p>
              </div>
              <strong>여기서 해볼 일 · 낙찰사주 제안</strong>
              <p>{active.guide.tryIt}</p>
              <small>찾아갈 때 · {active.note}</small>
              <a href={'#spot='+encodeURIComponent(active.name)} onClick={async e=>{
                if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
                e.preventDefault();
                const url=location.origin+'/myeongdang'+e.currentTarget.hash;
                try{await navigator.clipboard.writeText(url);setCopied(active.name);}
                catch{setCopyFallback(decodeURIComponent(url));}
              }}>{copied===active.name?'명당 주소 복사 완료':'이 명당 주소 복사'}</a>
              {copyFallback && <label>길게 눌러 주소를 복사하세요<input readOnly value={copyFallback} onFocus={e=>e.currentTarget.select()}/></label>}
            </div>
            <div className="md-links">
              <a href={active.map} target="_blank" rel="noopener noreferrer">카카오맵 검색 ↗</a>
              <button onClick={()=>{clearLocation();setOrigin({...active,label:active.name});setPrayer(false);setStories(false);setWish('');setSearch('');setRegion('');setTag('');}}>이곳 주변 보기</button>
              <a href={active.source} target="_blank" rel="noopener noreferrer">좌표 출처 ↗</a>
            </div>
          </article>
        </div>
        {reading?<div className="md-when">
          <div className="md-line"><h3>방문하기 좋은 날</h3><label className="md-check"><input type="checkbox" checked={weekend} onChange={e=>setWeekend(e.target.checked)}/> 주말만</label></div>
          <p>{matched!==undefined?'이곳의 풍경과 어울리고 내 사주에서 보완할 ': '선택한 풍경과 별개로 내 사주에서 보완할 '}{elements[el].name} 기운을 기준으로 날짜를 골랐어요.</p>
          <ul>{days.map(day=><li key={day.ymd}><time dateTime={day.ymd}>{day.ymd.replaceAll('-','.')} ({day.dow})</time><span>{day.ganji} · {day.reason}</span></li>)}</ul>
          {!days.length && <p>이 기간에는 조건에 맞는 주말이 없어요. 평일도 함께 확인하세요.</p>}
          <details><summary>어떻게 고른 날인가요?</summary><p>한국 시간으로 내일부터 30일 중 내 일지와 충하는 날, 전통 택일에서 피하는 파·위·폐일을 뺐습니다. 보완할 오행이 일간이나 일지에 있는 날, 그 오행을 돕는 날 순으로 최대 세 날을 골라 날짜순으로 표시해요. 같은 오행이면 장소가 달라도 날짜가 같습니다.</p></details>
          <small>휴무·예약·날씨는 반영되지 않아요. 방문 전 운영 여부를 확인하세요.</small>
        </div>:<a className="md-skip" href="#md-birth" onClick={()=>setEditing(true)}>내 생년월일로 방문일 추천받기 ↑</a>}
        <h3 className="md-listlabel">{origin?'가까운 순으로 보기':'명당 목록에서 고르기'}</h3>
        <div className="md-list">{items.slice(0,count).map(p=><button key={p.name} aria-pressed={active.name===p.name}
          onClick={()=>{choose(p.name);mapTop.current?.scrollIntoView({block:'start'});}}>
          <small>{p.guide.wish==='마음정리'?'마음 정리':p.guide.wish} · {p.area} · {p.tags.split('').join('·')}</small><b>{p.name} <em>{distance(p.km)}</em></b><span>{p.guide.title}</span></button>)}</div>
        {count<items.length && <button className="md-more" onClick={()=>setCount(c=>c+12)}>더 보기 · {count} / {items.length}</button>}
      </>:<div role="status"><p>이 조건을 모두 만족하는 곳이 없어요.</p>
        {search && (wish||region||tag||prayer||stories) && <button onClick={()=>{setWish('');setTag('');setRegion('');setPrayer(false);setStories(false);resetChoice();}}>검색어만으로 전국에서 찾기</button>}
        {wish && <button onClick={()=>{setTag('');setRegion('');setPrayer(false);setStories(false);setSearch('');resetChoice();}}>{wish}에 맞는 전국 명당 보기</button>}
        {!wish && <p>지역이나 오행을 바꾸거나 전체 초기화를 눌러 주세요.</p>}</div>}
    </section>
  </>;
}
