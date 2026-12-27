'use client';

import {useEffect,useRef,useState} from 'react';
import {showBookTarget} from './BookPages';
import {sget,srem,sset} from '@/lib/scope';
import {featuredMonth2027} from '@/lib/newyear-trios';
import './annual-reader.css';

type Place={node:HTMLElement; key:string; label:string; title:string; month?:string; topic?:string};

// 본문에 실제로 그려진 소제목을 사용한다. 목차만 따로 작성하면 달이나 맞춤 문단이 바뀔 때 어긋난다.
function passages(){
  const out:Place[]=[];
  document.querySelectorAll('#rep > .bk-chapter').forEach((chapter,i)=>{
    chapter.querySelectorAll<HTMLElement>('h2,h3').forEach((node,j)=>{
      const title=node.textContent?.trim()||'';
      const month=j?title.match(/^(\d{1,2}월) · /)?.[1]:undefined;
      const quarter=title.match(/^(\d분기) · /)?.[1];
      const topic=j && chapter.hasAttribute('data-year-topics') && title!=='2027년의 대표님께'
        ? title.replace(/ · \d+월 .*/,'') : undefined;
      const key=month||quarter||(j?i+'.'+j:String(i));
      out.push({node,key,label:month||quarter||(i+1)+'장',title,month,topic});
    });
  });
  return out;
}

function jump(node:HTMLElement){
  showBookTarget(node);
  let focus=node;
  if(node instanceof HTMLDetailsElement){
    node.open=true;
    focus=node.querySelector('summary')||node;
  }
  if(focus===node)focus.tabIndex=-1;
  focus.focus({preventScroll:true});
  node.scrollIntoView({block:'start',behavior:'instant'});
}

// 결제 전 살펴본 원국의 한 달로 곧장 이동한다. URL에 생년 정보나 조회권을 남기지 않는다.
export function FeaturedMonth({pillars}:{pillars:{zhi:number}[]}) {
  if(pillars.length<3)return null;
  const {index,trio}=featuredMonth2027({
    yZhi:pillars[0].zhi,mZhi:pillars[1].zhi,dZhi:pillars[2].zhi,hZhi:pillars[3]?.zhi??null,
  });
  const month=index+'월';
  const topic=trio?trio.name+' '+trio.kind:'내 일지와의 관계';
  return <button type="button" className="yr-jump no-print" onClick={()=>{
    const target=passages().find(row=>row.month===month);
    if(target)jump(target.node);
  }}>{month} · {topic} 자세히 읽기 ↓</button>;
}

