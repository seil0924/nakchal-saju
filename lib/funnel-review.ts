import type { aggregateFunnel } from './funnel';

type Rows = ReturnType<typeof aggregateFunnel>;
const tips: Record<string, [string,string]> = {
  entry_result:['첫 결과 → 이어 보기','결과에 표시한 다음 질문이 방금 본 내용과 연결되는지 살펴보세요.'],
  bridge_click:['이어 보기 → 정보 확인','누른 링크가 맞는 상품으로 이어지는지, 생일을 다시 묻고 있지 않은지 확인하세요.'],
  input_view:['정보 확인 → 무료 결과','필수 항목 오류와 생일 입력 후 결과가 뜨기까지 걸리는 시간을 확인하세요.'],
  free_result:['무료 결과 → 유료 안내','무료 본문에서 상세 예시까지의 거리와 바로가기 문구를 확인하세요.'],
  preview_view:['유료 안내 → 구매 확인','예시로 본 내용과 구매 후 추가되는 내용의 차이, 금액 표시를 확인하세요.'],
  checkout_open:['구매 확인 → 결제 시도','구매자 정보가 왜 필요한지, 입력 오류를 어디서 바로잡을 수 있는지 확인하세요.'],
  payment_start:['결제 시도 → 결제 완료','결제 취소·오류와 승인 확인 중인 주문부터 분리해 보세요.'],
  paid:['결제 완료 → 유료 풀이 열림','결제 후 복귀와 보관함에서 리포트가 열리는지 확인하세요.'],
};

export function reviewFunnel(rows:Rows, cat:string, paidReady:boolean) {
  const selected=rows.filter(row=>row.cat===cat);
  const signals=selected.flatMap(row=>row.transitions.flatMap(t=>{
    if(!t.missing || (!paidReady && (t.from==='paid'||t.to==='paid'))) return [];
    const [name,tip]=tips[t.from];
    return [{...t, name,tip,source:row.source}];
  })).sort((a,b)=>b.missing-a.missing || b.total-a.total);
  // 같은 여정에서 두 단계가 모두 관측된 수만 더한다. 중간 단계가 없다고 임의로 채우지 않는다.
  return {
    free:selected.reduce((n,r)=>n+r.freeToPaid.total,0),
    checkout:selected.reduce((n,r)=>n+r.freeToCheckout.advanced,0),
    paid:paidReady ? selected.reduce((n,r)=>n+r.freeToPaid.advanced,0) : null,
    signals:signals.slice(0,3),
  };
}
