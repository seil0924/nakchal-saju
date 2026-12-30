import React from 'react';
import {kstStamp} from '@/lib/admin-format';
import type {getRepeatMetrics} from '@/lib/admin-repeat-metrics';

type Stats=NonNullable<Awaited<ReturnType<typeof getRepeatMetrics>>>;
const rate=(n:number,d:number)=>d?n+' / '+d+' · '+(100*n/d).toFixed(1)+'%':'—';
const average=(n:number,d:number)=>d?Math.round(n/d).toLocaleString('ko-KR')+'원':'—';
const stamp=(ms:number)=>kstStamp(new Date(ms).toISOString());

export default function Insights({stats}:{stats:Stats}){
  const {actions:a,summary:b,visits:v,ledger:l,comparison:c}=stats.insights;
  const {reviews}=stats;
  return <>
    <h3>홈 무료 결과에서 대표 세트로</h3>
    <p>안내 노출 <b>{a.views}회</b> · 상세보기 클릭 {rate(a.clicks,a.views)} · 구매 고객당 평균 결제액 {average(b.revenue,b.buyers)}</p>
    <div className="compare-scroll" role="region" aria-label="대표 세트 유상 승인" tabIndex={0}>
      <table><thead><tr><th>구매 순서</th><th>승인 고객 / 대상 · 비율</th></tr></thead><tbody>
        <tr><th scope="row">대표 사주 4,900원 → 5,000원 추가</th><td>{rate(b.plus5,b.owners)}</td></tr>
        <tr><th scope="row">한 해 사업운 6,900원 → 3,000원 추가</th><td>{rate(b.plus3,b.annual)}</td></tr>
        <tr><th scope="row">첫 구매로 1인 세트 9,900원</th><td>{rate(b.direct,b.initial)}</td></tr>
      </tbody></table>
    </div>
    <p>홈에서 실제로 안내가 보인 풀이마다 한 번만 셉니다. 차액은 기간 내 해당 단품 고객이 이후 같은 기간에 결제한 금액으로 확인합니다. 첫 구매는 원장에 이전 유상 상품 승인이 없는 고객 기준입니다.</p>
    <h3>세트 안내 전후 · 첫 방문 후 30분</h3>
    <div className="compare-scroll" role="region" aria-label="세트 안내 전후 비교" tabIndex={0}>
      <table><thead><tr><th>화면</th><th>첫 방문</th><th>전체 첫 구매율</th><th>1인 세트 구매율</th><th>방문자당 매출</th></tr></thead>
        <tbody>{[c.before,c.after].map((r,i)=><tr key={i}><th scope="row">{i?'추가 후':'추가 전'}</th>
          <td>{c.duration?r.visitors+'명':'—'}</td><td>{rate(r.first,r.visitors)}</td><td>{rate(r.sets,r.visitors)}</td><td>{average(r.revenue,r.visitors)}</td></tr>)}</tbody>
      </table>
    </div>
    <p>{c.split && c.duration>0?<>각 {Math.floor(c.duration/60000)}분 · {stamp(c.split-c.duration)} ~ {stamp(c.split)} ~ {stamp(c.split+c.duration)}</>:
      '같은 길이로 비교할 새 화면의 첫 방문 관찰이 아직 부족합니다.'} 두 구간의 첫 방문이 모두 있어야 변화를 비교할 수 있습니다.</p>
    <details><summary>화면 전후와 매출 집계 기준</summary>
      <p>새 화면의 첫 관측 시점을 기준으로 앞뒤 같은 길이의 기간을 봅니다. 화면이 섞인 방문은 제외하고, 안내를 보지 않은 첫 방문도 포함합니다. 첫 구매와 세트 구매는 각각 첫 방문 중 해당 승인까지 도달한 비율입니다.</p>
      <p>원장과 연결된 첫 방문의 30분 내 실제 상품 결제액을 첫 방문자 수로 나눕니다. 구매 고객당 평균은 선택한 기간의 고객을 구분할 수 있는 유료 상품 결제액 기준입니다. 복채와 경로 미연결 매출을 첫 방문에 배분하지 않습니다.</p>
    </details>
    <h3>구매 후기 작성</h3>
    <p>유료 상품 구매 고객 <b>{b.buyers}명</b> · 익명 풀이와 연결된 구매 고객 {a.eligible}명</p>
    <p>작성 화면 진입률 {rate(a.opens,a.eligible)} · 진입 후 작성 완료율 {rate(a.done,a.opens)} · 연결된 구매 고객 중 작성률 {rate(a.done,a.eligible)}</p>
    <p>{reviews?<>전체 경로 · 기간 내 구매 확인 후기 {reviews.verified}건 · 이 중 상품 소개 공개 동의 및 게시 승인 {reviews.publicCases}건</>:'후기 승인 이력을 읽을 수 없어 공개 건수 집계를 보류했습니다.'}</p>
    <p>같은 기간에 결제한 책의 작성창을 열고 접수가 끝난 경우를 고객별로 한 번만 셉니다. 진입과 완료는 새 기록이 있는 범위에서만 알 수 있습니다. 공개 동의는 후기 기록으로 별도 확인합니다.</p>
    <details><summary>운영 방문과 무료 풀이 대조 · 전체 경로와 기기</summary>
      {v?<><p>{stamp(v.start)}부터 익명 브라우저 {v.visitors}개 · 방문 {v.sessions}회 · 첫 방문 {v.first}명{v.firstAt?' (최초 '+stamp(v.firstAt)+')':''} · 재방문·이전부터 이어진 방문 {v.returning}회 · 첫 화면 누락 {v.missing}회 · 버전 미확인 {v.unmarked}회</p>
        <p>무료 결과를 연 방문 {v.freeSessions}회 · 대표 카드 무료 풀이 {v.free}건 중 방문과 연결 {v.matched}건 (브라우저 {v.matchedVisitors}개 · 첫 방문 중 {v.onFirst}건) · 연결되지 않은 풀이 {v.free-v.matched}건 · 방문에만 기록된 풀이 {v.visitOnly}건 · 다른 경로의 대표 풀이 {v.other}건</p>
        {v.firstAt && <p>조회 기간 내 첫 신규 방문 전 기록 · 방문 {v.priorSessions}회 · 대표 카드 무료 풀이 {v.priorFree}건</p>}
        <p>대표 카드는 홈과 같은 카드를 사용하는 안내 페이지를 포함합니다. 한 방문에서 여러 풀이를 볼 수 있습니다. 연결되지 않은 풀이와 첫 화면 기록이 없는 방문은 첫 방문으로 추정하지 않습니다.</p></>:<p>무료 풀이 기록을 읽을 수 없어 대조를 보류했습니다.</p>}
      <p>선택 기간 원장 · 고객 승인 {l.approved}건 · 점검 주문 {l.test}건 · 0원 {l.zero}건 · 실패 {l.failed}건 · 취소 {l.cancelled}건 · 환불 {l.refunded}건 · 대기·미확인 {l.pending}건 · 중복 {l.duplicates}건 · 고객 상품 승인 중 경로 미연결 {l.unlinked}건</p>
    </details>
  </>;
}
