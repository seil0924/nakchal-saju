'use client';
import {recordAction} from '@/lib/visit-client';
import dynamic from 'next/dynamic';
import {useEffect,useMemo,useRef,useState} from 'react';
import {places,regions,type Place} from '@/lib/lucky-places';
import {wishes,type Wish} from '@/lib/lucky-guides';
import {wishLabel} from '@/lib/lucky-reading';
import {wishNote,wishesText} from '@/lib/lucky-fit';
import {placePlan} from '@/lib/lucky-personal';
import {grades} from '@/lib/lucky-ratings';
import {photos} from '@/lib/lucky-photos';
import {distanceKm} from '@/lib/taek-map';
import {elements,elementFor,findSpots,national,type Reading,type Listed,type Point} from '@/lib/lucky-visit';

import {forVisit,visitDays} from '@/lib/lucky-calendar';
import {ShortDates} from './VisitDates';
import {wishTiming} from '@/lib/lucky-timing';

const SpotMap=dynamic(()=>import('./SpotMap'),{ssr:false,loading:()=> <div className="md-leaf">지도를 불러오는 중…</div>});
export type Origin=Point & {label:string};
type Topic=Wish|'';
export type OpenPlace=(p:Place,w:Topic,primary?:number)=>void;
const distance=(km:number)=>km<0.1?'100m 이내':km.toFixed(1)+'km';
const tier=(p:Place)=>p.grade==='L'?grades.L:p.grade+'급 · '+grades[p.grade];
const dateText=(day:ReturnType<typeof visitDays>[number])=>day.ymd.slice(5).replace('-','.')+' ('+day.dow+')';

export function Photo({p,eager=false}:{p:Place;eager?:boolean}){
  return <img src={'/myeongdang/'+photos[p.name].file} alt={p.name+(p.name==='금강공원'?' 인근 금정산':p.name==='하조대'?' 주변 해변':'')} loading={eager?'eager':'lazy'} decoding="async"/>;
}
export function Credit({p}:{p:Place}){
  const c=photos[p.name];
  return <small className="md-credit"><a target="_blank" rel="noreferrer" href={c.source}>{p.name} 사진</a> · {c.author} · <a target="_blank" rel="noreferrer" href={c.terms}>{c.license}</a></small>;
}
export function Scoring(){
  return <div className="md-method">
    <p>낙찰사주가 전승의 구체성과 장소 고유의 상징을 기준으로 매긴 여행 추천 등급입니다. 소원 성취 확률이나 방문자 수를 뜻하지 않아요.</p>
    <ul>{(Object.keys(grades) as Array<keyof typeof grades>).map((k,i)=><li key={k}>
      <b>{k==='L'?'':k+'급 '}{grades[k]} · {places.filter(p=>p.grade===k).length}곳</b>
      <span>{['23~25점 · 전국을 대표할 만한 기도 전통과 뚜렷한 상징이 있는 곳','19~22점 · 특정 소원과 관련된 풍습·설화·유래가 있는 곳','15~18점 · 지역의 역사나 자연경관에 고유한 의미가 있는 곳','7~9점 · 일상에서 쉽게 찾는 휴식과 산책 공간'][i]}</span>
    </li>)}</ul>
    <p>전국 종합 순위는 장소 평가 순입니다. 소원별 순위는 대표 주제 30점, 연관 주제 26점을 더합니다. 동점이면 방문이 수월한 곳, 이후 가나다순입니다.</p>
    <p>맞춤 순위는 해당 소원과 보완할 오행이 모두 맞는 곳에서 오행 35점, 소원 30점, 장소 25점, 접근성 10점을 합산해요. 오행은 기본 30점에 다른 풍경의 오행도 부족할수록 최대 5점을 더합니다. 방문 조건은 일반 10점, 경사·관람 조건 7점, 산행·긴 계단·배편 4점입니다. 보완할 오행이 여럿이면 각 오행의 대표 장소를 먼저 한 곳씩 뽑고, 남은 자리는 총점순으로 채웁니다. 이렇게 뽑은 세 곳은 등급이 높은 순으로, 등급이 같으면 총점순으로 보여 드려요.</p>
  </div>;
}
type RowProps={p:Place;focus?:number;n:number;open:OpenPlace;w:Topic;km?:number|null;reading?:Reading;today?:string;mode?:'best'|'ranking'|'list'};
export function RankRow({p,n,open,w,km,reading,today,focus,mode='list'}:RowProps){
  const best=mode==='best';
  const primary=focus??(reading?elementFor(p,reading):0);
  const name=elements[primary].name;
  const day=reading&&today?visitDays(today,forVisit(reading,p,w||p.guide.wish,primary))[0]:null;
  const note=wishNote(p,w);
  return <button className={'md-row '+(best?'md-recommend':'md-mini')} onClick={()=>open(p,w,focus)}>
    {mode!=='list'&&<span className="md-place-no">{n}<span>위</span></span>}
    <span className="md-preview"><Photo p={p} eager={n<=3}/></span>
    <span className="md-rowcopy">
      {/* 맞춤 TOP 3는 사주와 소원에 맞는 순서다. 등급을 같이 보이면 순위와 등급이 엇갈려 보이므로 여기서는 뺀다. */}
      <span className="md-area">{p.area}{best?'':' · '+(p.grade==='L'?grades.L:p.grade+'급')}{km!=null?' · '+distance(km):''}</span>
      <b>{p.name}</b>
      {best&&<span className="md-focus">{name} 기운 · {p.guide.sights[name]}</span>}
      <span className="md-reason">{note||(w&&mode!=='ranking'?p.guide.title:p.basis)}</span>
      {day&&<span className="md-date">추천일 {dateText(day)}</span>}
      {best&&<span className="md-link">선정 이유와 방문일 보기 →</span>}
    </span>
    {!best&&<span aria-hidden="true" className="md-arrow">›</span>}
  </button>;
}

