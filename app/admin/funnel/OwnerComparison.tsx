import React from 'react';
import {kstStamp} from '@/lib/admin-format';
import {stageNames} from '@/lib/owner-stage';
import type {Counts,Period} from '@/lib/owner-comparison';
import type {getOwnerComparison} from '@/lib/admin-owner-comparison';
import {CHANNEL} from '@/lib/visit';
import './comparison.css';

const devices={mobile:'모바일',tablet:'태블릿',desktop:'PC',unknown:'기기 미확인'};
const periods:Record<Period,string>={release:'비용 습관 설명 수정 전후',day:'연속 24시간씩',week:'연속 7일씩'};
const stamp=(at:number)=>kstStamp(new Date(at).toISOString())+':'+new Date(at).toISOString().slice(17,19);
const rate=(a:number,b:number)=>b?(100*a/b).toFixed(1)+'%':'—';
const change=(n1:number,d1:number,n2:number,d2:number)=>{
  if(!d1 || !d2)return '—';
  const delta=100*(n2/d2-n1/d1);
  return (delta>0?'+':'')+delta.toFixed(1)+'%p';
};

export default function OwnerComparison({result,days}:{result:Awaited<ReturnType<typeof getOwnerComparison>>;days:number}) {
  const {window:w,summary:s,full}=result;
  const release=w.period==='release';
  const labels=release?['수정 전','수정 후']:['이전','최근'];
  const matched=s?.pairs.filter(g=>g.comparable).length??0;
  const settled=s?.pending===0;
  function line(label:string,c:Counts,key:string){
    return <tr key={key}>
      <th scope="row">{label}</th><td>{c.first}</td><td>{c.free}</td><td>{c.preview}</td><td>{c.checkout}</td><td>{c.approved}</td>
      <td>{c.skipped} / {c.direct}</td>
      <td>{settled?rate(c.paid,c.first):'—'}</td>
      <td>{settled?rate(c.lostFree,c.free):'—'}</td>
      <td>{settled?rate(c.lostPreview,c.preview):'—'}</td>
      <td>{settled?rate(c.lostOrder,c.checkout+c.skipped):'—'}</td>
    </tr>;
  }
  const headings=<thead><tr>
    {['기간','첫 방문','무료 결과','미리보기','주문창','승인','미리보기 없이 주문창 / 승인','첫 방문 승인율','무료 후 이탈률','미리보기 후 이탈률','주문창 후 이탈률'].map(x=><th key={x} scope="col">{x}</th>)}
  </tr></thead>;
  return <section className="acard owner-compare" aria-labelledby="first-visit-title">
    <h2 id="first-visit-title">첫 방문에서 대표 사주 승인까지</h2>
    <nav aria-label="동일 기간 비교">{(Object.keys(periods) as Period[]).map(p=>
      <a key={p} href={'/admin/funnel?days='+days+'&compare='+p} aria-current={w.period===p?'page':undefined}>{periods[p]}</a>
    )}</nav>
    {!full?<p>두 기간의 첫 방문을 같은 기준으로 관측할 수 있을 때 비교합니다. 기록이 없는 기간은 0건으로 계산하지 않습니다.</p>:
    !s?<p role="alert">방문과 결제 원장을 함께 읽을 수 없어 비교를 보류했습니다.</p>:<>
      <p>{release && <>각 {w.duration/60000}분 · </>}{labels[0]} {stamp(w.start)} ~ {stamp(w.split)} · {labels[1]} {stamp(w.split)} ~ {stamp(w.end)} (한국시간)</p>
      <p>{release?'화면을 바꾸기 전부터 기기와 풀이를 함께 기록한 시간 중 양쪽에 공통으로 확보한 기간을 비교합니다. ':''}
        첫 방문부터 30분 동안 같은 방문에서 처음 본 대표 풀이를 추적합니다. 점검 방문 {s.excluded}건과 두 화면이 섞인 방문 {s.mixed}건을 제외했습니다.</p>
      <div className="compare-scroll" role="region" aria-label="첫 방문 진행 건수" tabIndex={0}>
        <table>{headings}<tbody>{line(labels[0],s.before,'a')}{line(labels[1],s.after,'b')}</tbody></table>
      </div>
      <p className="compare-status">{!settled?'관찰 중인 첫 방문 '+s.pending+'건이 있어 마지막 방문부터 30분이 지난 뒤 비율을 표시합니다. ':''}
        {matched?'같은 유입 경로·기기·준비 단계가 양쪽에 있는 조합 '+matched+'개입니다.':'유입 경로·기기·준비 단계가 양쪽에 모두 기록된 조합이 없어 증감을 계산하지 않았습니다.'}
      </p>
      {s.pairs.length>0 && <details open>
        <summary>유입 경로·기기·준비 단계별 비교</summary>
        <div className="compare-scroll" role="region" aria-label="같은 조건의 승인과 이탈" tabIndex={0}>
          <table>{headings}{s.pairs.map(({channel,device,stage,before:a,after:b,comparable})=>
            <tbody key={channel+device+stage}>
              <tr><th className="compare-group" scope="rowgroup" colSpan={11}>
                {CHANNEL[channel]} · {devices[device]} · {stage==='unknown'?'단계 미선택':stageNames[stage]}
                {settled && comparable?<span>승인율 {change(a.paid,a.first,b.paid,b.first)} · 무료 후 이탈률 {change(a.lostFree,a.free,b.lostFree,b.free)} · 주문창 후 이탈률 {change(a.lostOrder,a.checkout+a.skipped,b.lostOrder,b.checkout+b.skipped)}</span>:<span>증감 보류</span>}
              </th></tr>
              {line(labels[0],a,'a')}{line(labels[1],b,'b')}
            </tbody>
          )}</table>
        </div>
      </details>}
      <details>
        <summary>승인율과 이탈률 계산 기준</summary>
        <p>첫 방문은 새 익명 브라우저 키가 생긴 방문입니다. 키는 30일 뒤 만료됩니다. 유입과 기기는 처음 기록한 값, 사업 단계는 첫 무료 결과에서 선택한 값입니다.</p>
        <p>미리보기는 실제 예시가 보이거나 펼쳐진 경우입니다. 바로 주문한 경우는 옆 칸에 따로 셉니다. 첫 방문 승인율은 이 두 경로의 유상 승인 방문 수를 전체 첫 방문 수로 나눕니다.</p>
        <p>같은 방문의 서버 주문과 같은 풀이의 결제 원장이 모두 일치해야 승인입니다. 복채·0원·점검·환불은 승인에서 빠집니다. 반복 동작과 승인 재전송은 한 번만 셉니다.</p>
        <p>무료 후·미리보기 후 이탈률은 해당 화면을 본 방문 중 주문창을 열지 않은 비율입니다. 주문창 후 이탈률은 주문창을 연 방문 중 승인되지 않은 비율입니다. 기록 누락이나 늦은 결제도 이탈로 보일 수 있습니다. 분모가 없으면 —로 표시합니다.</p>
      </details>
    </>}
  </section>;
}
