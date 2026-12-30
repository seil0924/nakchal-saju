'use client';

import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {sset} from '@/lib/scope';
import {readPosition,selectedMonth} from '@/lib/book-position';
import {readingProgress} from '@/lib/review-progress';
import './book-pages.css';

type Sheet = {root:HTMLElement; parts:HTMLElement[]; title:string};

function collect(article:HTMLElement, annual:boolean) {
  const sheets:Sheet[]=[];
  const blocks=Array.from(article.querySelectorAll<HTMLElement>(':scope > [data-book-block], :scope > .bk-intro, :scope > .bk-chapter, :scope > .bk-closing, :scope > .bk-questions, :scope > .bk-extra'));
  for(const root of blocks){
    const title=root.getAttribute('aria-label') || root.querySelector('h1,h2')?.textContent || '책 마무리';
    const original=root.querySelector<HTMLElement>(':scope > .bk-original');
    // Include the surrounding prose and charts in the sequence so they appear only once.
    const parts=original ? Array.from(original.children) as HTMLElement[]
      : Array.from(root.querySelectorAll<HTMLElement>(root.classList.contains('bk-chapter')
        ? ':scope > p, :scope > blockquote, :scope > .bk-year, :scope > .bk-gender'
        : ':scope > .bk-answer > .bk-part'));
    if(parts.length<2){
      sheets.push({root,parts:[],title});
      continue;
    }
    let group:HTMLElement[]=[];
    let length=0;
    const weight=(part:HTMLElement)=>Math.max(part.matches('.ssrow,.tkrow,.axrow')?95:45,part.textContent?.length??0);
    for(const [i,part] of parts.entries()){
      const heading=part.matches('h3,h4,.gilhd,.sjhd,.weekhd,.sajmonhd');
      const next=parts[i+1];
      const cost=weight(part)+(heading && next?weight(next):0);
      const breakBefore=annual || (length>0 && (length+cost>680 || (heading && length>320)));
      if(!group.length || breakBefore){
        group=[];
        length=0;
        sheets.push({root,parts:group,title:part.querySelector('h3')?.textContent||title});
      }
      group.push(part);
      length+=weight(part);
    }
  }
  return sheets;
}

export function showBookTarget(node:HTMLElement) {
  node.closest('.paid-book')?.dispatchEvent(new CustomEvent('book:visit',{detail:node}));
}