type LocationProps={origin:Origin|null;locate:()=>void;message:string;locating:boolean;changeOrigin:(o:Origin|null)=>void};
export function LocationChoice({origin,locate,message,locating,changeOrigin}:LocationProps){
  return <div className="md-position">
    {origin&&<div className="md-line"><strong>{origin.label} 기준</strong><button className="md-text" onClick={()=>changeOrigin(null)}>위치 해제</button></div>}
    {!!message&&<p role="status">{message}</p>}
    <div className="md-next">
      <button disabled={locating} onClick={()=>{recordAction('location');locate();}}>{locating?'찾는 중…':'◎ 현재 위치 사용'}</button>
      <select aria-label="거리 기준 지역과 장소" value={origin?.label??''} onChange={e=>{recordAction('region');
        const p=places.find(p=>p.name===e.target.value);
        changeOrigin(p?{label:p.name,lat:p.lat,lng:p.lng}:null);
      }}>
        <option value="">지역·기준점 선택</option>
        {origin?.label==='현재 위치'&&<option>현재 위치</option>}
        {regions.map(r=><optgroup label={r} key={r}>{places.filter(p=>p.region===r).map(p=><option key={p.name} value={p.name}>{p.area} · {p.name}</option>)}</optgroup>)}
      </select>
    </div>
    {!origin&&<small>위치 허용 없이도 가까운 지역의 명소를 기준으로 거리를 볼 수 있어요.</small>}
  </div>;
}
export function NearMap({items,open,w}:{items:Listed[];open:OpenPlace;w:Topic}){
  return <SpotMap items={items} selected="" tag="" choose={n=>open(items.find(p=>p.name===n)!,w)}/>;
}
type BrowserProps={tab:'ranking'|'map';around:Place|null;open:OpenPlace;locationProps:LocationProps};
export function BrowserView({tab,open,around,locationProps}:BrowserProps){
  const isMap=tab==='map';
  const [wish,setWish]=useState<Topic>('');
  const [region,setRegion]=useState('');
  const [grade,setGrade]=useState('');
  const [tag,setTag]=useState('');
  const [search,setSearch]=useState('');
  const [prayer,setPrayer]=useState(false);
  const [stories,setStories]=useState(false);
  const [count,setCount]=useState(10);
  const [selected,choose]=useState('');
  const {origin}=locationProps;
  useEffect(()=>{setCount(10);choose('');},[wish,region,grade,tag,search,prayer,stories,origin]);
  useEffect(()=>{if(around){setRegion('');setTag('');setGrade('');setSearch('');setPrayer(false);setStories(false);setWish('');}},[around]);
  const filter=(p:Place)=>!grade||p.grade===grade;
  const items=useMemo(()=>findSpots(region,tag,search,origin,prayer,wish,stories).filter(p=>(!grade||p.grade===grade)&&p.name!==around?.name),[origin,region,tag,search,wish,grade,prayer,stories,around]);
  const ranks=national(wish,region).filter(filter);
  const display=isMap?items:ranks;
  const current=items.find(p=>p.name===selected)??items[0];
  const limit=5;
  return <section className="md-browser">
    <span className="md-kicker">{isMap?'지도에서 찾아보기':'낙찰사주 선정 · 전국 '+places.length+'곳 평가'}</span>
    <h2>{isMap?'전국 명당 지도':!ranks.length?'명당 순위':'2027년 '+(region?region+' ':'')+(wish?wishLabel(wish)+' ':'')+'명당자리 TOP '+Math.min(ranks.length,limit)}</h2>
    {!isMap&&<details><summary>등급과 순위는 어떻게 정했나요?</summary><Scoring/></details>}
    {isMap&&<><input type="search" placeholder="명당 이름, 지역, 복돼지, 숲길 등" aria-label="명당 검색" value={search} onChange={e=>setSearch(e.target.value)} onBlur={()=>{if(search.trim())recordAction('search_spot');}}/>
    <LocationChoice {...locationProps}/></>}
    <div className="md-selects">
      <select value={wish} aria-label="소원별 보기" onChange={e=>{recordAction('filter_spot');setWish(e.target.value as Topic);}}><option value="">모든 소원</option>{wishes.map(w=><option key={w} value={w}>{wishLabel(w)}</option>)}</select>
      <select value={region} aria-label="방문 지역" onChange={e=>{recordAction('filter_spot');setRegion(e.target.value);}}><option value="">전국</option>{regions.map(r=><option key={r}>{r}</option>)}</select>
      <select value={grade} aria-label="명당 등급" onChange={e=>{recordAction('filter_spot');setGrade(e.target.value);}}><option value="">모든 등급</option>{Object.entries(grades).map(([k,v])=><option key={k} value={k}>{k==='L'?v:k+'급 '+v}</option>)}</select>
    </div>
    {isMap&&<details className="md-options"><summary>상세 조건 · 오행과 장소 유형</summary>
      <div className="md-tags">{['',...elements.map(e=>e.name)].map(t=><button key={t} aria-pressed={tag===t} onClick={()=>{recordAction('filter_spot');setTag(t);}}>{t||'전체'}</button>)}</div>
      <label className="md-check"><input type="checkbox" checked={prayer} onChange={e=>{recordAction('filter_spot');setPrayer(e.target.checked);}}/>사찰·기도처만 보기</label>
      <label className="md-check"><input type="checkbox" checked={stories} onChange={e=>{recordAction('filter_spot');setStories(e.target.checked);}}/>전설·유래가 있는 곳만 보기</label>
    </details>}
    <div className="md-line"><span aria-live="polite">{display.length}곳{isMap&&origin?' · 직선거리순':''}</span>
      <button className="md-text" onClick={()=>{setSearch('');setWish('');setGrade('');setRegion('');setTag('');setPrayer(false);setStories(false);if(isMap)locationProps.changeOrigin(null);}}>전체 초기화</button></div>
    {isMap&&current&&<>
      <div className="md-frame"><SpotMap items={items} tag={tag} selected={selected} choose={choose}/>
        <RankRow n={0} p={current} km={current.km} w={wish} open={open}/></div>
      <small>숫자를 누르면 확대되고 오행 글자를 누르면 장소가 바뀝니다. 지도 아래 장소 이름을 눌러 상세 내용을 확인하세요.</small>
    </>}
    {!display.length?<p role="status">조건에 맞는 장소가 없어요. 전체 초기화로 다시 찾아보세요.</p>:
    <div className="md-ranking">{display.slice(0,isMap?count:Math.min(count,limit)).map((p,i)=><RankRow key={p.name} p={p} n={i+1} mode={isMap?'list':'ranking'} km={isMap?items[i].km:null} w={wish} open={open}/>)}</div>}
    {isMap&&items.length>count&&<button className="md-more" onClick={()=>{recordAction('more_spots');setCount(v=>v+10);}}>더 보기 · {count} / {items.length}</button>}
  </section>;
}

