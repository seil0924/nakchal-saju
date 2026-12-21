'use client';

import {useEffect,useRef,useState} from 'react';
import {sget,sset} from '@/lib/scope';
import ContinueBook,{jumpTo,useBookPosition,type BookPlace} from './ContinueBook';
import './book-reader.css';

export function BookReturn(){
  return <button type="button" className="bk-return no-print" onClick={()=>{
    const menu=document.querySelector<HTMLDetailsElement>('#rep .bk-menu');
    if(!menu)return;
    menu.open=true;
    menu.querySelector('summary')?.focus({preventScroll:true});
  }}>목차로 ↑</button>;
}

export default function BookContents(props:{
  id:string;firstVisit?:boolean;admin?:boolean;sections:ReadonlyArray<{html:string}>;
}) {
  const menu=useRef<HTMLDetailsElement>(null);
  const bar=useRef<HTMLDivElement>(null);
  const nav=useRef<HTMLElement>(null);
  const anchor=useRef<{node:HTMLElement;top:number}>();
  const [large,setLarge]=useState(false);
  const {list,current,saved}=useBookPosition(bar,props);

  useEffect(()=>{
    setLarge(sget('nk_annual_large')==='1');
    function outside(e:Event){
      if(menu.current?.open && !menu.current.contains(e.target as Node))menu.current.open=false;
    }
    function escape(e:KeyboardEvent){
      if(e.key!=='Escape'||!menu.current?.open)return;
      menu.current.open=false;
      menu.current.querySelector('summary')?.focus({preventScroll:true});
    }
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    document.addEventListener('keydown',escape);
    return ()=>{
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('focusin',outside);
      document.removeEventListener('keydown',escape);
    };
  },[]);

  // 글자를 확대해도 화면 위쪽에서 읽던 문단이 보이게 한다.
  function resize(){
    const y=(bar.current?.getBoundingClientRect().bottom??0)+36;
    const node=document.elementFromPoint(innerWidth/2,y)?.closest<HTMLElement>('#rep :is(p,blockquote,summary,h2,h3,li,.bk-year,.bk-chapter,[tabindex],.tkrow,.ssrow,.bgcard,.myrow,.syrow)');
    if(node)anchor.current={node,top:node.getBoundingClientRect().top};
    sset('nk_annual_large',large?'0':'1');
    setLarge(!large);
  }
  useEffect(()=>{
    if(!anchor.current)return;
    const {node,top}=anchor.current;
    anchor.current=undefined;
    if(node.isConnected)window.scrollBy({top:node.getBoundingClientRect().top-top,behavior:'instant'});
  },[large]);

  function visit(node?:HTMLElement|null){
    if(menu.current)menu.current.open=false;
    if(node)jumpTo(node);
  }
  function find(group:BookPlace['group']){
    const panel=nav.current;
    const heading=panel?.querySelector<HTMLElement>('#br-'+group);
    if(!panel || !heading)return;
    heading.focus({preventScroll:true});
    panel.scrollTop+=heading.getBoundingClientRect().top-panel.getBoundingClientRect().top;
  }
  const chapters=list.filter(p=>p.group==='chapters');
  const topics=list.filter(p=>p.group==='topics');
  const questions=list.filter(p=>p.group==='questions');
  const cases=list.filter(p=>p.group==='cases');
  const extras=list.filter(p=>p.group==='extras');
  function entry(row:BookPlace){
    return <button key={row.key} type="button" data-place-key={row.key} aria-current={current===row?'location':undefined} onClick={()=>visit(row.node)}>
      {row.group==='chapters' && <span>{row.label}</span>}{row.title}
    </button>;
  }
  return <>
    <div className="br-tools no-print" ref={bar} data-large={large}>
      <details className="bk-menu" ref={menu} onToggle={()=>{
        if(menu.current?.open && nav.current)nav.current.scrollTop=0;
      }}>
        <summary>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M1 4h2m3 0h13M1 10h2m3 0h13M1 16h2m3 0h13"/></svg>
          <span>목차</span><span>닫기</span>
        </summary>
        <div className="br-panel">
          <div className="br-shortcuts" role="group" aria-label="목차에서 찾기">
            {chapters.length>0 && <button type="button" onClick={()=>find('chapters')}>본문</button>}
            {topics.length>0 && <button type="button" onClick={()=>find('topics')}>소제목</button>}
            {questions.length>0 && <button type="button" onClick={()=>find('questions')}>고민</button>}
            {cases.length>0 && <button type="button" onClick={()=>find('cases')}>사례</button>}
            {extras.length>0 && <button type="button" onClick={()=>find('extras')}>부록</button>}
          </div>
          <nav ref={nav} aria-label="이 책에서 바로 읽기">
            <button type="button" onClick={()=>visit(bar.current?.closest('.paid-book'))}>첫 화면과 PDF 다운로드 ↑</button>
            {!!questions.length && <section>
              <h2 id="br-questions" tabIndex={-1}>함께 담긴 고민 · 추가 결제 없음</h2>
              {questions.map(entry)}
            </section>}
            {!!chapters.length && <section>
              <h2 id="br-chapters" tabIndex={-1}>본문 {chapters.length}장</h2>
              {chapters.map(entry)}
            </section>}
            {!!topics.length && <div>
              <h2 id="br-topics" tabIndex={-1}>소제목으로 찾기</h2>
              {chapters.map(chapter=>{
                const parts=topics.filter(p=>p.label===chapter.label);
                if(!parts.length)return null;
                return <div key={chapter.key}>
                  <h3>{chapter.label}　{chapter.title}</h3>
                  {parts.map(entry)}
                </div>;
              })}
            </div>}
            {!!cases.length && <div>
              <h2 id="br-cases" tabIndex={-1}>내 일에 대입해 보는 사례</h2>
              {cases.map(entry)}
            </div>}
            {!!extras.length && <div>
              <h2 id="br-extras" tabIndex={-1}>부록</h2>
              {extras.map(entry)}
            </div>}
          </nav>
        </div>
      </details>
      <span>{current?.label??'첫 화면'}</span>
      <button type="button" className="br-size" aria-pressed={large} onClick={resize}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d={large?'M2 11l6 5L18 4':'M1 7V4h11v3M6.5 4v12M3.5 16h6M12 12h7m-3.5-3.5v7'}/>
        </svg>
        큰 글씨
      </button>
    </div>
    {saved && <ContinueBook saved={saved}/>}
  </>;
}
