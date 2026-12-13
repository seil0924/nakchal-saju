// 각 기간에 발생한 입금이 30일씩 늦어지는 상황을 비교한다.
// 첫 기간 이전의 미수금은 없고, 지급은 계획대로 나간다는 가정이다.
export function cashRunway(values:string[]) {
  if(values.length!==7||values.some(v=>!/^\d{1,11}$/.test(v)))return null;
  const [balance,...flows]=values.map(Number);
  let planned=balance,late=balance;
  const rows=[0,1,2].map(i=>{
    const deposit=flows[i*2],out=flows[i*2+1];
    planned+=deposit-out;
    late+=(i===0?0:flows[(i-1)*2])-out;
    return {day:30*(i+1),planned,late};
  });
  const shortage=Math.max(0,...rows.map(r=>-r.late));
  return {rows,shortage,first:rows.find(r=>r.late<0)?.day};
}
