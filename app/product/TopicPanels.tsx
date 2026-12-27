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
  useEffect(()=>{
    let frame=0;
    function sync() {
      cancelAnimationFrame(frame);
      const target=document.getElementById(location.hash.slice(1));
      const panel=target?.closest<HTMLElement>('[role="tabpanel"]');
      if (!target || !panel || !root.current?.contains(panel)) return;
      const leavingPanel=root.current.contains(document.activeElement);
      setSelected(panel.id);
      frame=requestAnimationFrame(()=>{
        if (target===panel) {
          root.current?.scrollIntoView({block:'start'});
          if (leavingPanel) panel.focus({preventScroll:true});
        }
        else target.scrollIntoView({block:'start'});
      });
    }
    sync();
    window.addEventListener('hashchange',sync);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('hashchange',sync);};
  },[initial]);
  function activate(index:number) {
    const id=panels[index].id;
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