type DetailProps={p:Place;primary?:number;w:Topic;origin:Origin|null;reading:Reading|null;today:string;close:()=>void;nearby:(current:Wish)=>void;rememberWish:(current:Wish)=>void;start:(wish:Wish)=>void};
export function SpotDialog({p:active,w,primary,origin,reading,today,close,nearby,rememberWish,start}:DetailProps){
  const ref=useRef<HTMLDialogElement>(null);
  const [weekend,setWeekend]=useState(false);
  const [copyFallback,setCopyFallback]=useState('');
  const [copied,setCopied]=useState('');
  const [wish,setWish]=useState<Wish>(w||active.guide.wish);
  const plan=placePlan(active,wish,reading,primary);
  const el=plan.need;
  const days=reading&&today?visitDays(today,forVisit(reading,active,wish,el),weekend):[];
  useEffect(()=>{
    const d=ref.current!,before=document.body.style.overflow;
    d.showModal();document.body.style.overflow='hidden';
    return ()=>{d.close();document.body.style.overflow=before;};
  },[]);
  return <dialog className="md-dialog" aria-labelledby="md-name" ref={ref} onCancel={e=>{e.preventDefault();close();}}
    onClick={e=>{if(e.target===ref.current)close();}}>
    <div className="md-paper">
      <div className="md-bar"><b>{reading?'내 사주로 보는 명당':tier(active)}</b><button onClick={close} aria-label="상세 닫기">닫기 ×</button></div>
      <div className="md-mainpic"><Photo p={active} eager/></div>
      <article className="md-picked">
        <small>{active.area} · {wishLabel(wish)}{origin?' · '+origin.label+'에서 직선 '+distance(distanceKm(origin,active)):''}</small>
        <h2 id="md-name">{active.name}</h2>
        <p>{active.basis}</p>
        <div className="md-links"><a onClick={()=>recordAction('kakao_map')} href={active.map} target="_blank" rel="noopener noreferrer">카카오맵 열기 ↗</a>
        <button onClick={()=>nearby(wish)}>이곳 주변 보기</button>
        </div>
        <div className="md-story">
          <label className="md-mywish">여기서 빌고 싶은 소원
            <select value={wish} onChange={e=>{setWish(e.target.value as Wish);rememberWish(e.target.value as Wish);recordAction('wish_edit');}}>
              {wishes.map(v=><option key={v} value={v}>{wishLabel(v)}</option>)}
            </select>
          </label>
          <div className="md-reading-copy" aria-live="polite" aria-atomic="true">
            <h3>{plan.chart?'이곳이 내 소원과 만나는 지점':wishesText[wish][1]}</h3>
            {plan.chart&&<p>{plan.chart.head} <b>{plan.chart.missing}</b></p>}
            <div className="md-symbol">
              <strong>{plan.heading}</strong>
              <p className="md-local-why">{plan.why}</p>
            </div>
            <p className="md-wish-question">{plan.question}</p>
          </div>
          {!reading&&<div className="md-prompt">
            <p>지금은 이곳의 풍경으로만 풀었어요. 생년월일을 입력하면 같은 장소에서 내 사주 풀이와 방문일을 이어서 볼 수 있어요.</p>
            <button className="md-primary" onClick={()=>start(wish)}>내 사주로 이곳 풀이와 방문일 보기</button>
          </div>}
          <h3>{active.name}에 머무는 동안</h3>
          <p>{plan.landscape}</p>
          {plan.own&&!active.reference&&<p>{active.guide.why}</p>}
          {active.reference&&<>
            <strong>{active.reference.label}</strong>
            <p>{active.guide.why}</p>
            <a onClick={()=>recordAction('story')} href={active.reference.url} target="_blank" rel="noopener noreferrer">이야기 출처 보기 ↗</a>
          </>}
          <h3>여기서 잠시 멈춰 보세요</h3>
          <p>{plan.onsite}</p>
          <h3>소원은 이렇게 빌어 보세요</h3>
          <p className="md-ritual">{plan.ritual}</p>
          <blockquote>“{plan.prayer}”</blockquote>
          <h3>옷차림과 준비물</h3>
          <p>{plan.outfit}</p>
          <p>{plan.chosen} 기운을 떠올리고 싶다면 <b>{plan.color}</b> 소품을 하나 골라 보세요. 평소 좋아하는 색도 괜찮아요.</p>
          <h3>돌아와서 기억할 풍경</h3>
          <strong>{plan.image}</strong>
          <p className="md-afterword">{plan.after}</p>
          <small>찾아갈 때 · {active.note} · {active.visit}<br/>오행과 소원을 연결한 나들이 제안이에요. 소원 성취를 보장하지 않아요.</small>
        </div>
        {reading&&<div className="md-when">
          <div className="md-line"><h3>방문하기 좋은 날</h3><label className="md-check"><input type="checkbox" checked={weekend} onChange={e=>{recordAction('weekend');setWeekend(e.target.checked);}}/> 주말만</label></div>
          <p>내일부터 30일 중 ‘{wishTiming[wish].focus}’에 마음을 두고, {active.name}의 풍경과 내게 필요한 {plan.chosen} 기운을 함께 살폈어요.</p>
          <ShortDates days={days}/>
          {!days.length && <p>이 기간에는 조건에 맞는 주말이 없어요. 평일도 함께 확인하세요.</p>}
          <details><summary>어떻게 고른 날인가요?</summary><p>한국 시간으로 내일부터 30일 중 내 일지와 충하는 날과 파·위·폐일을 뺐어요. 사주에 적은 오행과 이를 돕는 기운, 다른 오행의 분포, 태어난 날과 첫 글자가 같은지도 살펴요. 여기에 전통 택일의 열두 가지 날의 의미를 소원과 이곳의 풍경에 비춰 보고, 잘 맞는 날을 날짜순으로 세 개까지 보여 드려요. 가능하면 서로 다른 의미의 날을 골라요. 조건이 겹치면 다른 명당과 같은 날이 나올 수 있어요.</p></details>
          <small>휴무·예약·날씨는 반영되지 않아요. 방문 전 운영 여부를 확인하세요.</small>

        </div>}
        <details><summary>사진과 위치 정보</summary><Credit p={active}/><a href={active.source} target="_blank" rel="noopener noreferrer">대표 좌표 출처 ↗</a></details>
        <div className="md-links">
              <a href={'#spot='+encodeURIComponent(active.name)} onClick={async e=>{
                if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
                e.preventDefault();
                recordAction('share_spot');
                const url=location.origin+'/myeongdang'+e.currentTarget.hash;
                try{await navigator.clipboard.writeText(url);setCopied(active.name);}
                catch{setCopyFallback(decodeURIComponent(url));}
              }}>{copied===active.name?'명당 주소 복사 완료':'이 명당 주소 복사'}</a>
              {copyFallback && <label>길게 눌러 주소를 복사하세요<input readOnly value={copyFallback} onFocus={e=>e.currentTarget.select()}/></label>}

        </div>
      </article>
    </div>
  </dialog>;
}
