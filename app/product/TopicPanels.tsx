'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import './topic-panels.css';

type Panel = { id:string; label:string; content:ReactNode };

// Keep all panels in server HTML. Existing bookmarks may target a link or
// heading inside a panel, so resolve the closest panel before scrolling.
export default function TopicPanels({ label, panels, initial }: {
  label:string; panels:Panel[]; initial?:string;
}) {
  const root=useRef<HTMLDivElement>(null);
  const [selected,setSelected]=useState(initial ?? panels[0].id);
  const [jump,setJump]=useState<{target:HTMLElement;panel:HTMLElement;leavingPanel:boolean}>();
  useEffect(()=>{
    function sync() {
      const target=document.getElementById(location.hash.slice(1));
      const panel=target?.closest<HTMLElement>('[role="tabpanel"]');
      if (!target || !panel || !root.current?.contains(panel)) return;
      // 지정한 안내 링크로 들어왔을 때만 관련 항목을 펼친다. 직접 탭을 고른 경우는 유지한다.
      const disclosure=target.querySelector<HTMLDetailsElement>('details[data-open-on-link]');
      if (disclosure?.dataset.openOnLink?.split(' ').includes(target.id)) disclosure.open=true;
      const leavingPanel=root.current.contains(document.activeElement);
      setSelected(panel.id);
      setJump({target,panel,leavingPanel});
    }
    sync();
    window.addEventListener('hashchange',sync);
    return ()=>window.removeEventListener('hashchange',sync);
  },[initial]);
  // 숨겨진 패널은 위치를 알 수 없어, 선택이 실제 DOM에 반영된 뒤 목적지로 이동한다.
  useEffect(()=>{
    if(!jump || jump.panel.id!==selected)return;
    const {target,panel,leavingPanel}=jump;
    const frame=requestAnimationFrame(()=>{
      if(panel.hidden || location.hash.slice(1)!==target.id)return;
      if(target===panel){
        root.current?.scrollIntoView({block:'start',behavior:'instant'});
        if(leavingPanel)panel.focus({preventScroll:true});
      }else{
        target.scrollIntoView({block:'start',behavior:'instant'});
        if(target.hasAttribute('tabindex'))target.focus({preventScroll:true});
      }
    });
    return ()=>cancelAnimationFrame(frame);
  },[jump,selected]);
  function activate(index:number) {
    const id=panels[index].id;
    setJump(undefined);
    setSelected(id);
    history.replaceState(null,'','#'+id);
    document.getElementById(id+'-tab')?.focus({preventScroll:true});
  }
  return <div className="catalog-topics" ref={root}>
    <div role="tablist" aria-label={label}>
      {panels.map(({id,label},index)=><button key={id} id={id+'-tab'} type="button"
        role="tab" aria-selected={id===selected} aria-controls={id} tabIndex={id===selected?0:-1}
        onClick={()=>activate(index)}
        onKeyDown={event=>{
          const count=panels.length;
          const next = {ArrowRight:(index+1)%count,ArrowLeft:(index+count-1)%count,Home:0,End:count-1}[event.key];
          if (next!==undefined) {event.preventDefault();activate(next);}
        }}>{label}</button>)}
    </div>
    {panels.map(({id,content})=><div key={id} id={id} role="tabpanel" tabIndex={0}
      aria-labelledby={id+'-tab'} hidden={id!==selected}>{content}</div>)}
  </div>;
}
