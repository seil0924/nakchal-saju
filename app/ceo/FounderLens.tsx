import { useState } from 'react';
import { founderLens, meetings, meetingPrompts } from '@/lib/founder-lens';
import { josa } from '@/lib/josa';
import type { TyPick } from '@/lib/tycoon';

export function MatchInsight({ pick }: { pick: TyPick }) {
  const view = founderLens(pick);
  const mine = view.basis.split('·').length;
  const peer = view.peerBasis.split('·').length;
  const reason = mine === 5 ? '내 명식에는 다섯 십성이 하나씩 있어요. 상황마다 어떤 역할이 편한지 아래 견적·입금·채용 예시로 비교해 보세요.'
    : view.basis === view.peerBasis ? `두 명식 모두 ${view.basis}${josa(view.basis,'이')} 가장 많아요.`
    : peer === 5 ? `내 쪽은 ${view.basis}${josa(view.basis,'이')} 가장 많고 상대는 다섯 십성이 고르게 보여요.`
    : `가장 많은 십성은 내 쪽이 ${view.basis}, 상대는 ${view.peerBasis}입니다.`;
  return <>
    <b className="tw-rep">내 명식으로 본 역할 · {view.roleShort}</b>
    <p>{reason} {mine < 5 && view.story}</p>
  </>;
}

export default function FounderLens({pick,items,choose}:{pick:TyPick;items:TyPick[];choose:(i:number)=>void}) {
  const [scene,setScene]=useState(0);
  const task=meetings[scene];
  const view=founderLens(pick);
  const mine=meetingPrompts(view.basis,task);
  const peer=meetingPrompts(view.peerBasis,task);
  const shared=mine.filter(m=>peer.some(p=>p.title===m.title));
  // 십성이 일부만 겹쳐도 같은 질문은 한 번만 보여 준다.
  const groups=[
    { label:'두 명식에 공통된 질문', questions:shared },
    { label:'내 명식', questions:mine.filter(m=>!shared.includes(m)) },
    { label:pick.name+' 명식', questions:peer.filter(p=>!shared.some(m=>m.title===p.title)) },
  ];
  return <section className="fl" aria-label="사업가 역할 비교">
    <span className="tw-tag">무료 · 사업가 비교</span>
    <h2>같은 제안에 무엇부터 물을까요?</h2>
    <div className="fl-roles">
      <div><small>나 · {view.basis}</small><b>{view.roleShort}</b></div>
      <div><small>{pick.name} · {view.peerBasis}</small><b>{view.peerShort}</b></div>
    </div>
    <p>{[view.basis,view.peerBasis].some(b=>b.split('·').length===5)
      ? '다섯 십성이 고르게 나타나는 쪽은 역할을 하나로 정하기 어려워요. 아래에서 두 사람 모두에게 해당하는 질문을 먼저 볼게요.'
      : view.why}</p>
    <div className="fl-cases">
      <div role="group" aria-label="가상 회의 주제">{meetings.map((m,i)=>
        <button type="button" key={m.name} aria-pressed={i===scene} onClick={()=>setScene(i)}>{m.name}</button>)}</div>
      <div aria-live="polite">
        <p>가상 상황 · {task.situation}</p>
        {groups.filter(g=>g.questions.length).map(({label,questions})=>
          <div key={label}>
            <b>{label}</b>
            {questions.map(q=><p key={q.title}><small>{q.title}</small> {q.text}</p>)}
          </div>)}
        <p className="fl-proof">{task.proof}</p>
      </div>
    </div>
    <details><summary>회의에서 더 물어볼 질문</summary><div className="fl-note">
      <b>내 역할에 비춰 볼 질문</b>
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
          <b>{p.name} · {p.tied?'공동 ':''}{p.rank}위 / {p.total}명</b>
          <span>{lens.peerShort}</span>
          <span>공통 {p.count}/6 · {lens.common.join(', ') || '없음'}</span>
          <span>{lens.contrast}</span>
        </button>;
      })}
    </details>}
  </section>;
}
