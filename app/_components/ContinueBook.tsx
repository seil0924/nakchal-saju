'use client';
import { useEffect,useState } from 'react';
import {sget,sset,srem} from '@/lib/scope';

// 이 기기에 장 번호만 기억한다. 새로 열면 처음부터 읽을지 이어 읽을지 본인이 정한다.
export default function ContinueBook({id,firstVisit}:{id:string;firstVisit?:boolean}) {
  const [saved,setSaved]=useState<{id:string;index:number;label:string}>();
  useEffect(()=>{
    const chapters=Array.from(document.querySelectorAll<HTMLElement>('#rep > .bk-chapter'));
    if(chapters.length<2) return;
    const key='nk_last_chapter_'+id;
    const index=Number(sget(key));
    const label=chapters[index]?.querySelector('h2')?.textContent;
    if (!firstVisit && index>0 && label) setSaved({id,index,label});
    // Chromium은 pagehide 때 전환 효과의 첫 프레임 좌표를 돌려주기도 한다.
    // 화면에 보이는 변환값 대신 본문에서 각 장이 시작되는 위치를 사용한다.
    function top(el:HTMLElement){
      let y=0;
      for(let node:HTMLElement|null=el;node;node=node.offsetParent as HTMLElement|null)y+=node.offsetTop;
      return y;
    }
    let last:number|undefined;
    function remember(){
      if (window.scrollY<50 || !chapters[0].isConnected) return;
      const edge=window.scrollY+Math.min(220,window.innerHeight*.33);
      const current=chapters.findIndex(el=>{
        const y=top(el);
        return y<=edge && y+el.offsetHeight>edge;
      });
      if(current===last) return;
      last=current;
      const end=chapters[chapters.length-1];
      if(current>0) sset(key,String(current));
      else if(current===0 || top(end)+end.offsetHeight<edge)srem(key);
    }
    // Next 내부 이동에서는 pagehide가 발생하지 않을 수 있다.
    let timeout:number|undefined;
    function scroll(){
      if(timeout!==undefined)return;
      timeout=window.setTimeout(()=>{timeout=undefined;remember();},350);
    }
    window.addEventListener('scroll',scroll,{passive:true});
    function hide(){ if(document.visibilityState==='hidden')remember(); }
    window.addEventListener('pagehide',remember);
    document.addEventListener('visibilitychange',hide);
    return ()=>{
      window.removeEventListener('scroll',scroll);
      window.clearTimeout(timeout);
      window.removeEventListener('pagehide',remember);
      document.removeEventListener('visibilitychange',hide);
      if(chapters[0].isConnected)remember();
    };
  },[id,firstVisit]);
  if(!saved||saved.id!==id||firstVisit) return null;
  return <button type="button" className="bk-resume no-print" onClick={()=>{
    const target=document.querySelectorAll<HTMLElement>('#rep > .bk-chapter')[saved.index];
    if (!target) return;
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }}>지난번에 읽던 {saved.index+1}장부터 이어 읽기 ↓<span>{saved.label}</span></button>;
}
