'use client';
import { useId, useRef, useState } from 'react';
import { stageNames, type OwnerStage } from '@/lib/owner-stage';
import './owner-stage.css';

export function useOwnerStage() {
  const [stage,setStage] = useState<OwnerStage>();
  const [missing,setMissing] = useState(false);
  const first = useRef<HTMLButtonElement>(null);
  const errorId = useId();
  function select(value?:OwnerStage) {
    setStage(value);
    setMissing(false);
  }
  function requireStage() {
    if(stage) return true;
    setMissing(true);
    first.current?.focus({preventScroll:true});
    first.current?.scrollIntoView({block:'center'});
    return false;
  }
  function picker(onChange?:(s:OwnerStage)=>void, disabled=false) {
    return <div className="owner-stage" role="group" aria-label="사업 상황 선택" aria-describedby={missing?errorId:undefined}>
      <strong>지금 어떤 상황이세요?</strong>
      <div>{(['starting','running'] as const).map((value,i)=>
        <button type="button" key={value} ref={i===0?first:undefined} data-stage={value}
          disabled={disabled} aria-pressed={stage===value} onClick={()=>{select(value);onChange?.(value);}}>
          <b>{stage===value?'✓ ':''}{stageNames[value]}</b>
          <span>{i===0?'창업을 준비해요':'사업을 운영해요'}</span>
        </button>)}</div>
      {missing && <span role="alert" id={errorId}>풀이를 받을 분의 사업 상황을 선택해 주세요.</span>}
    </div>;
  }
  return {stage,select,requireStage,picker};
}
