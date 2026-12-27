'use client';

import { useEffect, useState, type ReactNode } from 'react';
import styles from './FortunePicker.module.css';

type Choice = { id:string; label:string };

// 본문은 서버에서 모두 렌더하고, 기존 일간별 주소(#무토 등)로 들어오면 그 글부터 보여 준다.
export default function FortunePicker({label,choices,children,columns=5,monthList=false,onChoose}:{
  label:string;choices:Choice[];children:ReactNode[];columns?:3|4|5;monthList?:boolean;onChoose?:(index:number)=>void;
}) {
  const [index,setIndex] = useState(0);
  const ids=choices.map(item=>item.id).join('|');
  useEffect(()=>{
    const keys=ids.split('|');
    function followHash() {
      let key='';
      try { key=decodeURIComponent(location.hash.slice(1)); } catch { return; }
      const found=keys.indexOf(key);
      if(found<0) return;
      setIndex(found);
      onChoose?.(found);
      requestAnimationFrame(()=>document.getElementById(key)?.scrollIntoView({block:'start'}));
    }
    followHash();
    window.addEventListener('hashchange',followHash);
    return ()=>window.removeEventListener('hashchange',followHash);
  },[ids,onChoose]);
  const List=monthList?'ol':'div';
  const Panel=monthList?'li':'div';
  return <div>
    <div role="group" aria-label={label} className={columns===4?styles.four:columns===3?styles.three:styles.five}>
      {choices.map(({id,label},i)=><button type="button" key={id} aria-controls={id} aria-pressed={index===i}
        onClick={()=>{
          setIndex(i);
          onChoose?.(i);
          history.replaceState(history.state,'','#'+encodeURIComponent(id));
        }}>{label}</button>)}
    </div>
    <List aria-live="polite" className={monthList?"ny-months":undefined}>
      {choices.map(({id},i)=><Panel id={id} key={id} hidden={index!==i} className={styles.panel}>{children[i]}</Panel>)}
    </List>
  </div>;
}
