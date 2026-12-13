'use client';
import {useState} from 'react';
import { cashRunway } from '@/lib/cash-runway';
import './cash-runway.css';

const preset=['3000000','6000000','4500000','2500000','3000000','5000000','4000000'];
const labels=['시작 잔액','1~30일 입금','1~30일 지출','31~60일 입금','31~60일 지출','61~90일 입금','61~90일 지출'];
const won=(n:number)=>n.toLocaleString('ko-KR')+'원';
export default function CashRunway(){
  const [values,setValues]=useState(preset);
  const result=cashRunway(values);
  return <section id="cash-runway" tabIndex={-1} className="runway" style={{scrollMarginTop:96}} aria-label="90일 자금 계산표">
    <h3>입금이 30일씩 늦어지면?</h3>
    <p>{values===preset?'가상 거래 예시입니다.':'직접 입력한 금액입니다.'} 원 단위로 입력하세요. 입력값은 서버에 전송하지 않으며 이 화면을 벗어나면 초기화됩니다.</p>
    <button type="button" className="no-print" onClick={()=>setValues(preset)}>예시로 초기화</button>
    <div>{labels.map((label,i)=>{
      const valid=/^\d{1,11}$/.test(values[i]);
      return <label key={i}>{label}
        <input type="text" inputMode="numeric" className="no-print" autoComplete="off" aria-invalid={!valid}
          value={values[i]} onChange={e=>{
            const value=e.target.value.normalize('NFKC').replace(/[,\s]/g,'');
            setValues(old=>old.map((v,k)=>k===i?value:v));
          }}/>
        <span>{valid?won(Number(values[i])):'0을 포함해 11자리 이내 정수로 입력하세요.'}</span>
      </label>;
    })}</div>
    <article aria-live="polite">{result ? <>
      <b>{result.shortage?'지연될 때 '+result.first+'일째부터 잔액이 부족합니다. 기간 말 기준 최대 부족액은 '+won(result.shortage)+'입니다.':'입금이 늦어져도 세 기간 말 잔액은 모두 0원 이상입니다.'}</b>
      <dl>{result.rows.map(r=><div key={r.day}><dt>{r.day}일 잔액</dt><dd>예정대로 {won(r.planned)}</dd><dd>30일 지연 {won(r.late)}</dd></div>)}</dl>
    </>:<b>표시한 입력값을 수정하면 잔액을 다시 계산합니다.</b>}</article>
    <p>각 기간의 입금 전체가 다음 기간으로 밀리고 지출은 그대로 나간다고 가정해요. 이전 미수금과 기간 중 일별 잔액은 반영하지 않아요. 기간 말에 돈이 남아도 실제 지급일에는 부족할 수 있습니다.</p>
  </section>;
}
