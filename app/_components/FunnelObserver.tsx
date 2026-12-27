'use client';
import { useEffect, useRef, useState } from 'react';
import { newJourney, trackFunnel } from '@/lib/funnel-client';
import type { Journey, FunnelEvent } from '@/lib/funnel';
export function useEntryJourney(source: 'home' | 'ceo' | 'sajang', readyKey: string | null, ownerStage?:Journey['ownerStage']) {
  const [journey, setJourney] = useState<Journey | null>(null);
  const current = useRef<{ key: string; journey: Journey | null } | null>(null);
  useEffect(() => {
    const key = source + ':' + readyKey + ':' + (ownerStage ?? '');
    const j = !readyKey ? null : current.current?.key === key ? current.current.journey : newJourney(source, 'daepyo', ownerStage);
    current.current = { key, journey: j };
    setJourney(j); trackFunnel(j, 'entry_result');
  }, [source, readyKey, ownerStage]);
  return readyKey && current.current?.key===source+':'+readyKey+':'+(ownerStage??'') ? journey : null;
}
// 도구별 첫 결과가 바뀌면 새 여정으로 구분한다. 입력값은 서버 로그에 보내지 않는다.
export function useToolJourney(cat:string, key:string|null) {
  const [current,setCurrent]=useState<{key:string;journey:Journey|null}|null>(null);
  useEffect(()=>{
    if(!key){setCurrent(null);return;}
    const journey=newJourney('tool',cat);
    setCurrent(prev=>prev?.key===key && prev.journey?.cat===cat ? prev : {key,journey});
  },[cat,key]);
  const journey=key && current?.key===key && current.journey?.cat===cat ? current.journey : null;
  useEffect(()=>{trackFunnel(journey,cat==='bokchae'?'checkout_open':'free_result');},[cat,journey]);
  return journey;
}

export default function FunnelObserver({ journey, event, children, admin = false }: {
  journey?: Journey | null; event: FunnelEvent; children: React.ReactNode; admin?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || !journey || admin) return;
    if(typeof IntersectionObserver==='undefined')return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting && e.intersectionRatio>=0.1)) { trackFunnel(journey, event); observer.disconnect(); }
    }, { threshold: 0.1 });
    observer.observe(el); return () => observer.disconnect();
  }, [journey?.id, journey?.cat, event, admin]);
  return <div ref={ref}>{children}</div>;
}