type Props={id:string;sections:ReadonlyArray<unknown>;admin?:boolean;annual:boolean;firstVisit?:boolean;showReview?:boolean;onRead?:()=>void};
export default function BookPages({id,sections,admin,annual,firstVisit,showReview,onRead}:Props) {
  const nav=useRef<HTMLElement>(null);
  const [pages,setPages]=useState<Sheet[]>([]);
  const [index,setIndex]=useState(0);
  const [continuous,setContinuous]=useState(false);
  const go=useRef<(n:number,continuous:boolean)=>void>();
  const review=useRef<()=>void>();
  const last=useRef<{id:string;n:number;continuous:boolean;review?:boolean}>();
  useEffect(()=>{
    const book=nav.current?.closest<HTMLElement>('.paid-book');
    const article=book?.querySelector<HTMLElement>('#rep');
    if(!book || !article)return;
    const list=collect(article,annual);
    if(!list.length)return;
    setPages(list);
    const blocks=new Set(list.map(s=>s.root));
    let current=-1, all=false;
    const progress=onRead && !showReview ? readingProgress(id,onRead):undefined;
    const observePage=()=>progress?.visit(current,!!list[current]?.root.matches('.bk-chapter,.bk-questions'));
    document.addEventListener('visibilitychange',observePage);
    const save=(n:number)=>{
      if(!admin)sset('nk_page_'+id,JSON.stringify({page:n+1,total:list.length,at:Date.now()}));
    };
    function select(n:number,unfold:boolean,remember=true) {
      const sheet=list[n];
      if(!sheet)return;
      current=n;all=unfold;
      last.current={id,n,continuous:all,review:!remember};
      for(const block of blocks)block.toggleAttribute('data-book-hidden',!all && block!==sheet.root);
      for(const entry of list)for(const part of entry.parts)part.toggleAttribute('data-book-hidden',!all && entry!==sheet);
      setIndex(n);setContinuous(all);
      observePage();
      if(remember)save(n);
      book!.dispatchEvent(new Event('book:changed'));
    }
    const match=(node:HTMLElement)=>list.findIndex(s=>s.parts.some(part=>part.contains(node)));
    const indexOf=(node:HTMLElement)=>{
      const part=match(node);
      return part<0?Math.max(0,list.findIndex(s=>s.root.contains(node))):part;
    };
    function visit(e:Event){
      const target=(e as CustomEvent<HTMLElement>).detail;
      select(indexOf(target),all);
    }
    go.current=(n,unfold)=>{
      select(n,unfold);
      const target=list[n]?.parts[0]||list[n]?.root;
      if(!target)return;
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      if(unfold)target.scrollIntoView({block:'start',behavior:'instant'});
      else book!.scrollIntoView({block:'start',behavior:'instant'});
    };
    const prior=last.current?.id===id?last.current:undefined;
    const saved=!admin&&!firstVisit?readPosition(id):null;
    const requested=annual&&!admin ? selectedMonth(id):null;
    const requestedIndex=requested?list.findIndex(s=>s.title.startsWith(requested+'월 ·')):-1;
    const start=prior?.n ?? (requestedIndex>=0?requestedIndex:saved && saved.total===list.length?saved.page-1:0);
    select(Math.min(start,list.length-1),prior?.continuous??false,!prior?.review);
    const form=!admin && showReview?article.querySelector<HTMLDetailsElement>('#book-review'):null;
    review.current=form?()=>{
      // 후기만 쓰려고 건너뛸 때 읽던 쪽을 마지막 쪽으로 덮어쓰지 않는다.
      select(indexOf(form),false,false);
      form.open=true;
      form.querySelector('summary')?.focus({preventScroll:true});
      form.scrollIntoView({block:'start',behavior:'instant'});
    }:undefined;
    const openReview=()=>{
      if(location.hash!=='#book-review' || !review.current)return;
      review.current();
      history.replaceState(history.state,'',location.pathname+location.search);
    };
    const reviewFrame=requestAnimationFrame(openReview);
    window.addEventListener('hashchange',openReview);
    book.addEventListener('book:visit',visit);
    let frame=0;
    function scroll(){
      if(!all||frame)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        if(!all)return;
        let n=0;
        for(const entry of list){
          if((entry.parts[0]||entry.root).getBoundingClientRect().top>150)break;
          n++;
        }
        n=Math.max(0,n-1);
        if(n!==current){current=n;last.current={id,n,continuous:true};setIndex(n);save(n);observePage();}
      });
    }
    window.addEventListener('scroll',scroll,{passive:true});
    return ()=>{
      progress?.clear();
      document.removeEventListener('visibilitychange',observePage);
      cancelAnimationFrame(reviewFrame);
      window.removeEventListener('hashchange',openReview);
      review.current=undefined;
      window.removeEventListener('scroll',scroll);
      book.removeEventListener('book:visit',visit);
      cancelAnimationFrame(frame);
      for(const block of blocks)block.removeAttribute('data-book-hidden');
      for(const s of list)for(const part of s.parts)part.removeAttribute('data-book-hidden');
    };
  },[id,sections,annual,admin,firstVisit,onRead,showReview]);
  const count=pages.length;
  return <nav className="bk-turn no-print" aria-label="책장 넘기기" ref={nav}>
    {!!count && <>
      {!continuous && <div>
        {index>0?<button type="button" onClick={()=>go.current?.(index-1,false)}>‹ 이전 쪽</button>:<Link href="/vault">보관함</Link>}
        <span role="status">{index+1} / {count}쪽</span>
        {index+1<count?<button type="button" className="turn-next" onClick={()=>go.current?.(index+1,false)}>다음 쪽 ›</button>:<Link className="turn-next" href="/vault">보관함</Link>}
      </div>}
      <div className="bk-options">
        <button type="button" onClick={()=>go.current?.(index,!continuous)}>{continuous?'한 쪽씩 읽기':'전체 이어 읽기'}</button>
        {index>0&&<Link href="/vault">내 보관함</Link>}
        {index<count-1&&<button type="button" onClick={()=>go.current?.(count-1,false)}>저장·부록</button>}
        {showReview && !firstVisit && !continuous && index<count-1 && <button type="button" onClick={()=>review.current?.()}>구매 후기 남기기</button>}
      </div>
    </>}
  </nav>;
}
