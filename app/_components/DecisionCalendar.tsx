'use client';
import { useState } from 'react';
import type { DecisionMonths } from '@/lib/decision-months';
import './decision-calendar.css';

const topics = { business:'사업운', money:'금전운', contract:'계약운', partner:'동업운' } as const;
type Topic = keyof typeof topics;
type Month = DecisionMonths[number];

function initial(focus?:string):Topic {
  if (focus==='card-money') return 'money';
  if (focus==='card-contract') return 'contract';
  if (focus==='card-partner' || focus==='ceo-role') return 'partner';
  return 'business';
}
const short = (s:string) => Number(s.slice(5,7))+'월 '+Number(s.slice(8))+'일';
const label = (m:Month) => m.from.slice(0,4)+'년 '+short(m.from)+' ~ '+(m.from.slice(0,4)!==m.to.slice(0,4)?m.to.slice(0,4)+'년 ':'')+short(m.to);
const option = (m:Month) => m.from.slice(0,4)+'. '+Number(m.from.slice(5,7))+'월 · '+m.term+' · '+m.title;

function MonthCard({ month:m, topic }: { month:Month; topic:Topic }) {
  return <article className="dm-card">
    <span>{label(m)}</span>
    <h3>{m.term} · {m.title}</h3>
    <p>이달의 천간과 내 일간의 관계를 십성으로 읽으면 <b>{m.star}</b>입니다. 명리에서는 {m.meaning}에 주목해요.</p>
    <div className="dm-action">
      <b>{topics[topic]} · 이렇게 해보세요</b>
      <p>{m.actions[topic]}</p>
    </div>
    <p><b>한 번 더 확인할 것</b><br/>{m.check}</p>
    <details>
      <summary>내 사주와 {m.name}월의 관계</summary>
      <p>내 일간은 {m.day}입니다. {m.term==='소한' && '소한은 입춘 전이라 명리에서는 아직 전년의 흐름으로 읽어요. '}{m.year}년의 천간에서 읽은 주제는 ‘{m.annualTitle}’({m.annual})입니다. {m.annual===m.star ? '이달 천간에도 같은 십성이 나타나요. 같은 주제를 다시 살피는 계기로 삼아 보세요.' : '여기에 이달의 주제인 ‘'+m.title+'’도 함께 살펴보세요.'}</p>
      <p>{m.name}({m.hanja})월의 천간은 {m.star}, 지지에 든 중심 기운인 본기는 {m.branch}입니다. 위의 확인 항목은 이 본기를 기준으로 골랐어요.</p>
      {m.relation && <p>태어난 날의 지지({m.dayBranch})와 이달의 지지({m.branchName})는 {m.relation==='육합'?'육합을 이룹니다. 협업에서 서로 기대하는 역할이 같은지 물어보세요.':m.relation==='충'?'충을 이룹니다. 일정이 바뀌었을 때 쓸 대안을 점검해 보세요.':'같아요. 익숙한 방식이 이번 거래에도 맞는지 확인해 보세요.'} 이 관계만으로 길흉을 판단하지 않아요.</p>}
    </details>
  </article>;
}

