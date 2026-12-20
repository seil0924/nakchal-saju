'use client';

import {useRef} from 'react';
import type {Consultation} from '@/lib/owner-concern';

// 같은 책 안의 위치만 바꾼다. 주소와 방문 기록, 구매한 풀이를 그대로 유지한다.
export function BookReturn(){
  return <button type="button" className="bk-return no-print" onClick={()=>{
    const menu=document.querySelector<HTMLDetailsElement>('#rep .bk-menu');
    if(!menu)return;
    menu.open=true;
    menu.querySelector('summary')?.focus({preventScroll:true});
    menu.scrollIntoView({block:'start',behavior:'instant'});
  }}>목차로 ↑</button>;
}

export default function BookContents({chapters,questions,extras}:{
  chapters:string[];questions?:Consultation['others'];extras:Record<string,string>;
}){
  const menu=useRef<HTMLDetailsElement>(null);
  if(chapters.length<4 && !questions?.length)return null;
  function go(id:string){
    const target=document.getElementById(id);
    if(!target || !menu.current)return;
    menu.current.open=false;
    const question=target instanceof HTMLDetailsElement;
    if(question)target.open=true;
    const focus=target.querySelector<HTMLElement>(question?'summary':'h2');
    if(focus){
      if(!question)focus.tabIndex=-1;
      focus.focus({preventScroll:true});
    }
    target.scrollIntoView({block:'start',behavior:'instant'});
  }
  return <details className="bk-menu no-print" ref={menu}>
    <summary>{questions?.length?'목차와 다른 고민 바로 보기':'목차에서 골라 읽기'}</summary>
    <nav aria-label="이 책에서 바로 읽기">
      {!!questions?.length && <section>
        <h2>함께 담긴 고민 · 추가 결제 없음</h2>
        {questions.map(q=><button key={q.id} type="button" onClick={()=>go('bk-topic-'+q.id)}>{q.question}</button>)}
      </section>}
      {Object.keys(extras).length>0 && <section>
        <h2>함께 읽는 자료</h2>
        {Object.entries(extras).map(([id,title])=>
          <button type="button" key={id} onClick={()=>go(id)}>{title}</button>)}
      </section>}
      <section>
        <h2>본문 {chapters.length}장</h2>
        {chapters.map((t,i)=><button key={i} type="button" onClick={()=>go('bk-section-'+i)}>
          <span>{i+1}장</span>{t}
        </button>)}
      </section>
    </nav>
  </details>;
}