export default function AnnualReader({id,sections,firstVisit,admin,hasChart}:{id:string;sections:ReadonlyArray<{html:string}>;firstVisit?:boolean;admin?:boolean;hasChart:boolean}){
  const menu=useRef<HTMLDialogElement>(null);
  const bar=useRef<HTMLDivElement>(null);
  const [places,setPlaces]=useState<Place[]>([]);
  const [current,setCurrent]=useState<Place>();
  const [saved,setSaved]=useState<Place>();
  const [large,setLarge]=useState(false);
  const anchor=useRef<{node:HTMLElement;y:number}>();

  useEffect(()=>{
    const list=passages();
    if(!list.length)return;
    setPlaces(list);
    setLarge(sget('nk_annual_large')==='1');
    const key='nk_last_chapter_'+id;
    const prior=admin||firstVisit?null:sget(key);
    // 본문이나 생년월일은 남기지 않고 월·분기 또는 목차 순서만 저장한다.
    setSaved(prior&&!sget('nk_page_'+id)?list.find(row=>row.key===prior):undefined);
    const last=list.at(-1)!.node.closest('.bk-chapter')!;
    let previous:Place|undefined;
    function update(){
      const line=Math.max(86,(bar.current?.offsetHeight??0)+32,Math.min(148,innerHeight/4));
      // DOM 순서대로 정렬된 제목 중 읽기 선을 지난 마지막 제목을 찾는다.
      const visible=list.filter(row=>row.node.getClientRects().length);
      let lo=0,hi=visible.length;
      while(lo<hi){
        const mid=(lo+hi)>>1;
        if(visible[mid].node.getBoundingClientRect().top<=line)lo=mid+1;
        else hi=mid;
      }
      const done=last.getClientRects().length && last.getBoundingClientRect().bottom<line;
      const place=done?undefined:visible[lo-1]??visible[0];
      if(previous===place)return;
      previous=place;
      setCurrent(place);
      if(admin)return;
      if(done || place?.key==='0')srem(key);
      else if(place)sset(key,place.key);
    }
    const book=bar.current!.closest('.paid-book');
    let frame=0;
    function onScroll(){
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;update();});
    }
    book?.addEventListener('book:changed',onScroll);
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',onScroll);
    window.addEventListener('pagehide',update);
    update();
    return ()=>{
      book?.removeEventListener('book:changed',onScroll);
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll',onScroll);
      window.removeEventListener('resize',onScroll);
      window.removeEventListener('pagehide',update);
    };
  },[id,sections,firstVisit,admin]);

  // 글자 크기를 바꿔도 화면에서 읽던 문단을 놓치지 않는다.
  function resize(){
    const y=(bar.current?.getBoundingClientRect().bottom??0)+40;
    const node=document.elementFromPoint(innerWidth/2,y)?.closest<HTMLElement>('#rep p,#rep h2,#rep h3,#rep .interpretation-card,#rep .bk-chapter');
    if(node)anchor.current={node,y:node.getBoundingClientRect().top};
    sset('nk_annual_large',large?'0':'1');
    setLarge(!large);
  }
  useEffect(()=>{
    if(!anchor.current)return;
    const {node,y}=anchor.current;
    anchor.current=undefined;
    window.scrollBy({top:node.getBoundingClientRect().top-y,behavior:'instant'});
  },[large]);

  function visit(node:HTMLElement|null){
    menu.current?.close();
    if(node)jump(node);
  }
  const topics=places.filter(p=>p.topic);
  return <>
    <div className="yr-tools no-print" ref={bar} data-large={large}>
      <button type="button" aria-haspopup="dialog" className="yr-index" onClick={()=>{
        menu.current?.showModal();
        menu.current?.scrollTo(0,0);
      }}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M1 4h2m3 0h13M1 10h2m3 0h13M1 16h2m3 0h13"/></svg>
        월별 목차
      </button>
      <span>{current?.label||'2027년'}</span>
      <button type="button" aria-pressed={large} className="yr-size" onClick={resize}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d={large?'M2 11l6 5L18 4':'M1 7V4h11v3M6.5 4v12M3.5 16h6M12 12h7m-3.5-3.5v7'}/>
        </svg>
        큰 글씨
      </button>
    </div>
    {saved && <button type="button" className="bk-resume no-print" onClick={()=>jump(saved.node)}>
      읽던 곳부터 이어 읽기 ↓<span>{saved.title}</span>
    </button>}
    <dialog className="yr-contents no-print" ref={menu} aria-labelledby="yr-title" onClick={e=>{
      if(e.target===menu.current)menu.current.close();
    }}>
      <div>
        <header>
          <h2 id="yr-title">2027년 신년운세 목차</h2>
          <button type="button" onClick={()=>menu.current?.close()}>닫기</button>
        </header>
        <nav aria-label="신년운세 바로 읽기">
          <h3>월별 풀이</h3>
          <div className="yr-months">
            {places.filter(p=>p.month).map(p=><button type="button" key={p.key} aria-current={current===p?'location':undefined} onClick={()=>visit(p.node)}>{p.month}</button>)}
          </div>
          {topics.length>0 && <><h3>사업 고민별로 보기</h3>
            {topics.map(p=><button type="button" key={p.key} aria-current={current===p?'location':undefined} onClick={()=>visit(p.node)}>{p.topic}</button>)}
          </>}
          <h3>처음부터 차례대로</h3>
          <button type="button" onClick={()=>visit(document.querySelector('.paid-book'))}>첫 화면과 PDF 다운로드</button>
          {places.filter(p=>p.node.tagName==='H2').map(p=><button key={p.key} type="button" aria-current={current===p?'location':undefined} onClick={()=>visit(p.node)}>
            <strong>{p.label}</strong>{p.title}
          </button>)}
          {hasChart &&
            <button type="button" onClick={()=>visit(document.getElementById('bk-chart'))}>내 사주 원국</button>}
        </nav>
      </div>
    </dialog>
  </>;
}
