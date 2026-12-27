'use client';

import {useEffect,useState,type RefObject} from 'react';
import {showBookTarget} from './BookPages';
import {sget,srem,sset} from '@/lib/scope';

export type BookPlace={
  key:string;
  node:HTMLElement;
  label:string;
  title:string;
  group:'chapters'|'topics'|'questions'|'cases'|'extras';
};

// 예전 보고서의 도표 제목과 새 풀이의 소제목을 같은 목차에 싣는다.
// 짧은 달력의 날짜별 칸이나 원문 부록처럼 중복되는 제목은 제외한다.
const headings='h3,.tkt,.prhd,.bzsh,.sut,.crhd,.byhd,.seunhd,.glt,.gilhd,.cbt,.ilk,.bghd,[data-place] .bk-original>p>b:first-child';

function places(article:HTMLElement) {
  const rows:BookPlace[]=[];
  article.querySelectorAll<HTMLElement>(':scope > .bk-chapter').forEach((chapter,i)=>{
    const heading=chapter.querySelector('h2');
    if(!heading)return;
    const label=(i+1)+'장';
    rows.push({node:heading,label,group:'chapters',key:String(i),title:heading.textContent||label});
    chapter.querySelectorAll<HTMLElement>(headings).forEach((node,j)=>{
      if(node.closest('details,.print-only'))return;
      const text=node.classList.contains('bghd')?Array.from(node.children,x=>x.textContent).join(' '):node.textContent;
      const title=(text||'').replace(/^[◆⚠]\s*/,'').trim();
      if(!title || (node.tagName==='B' && !/^(사무실에 두면|옮길 자리는|앞으로 석 달)/.test(title)))return;
      rows.push({node,label,group:'topics',key:i+'.'+j,title});
    });
  });
  const groups=[
    ['.bk-included','questions','고민'],
    ['.bk-cases','cases','실전 사례'],
    ['.bk-extra','extras','부록'],
  ] as const;
  for(const [groupName,group,label] of groups) {
    article.querySelectorAll<HTMLDetailsElement>(groupName+'>details').forEach((node,i)=>{
      const summary=node.querySelector('summary');
      if(!summary)return;
      const title=Array.from(summary.childNodes,child=>child.textContent?.trim()).join(' ');
      rows.push({node,title,label,group,key:group[0]+'.'+i});
    });
  }
  return rows;
}

export function jumpTo(node:HTMLElement){
  if(!node.isConnected)return;
  showBookTarget(node);
  let target=node;
  if(node instanceof HTMLDetailsElement){
    node.open=true;
    target=node.querySelector('summary')||node;
  }else target.tabIndex=-1;
  target.focus({preventScroll:true});
  node.scrollIntoView({block:'start',behavior:'instant'});
}

type Locator={
  id:string; firstVisit?:boolean; admin?:boolean;
  sections:ReadonlyArray<{html:string}>;
};

// 새로 열 때에는 처음부터 볼 수 있도록 위치만 제안한다. 계정마다 분리한
// 저장소에 예전 장 번호 또는 목차 안의 순번만 남기고, 제목과 원문은 저장하지 않는다.
export function useBookPosition(bar:RefObject<HTMLElement>,{id,firstVisit,admin,sections}:Locator){
  const [list,setList]=useState<BookPlace[]>([]);
  const [saved,setSaved]=useState<BookPlace>();
  const [current,setCurrent]=useState<BookPlace>();
  useEffect(()=>{
    const article=bar.current?.closest('article');
    if(!article)return;
    const rows=places(article);
    setList(rows);
    const key='nk_last_chapter_'+id;
    const prior=admin||firstVisit?null:sget(key);
    setSaved(sget('nk_page_'+id)?undefined:rows.find(row=>row.key===prior));
    const last=rows.at(-1)?.node;
    let previous:BookPlace|undefined;
    setCurrent(undefined);
    function update(){
      if(!last?.isConnected)return;
      const edge=Math.max((bar.current?.offsetHeight??0)+30,Math.min(innerHeight*.25,150));
      // 본문 순서로 정렬된 장·소제목·펼침 항목에서 읽고 있는 대목을 찾는다.
      const visible=rows.filter(row=>row.node.getClientRects().length);
      let low=0,high=visible.length;
      while(low<high){
        const mid=(low+high)>>1;
        if(visible[mid].node.getBoundingClientRect().top<=edge)low=mid+1;
        else high=mid;
      }
      const row=visible[low-1]??visible[0];
      const block=row?.node.closest('.bk-chapter,details');
      // 접어 둔 부록을 그냥 지나쳤을 때는 읽던 곳으로 제안하지 않는다.
      const reading=block && !(block instanceof HTMLDetailsElement && !block.open)
        && block.getBoundingClientRect().bottom>edge;
      const place=reading?row:undefined;
      if(place===previous)return;
      previous=place;
      setCurrent(place);
      if(admin)return;
      if((row && !reading) || place?.key==='0')srem(key);
      else if(place)sset(key,place.key);
    }
    const book=article.closest('.paid-book');
    let frame=0;
    function scroll(){
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;update();});
    }
    function hide(){if(document.visibilityState==='hidden')update();}
    book?.addEventListener('book:changed',scroll);
    window.addEventListener('scroll',scroll,{passive:true});
    window.addEventListener('resize',scroll);
    window.addEventListener('pagehide',update);
    document.addEventListener('visibilitychange',hide);
    article.addEventListener('toggle',scroll,true);
    update();
    return ()=>{
      window.removeEventListener('scroll',scroll);
      window.removeEventListener('resize',scroll);
      window.removeEventListener('pagehide',update);
      document.removeEventListener('visibilitychange',hide);
      article.removeEventListener('toggle',scroll,true);
      book?.removeEventListener('book:changed',scroll);
      cancelAnimationFrame(frame);
    };
  },[bar,id,firstVisit,admin,sections]);
  return {list,current,saved};
}

export default function ContinueBook({saved}:{saved:BookPlace}){
  const intro=saved.group==='chapters'||saved.group==='topics'?saved.label:'곳';
  return <button type="button" className="bk-resume no-print" onClick={()=>jumpTo(saved.node)}>
    지난번에 읽던 {intro}부터 이어 읽기 ↓<span>{saved.title}</span>
  </button>;
}
