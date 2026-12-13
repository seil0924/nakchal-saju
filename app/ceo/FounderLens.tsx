import { useState } from 'react';
import { founderLens, meetings, meetingPrompts } from '@/lib/founder-lens';
import type { TyPick } from '@/lib/tycoon';

export default function FounderLens({pick,items,choose}:{pick:TyPick;items:TyPick[];choose:(i:number)=>void}) {
  const [scene,setScene]=useState(0);
  const task=meetings[scene];
  const view=founderLens(pick);
  return <section className="fl" aria-label="사업가 역할 비교">
    <span className="tw-tag">같은 제안서를 받았다면?</span>
    <h2>내 역할은 {view.roleShort}</h2>
    <p>{view.story}</p>
    <div className="fl-roles">
      <div><small>나 · {view.basis}</small><b>{view.role}</b></div>
      <div><small>{pick.name} · {view.peerBasis}</small><b>{view.peer}</b></div>
    </div>
    <p>{view.why} {view.contrast}</p>
    <div className="fl-cases">
      <h3>같은 조건에서 무엇부터 물을까요?</h3>
      <div role="group" aria-label="가상 회의 주제">{meetings.map((m,i)=>
        <button type="button" key={m.name} aria-pressed={i===scene} onClick={()=>setScene(i)}>{m.name}</button>)}</div>
      <div aria-live="polite">
        <p>가상 상황 · {task.situation}</p>
        {[[view.basis,view.basis===view.peerBasis?'두 명식에 공통된 질문':'내 명식'],[view.peerBasis,pick.name+' 명식']].map(([basis,label],i)=>
          i && view.basis===view.peerBasis ? null : <div key={label}>
            <b>{label}</b>
            {meetingPrompts(basis,task).map(q=><p key={q.title}><small>{q.title}</small> {q.text}</p>)}
          </div>)}
        <p className="fl-proof">{task.proof}</p>
      </div>
    </div>
    <details><summary>회의에서 더 물어볼 질문</summary><div className="fl-note">
      <b>내 회의에서 먼저 꺼낼 질문</b>
      <p>{view.ask}</p>
      {view.second && <p>한 걸음 더 나가면<br/>{view.second}</p>}
    </div></details>
    <small>출생 시각을 뺀 여섯 글자에서 일간을 제외하고 가장 많은 십성을 역할에 빗댔어요. 동률이면 모두 표시해요. 실제 인물의 경영 방식과는 다를 수 있어요.</small>
    {items.length>1 && <details className="fl-compare">
      <summary>세 명의 공통점과 차이 한눈에 보기</summary>
      <p>나와 겹친 항목 수가 같으면 공동 순위예요. 이름을 누르면 위의 풀이도 바뀝니다.</p>
      {items.map((p,i)=>{
        const lens=founderLens(p);
        return <button type="button" key={p.slug} aria-pressed={p.slug===pick.slug} onClick={()=>choose(i)}>
          <b>{p.name} · {items.some(t=>t.slug!==p.slug && t.rank===p.rank)?'공동 ':''}{p.rank}위 / {p.total}명</b>
          <span>{lens.peer}</span>
          <span>공통 {p.count}/6 · {lens.common.join(', ') || '없음'}</span>
          <span>{lens.contrast}</span>
        </button>;
      })}
    </details>}
  </section>;
}
