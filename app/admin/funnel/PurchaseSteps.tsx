import React from 'react';
import {CHANNEL} from '@/lib/visit';
import {kstStamp} from '@/lib/admin-format';
import type {getFirstSteps} from '@/lib/admin-owner-comparison';
import type {RepeatCounts,RepeatMetrics} from '@/lib/repeat-metrics';
import Insights from './Insights';
import type {getRepeatMetrics} from '@/lib/admin-repeat-metrics';
import {firstSteps} from '@/lib/purchase-steps';
import './comparison.css';

const devices={desktop:'PC',mobile:'모바일',tablet:'태블릿',unknown:'기기 미확인'};
const channels={...CHANNEL,unknown:'경로 미확인'};
const pct=(n:number,d:number)=>d?(100*n/d).toFixed(1)+'%':'—';
const fraction=(n:number,d:number)=>d?n+' / '+d+' · '+pct(n,d):'—';
type Props={
  steps:Awaited<ReturnType<typeof getFirstSteps>>;repeat:RepeatMetrics|Awaited<ReturnType<typeof getRepeatMetrics>>;
  days:number;period:string;channel?:string;device?:string;
};
function Repeat({row:r}:{row:RepeatCounts}) {
  return <>
    <p>전체 상품 고객 승인 <b>{r.payments}건</b> · 4,900원 대표 사주 구매 고객 {r.owners}명 · 세트 이동을 측정할 수 있는 고객 {r.eligible}명</p>
    <div className="compare-scroll" role="region" aria-label="세트 추가 구매" tabIndex={0}>
      <table><thead><tr><th>추가 구매 단계</th><th>고객 수 / 대상 · 비율</th></tr></thead>
        <tbody>
          <tr><th scope="row">1인 세트 이동</th><td>{fraction(r.moved,r.eligible)}</td></tr>
          <tr><th scope="row">이동 후 차액 주문</th><td>{fraction(r.attempted,r.moved)}</td></tr>
          <tr><th scope="row">주문 후 차액 승인</th><td>{fraction(r.approved,r.attempted)}</td></tr>
          <tr><th scope="row">이동 후 차액 승인</th><td>{fraction(r.approved,r.moved)}</td></tr>
        </tbody>
      </table>
    </div>
    <h3>상품별 재구매율</h3>
    {r.products.length?<div className="compare-scroll" role="region" aria-label="상품별 재구매" tabIndex={0}>
      <table><thead><tr><th>먼저 산 상품</th><th>구매 고객</th><th>이후 모든 상품</th><th>이후 같은 상품</th></tr></thead>
        <tbody>{r.products.map(p=><tr key={p.product}><th scope="row">{p.product}</th><td>{p.buyers}명</td>
          <td>{fraction(p.repeaters,p.buyers)}</td><td>{fraction(p.sameProduct,p.buyers)}</td></tr>)}</tbody>
      </table>
    </div>:<p>이 조건에서 재구매를 확인할 수 있는 상품 구매가 없습니다.</p>}
  </>;
}
export default function PurchaseSteps({steps,repeat,days,period,channel,device}:Props) {
  const ch=Object.prototype.hasOwnProperty.call(channels,channel??'')?channel as keyof typeof channels:undefined;
  const dev=Object.prototype.hasOwnProperty.call(devices,device??'')?device as keyof typeof devices:undefined;
  const summary=steps && firstSteps(steps.paths.filter(p=>(!ch||p.channel===ch)&&(!dev||p.device===dev)),steps.now);
  const group=ch && dev?repeat?.bySegment.find(g=>g.channel===ch&&g.device===dev):
    ch?repeat?.byChannel.find(g=>g.channel===ch):dev?repeat?.byDevice.find(g=>g.device===dev):repeat?.overall;
  return <section className="acard owner-compare purchase-steps" id="purchase-steps" aria-labelledby="steps-title">
    <h2 id="steps-title">첫 결제와 추가 구매 · 최근 {days}일</h2>
    <form className="purchase-filter" action="/admin/funnel#purchase-steps" method="get">
      <input type="hidden" name="days" value={days}/><input type="hidden" name="compare" value={period}/>
      <label>유입 경로<select name="channel" defaultValue={ch??''}>
        <option value="">전체 경로</option>{Object.entries(channels).map(([key,text])=><option key={key} value={key}>{text}</option>)}
      </select></label>
      <label>기기<select name="device" defaultValue={dev??''}>
        <option value="">전체 기기</option>{Object.entries(devices).map(([key,text])=><option key={key} value={key}>{text}</option>)}
      </select></label>
      <button type="submit">조회</button>
    </form>
    <h3>대표 사주 · {ch?channels[ch]:'전체 경로'} · {dev?devices[dev]:'전체 기기'}</h3>
    {summary && steps?<><p>{kstStamp(steps.start)}부터 첫 방문 <b>{summary.first}명</b> · 30분 관찰 완료 {summary.done}명 · 관찰 중 {summary.pending}명 · 대표 사주 승인 {fraction(summary.paid,summary.done)}</p>
      <div className="compare-scroll" role="region" aria-label="첫 결제 단계별 전환과 이탈" tabIndex={0}>
        <table><thead><tr><th>도달 단계</th><th>기준</th><th>도달 / 대상</th><th>전환율</th><th>이탈률</th></tr></thead>
          <tbody>{summary.rows.map(r=><tr key={r.label+r.from}><th scope="row">{r.label}</th>
            <td>{r.from}</td><td>{r.base?r.advanced+' / '+r.base:'—'}</td><td>{pct(r.advanced,r.base)}</td>
            <td>{r.optional?'선택 단계':pct(r.base-r.advanced,r.base)}</td></tr>)}</tbody>
        </table>
      </div>
      <p>¹ 날짜 검증 기록을 추가한 화면부터 집계합니다. 유료 예시를 건너뛰고 주문창에 들어간 {summary.direct}명도 승인 대상에 포함합니다.</p>
      <details><summary>일곱 가지 고민별 선택률 · 첫 선택 {summary.choices}명</summary>
        <div className="compare-scroll" role="region" aria-label="첫 고민별 선택률" tabIndex={0}>
          <table><thead><tr><th>처음 고른 고민</th><th>선택 수</th><th>첫 방문 중</th><th>선택자 중</th></tr></thead>
            <tbody>{summary.concerns.map(c=><tr key={c.label}><th scope="row">{c.label}</th>
              <td>{c.count}</td><td>{pct(c.count,summary.done)}</td><td>{pct(c.count,summary.choices)}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
      <details><summary>첫 방문과 이탈률 집계 기준</summary>
        <p>새 익명 브라우저 키가 생긴 첫 방문 중 30분이 지난 방문으로 계산합니다. 키는 30일 뒤 만료됩니다. 홈에서 처음 본 대표 풀이와 같은 방문·풀이로 연결된 주문만 셉니다. 반복 동작은 한 번만 셉니다.</p>
        <p>이탈률은 각 기준에 도달했지만 해당 단계를 관측하지 못한 비율입니다. 저장한 생일 선택도 입력 시작에 포함합니다. 카드창 호출은 PC 결제 모듈 실행 또는 모바일 이동 요청까지이며 외부 화면의 실제 표시는 확인할 수 없습니다.</p>
        <p>첫 방문 기간 전체에서 점검 {steps.excluded}건과 화면 버전 혼재 {steps.mixed}건을 제외했습니다. 집계 대상이 없으면 —로 표시합니다.</p>
      </details>
    </>:<p role="alert">첫 방문이나 주문 원장을 읽지 못해 전환율 계산을 보류했습니다.</p>}
    <h3>대표 사주 구매 후 1인 세트 이동과 추가 결제</h3>
    {!repeat?<p role="alert">원장과 방문을 대조할 수 없어 추가 구매 집계를 보류했습니다.</p>:
      group?<Repeat row={group}/>:<p>선택한 조건에서 확인된 고객 결제가 없습니다.</p>}
    <details><summary>추가 구매 집계 기준</summary>
      <p>고객 승인은 같은 기간에 원장에서 확인한 유상 결제 건수입니다. 점검·취소·실패·환불·0원은 제외합니다. 경로와 기기는 구매를 시작한 방문 기준이며, 연결이 없으면 미확인으로 둡니다.</p>
      <p>세트 이동률은 이동 기록 기능이 있는 화면에서 4,900원을 결제한 고객 중 이후 1인 세트 입력 화면에 도착한 비율입니다. 차액 주문은 이동 후 5,000원 주문을 만든 고객 수입니다. 재시도와 중복 승인은 한 고객으로 셉니다.</p>
      <p>재구매율은 기간 내 각 상품을 구매한 고객 중 그 뒤 같은 기간에 재결제한 고객의 비율입니다. 모든 상품은 같은 상품과 다른 상품을 포함하고, 복채는 제외합니다. {repeat && <>전체 조건에서 구매 고객을 구분할 수 없는 {repeat.unidentified}건은 재구매율에서 제외했습니다.</>}</p>
    </details>
    {repeat && 'insights' in repeat && <Insights stats={repeat}/>}
  </section>;
}