export default function DecisionCalendar({ months, focus }: { months:DecisionMonths; focus?:string }) {
  const [topic,setTopic] = useState<Topic>(()=>initial(focus));
  const [index,setIndex] = useState(0);
  const [compare,setCompare] = useState<number|null>(null);
  const [date,setDate] = useState('');
  const current=months[index];
  const other=compare===null?null:months[compare];
  const last=months[months.length-1];
  const invalid=date && (date<months[0].from || date>last.to);
  function change(i:number) {
    if (i===compare) setCompare(index);
    setIndex(i);
  }
  return <>
    <section className="dm-print print-only" style={{display:'none'}}>
      {months.map((m,i)=><article key={m.from}>
        {i===0 && <header>
          <h2>열두 달 사업 수첩 · {topics[topic]}</h2>
          <p>한국 시각 정오의 월주로 나눈 절기월입니다. 실제 수익이나 성사를 예측하는 자료가 아닙니다.</p>
        </header>}
        <h3>{label(m)} · {m.term} {m.name}월{index===i?' 〔선택〕':compare===i?' 〔비교〕':''}</h3>
        <p><b>{m.title} · {m.star}</b>　{m.actions[topic]}</p>
        <p><b>확인할 점 · 본기 {m.branch}</b>　{m.check}</p>
      </article>)}
    </section>
    <section className="dm no-print" id="decision-calendar" tabIndex={-1} aria-labelledby="decision-title">
    <header>
      <div><span>대표 사주 · 구매에 포함</span>
        <h2 id="decision-title">열두 달 사업 수첩</h2></div>
      <img src="/tiger/timing.webp" width="116" height="77" alt="" />
    </header>
    <p>이번 절기부터 열두 달 동안, 어떤 일을 먼저 챙길까요? 날짜를 넣으면 해당 절기월의 풀이가 열려요.</p>
    <div className="dm-tabs no-print" role="group" aria-label="사업 수첩 주제">
      {(Object.keys(topics) as Topic[]).map(t=><button key={t} type="button" aria-pressed={t===topic} onClick={()=>setTopic(t)}>{topics[t]}</button>)}
    </div>
    <div className="dm-tools no-print">
      <label>살펴볼 달
        <select value={index} onChange={e=>{change(+e.target.value);setDate('');}}>
          {months.map((m,i)=><option key={m.from} value={i}>{option(m)}</option>)}
        </select>
      </label>
      <label>일정으로 찾기
        <input type="date" autoComplete="off" min={months[0].from} max={last.to} value={date} aria-invalid={!!invalid}
          onChange={e=>{
            const selected=e.target.value;
            setDate(selected);
            const i=months.findIndex(m=>m.from<=selected && selected<=m.to);
            if(i>=0) change(i);
          }}/>
      </label>
    </div>
    {invalid && <p className="dm-error no-print" role="alert">{months[0].from}부터 {last.to}까지 선택할 수 있어요. 앞서 선택한 달을 계속 표시합니다.</p>}
    <div className="dm-compare no-print">
      {other ? <>
        <label>비교할 달
          <select value={compare!} onChange={e=>setCompare(+e.target.value)}>
            {months.map((m,i)=>i!==index && <option key={m.from} value={i}>{option(m)}</option>)}
          </select>
        </label>
        <button type="button" onClick={()=>setCompare(null)}>비교 닫기</button>
      </> : <button type="button" onClick={()=>setCompare(index===months.length-1?index-1:index+1)}>다른 달과 나란히 비교하기</button>}
    </div>
    <div aria-live="polite" aria-atomic="true" className={'dm-pair'+(other?' dm-two':'')}>
      {other && <div className="dm-summary">
        {[current,other].map(m=><div key={m.from}>
          <span>{m.from.slice(0,4)}년 {short(m.from)}부터</span>
          <strong>{m.title}</strong><span>{m.star} · 본기 {m.branch}</span>
        </div>)}
        {current.star===other.star && <p>천간의 십성이 같아 주제와 제안은 같아요. 지지 본기에서 읽은 확인 항목을 비교해 보세요.</p>}
      </div>}
      <MonthCard key={current.from} month={current} topic={topic} />
      {other && <MonthCard key={other.from} month={other} topic={topic} />}
    </div>
    <p className="dm-save">PDF로 저장하면 {topics[topic]} 열두 달이 모두 담겨요. 선택한 달과 비교한 달은 따로 표시해요.</p>
    <button type="button" className="dm-export" onClick={()=>window.print()}>전체 리포트 인쇄·PDF 저장</button>
    <small>조회일이 속한 절기월부터 표시합니다. 한국 시각 정오의 월주를 기준으로 하루를 구분해 절입 당일의 시각별 차이는 반영하지 않아요. 전통 명리로 살펴본 참고용 질문이며 실제 수익이나 계약 성사를 예측하지 않습니다.</small>
  </section>
  </>;
}
