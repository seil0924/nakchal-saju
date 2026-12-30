import React from 'react';
import type {Path} from '@/lib/admin-blog';
import {ownerMetrics} from '@/lib/owner-metrics';

function percent(n:number|null,total:number){
  if(n===null||!total)return '—';
  return Number((100*n/total).toFixed(1))+'%';
}
export default function OwnerInsights({paths,ready}:{paths:Path[];ready:boolean}){
  const {home,steps,groups}=ownerMetrics(paths,ready);
  return <section className="acard vr-wide">
    <div className="h"><h2>홈에서 무료 풀이와 주문까지</h2><a href="/admin/funnel">개편 전후 결제 원장 비교 →</a></div>
    <div className="vr-scroll"><table>
      <thead><tr><th>단계</th><th>관측</th><th>대상</th><th>비율</th></tr></thead>
      <tbody>{steps.map(({title,count,total})=><tr key={title}>
        <td>{title}</td><td data-label="관측">{count??'—'}</td><td data-label="대상">{total}</td><td data-label="비율">{percent(count,total)}</td>
      </tr>)}</tbody>
    </table></div>
    <p className="vr-note">같은 방문의 각 동작은 한 번만 셉니다. 이탈은 최근 30분 활동이 있는 미결제 방문을 제외한 뒤 다음 단계와 결제가 모두 없는 경우입니다. 카드창 호출은 결제사에 화면 열기를 요청한 시점입니다. 입력 화면부터 카드창 호출까지는 개편된 대표 풀이를 시작한 홈 방문만 집계합니다.</p>
    <p className="vr-note">재방문과 추가 구매는 선택한 기간·유입처의 전체 브라우저와 결제 브라우저 기준입니다. 서로 다른 유상 상품명을 두 개 이상 구매하면 추가 구매로 셉니다.</p>
    <div className="vr-scroll"><table>
      <thead><tr>{['홈 방문 유형','방문','홈 중 비율','무료 완료','주문 확인','같은 방문 결제','방문 → 결제'].map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{groups.map(g=><tr key={g.label}><td>{g.label}</td><td data-label="방문">{g.visits}</td>
        <td data-label="홈 중 비율">{percent(g.visits,home)}</td><td data-label="무료 완료">{g.free}</td><td data-label="주문 확인">{g.checkout}</td>
        <td data-label="같은 방문 결제">{g.paid??'—'}</td><td data-label="방문 → 결제">{percent(g.paid,g.visits)}</td>
      </tr>)}</tbody>
    </table></div>
    <p className="vr-note">홈에서 여러 고민이나 사업 상황을 선택한 방문은 각 행에 포함됩니다. 입찰·계약 도구는 홈을 방문하고 관련 화면을 보거나 바로가기를 누른 방문입니다. 같은 방문의 결제는 복채를 제외한 다른 상품도 포함합니다. 대표 사주만의 결제율은 상품별 전환에서 확인하세요.</p>
  </section>;
}
