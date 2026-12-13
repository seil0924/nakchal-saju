import type { TyPick } from './tycoon';

// 동일한 삼주 기준의 주요 십성을 사업에서 맡는 역할로 풀어 본다.
// 동률을 임의로 한 유형에 몰지 않으며 실제 인물의 성격이나 투자 습관을 추정하지 않는다.
const roles = {
  비겁: ['창업가형','직접 결정할 일','처음 고객을 만나는 자리에서 가격과 범위를 바로 정하고 싶을 수 있어요.','한 명이 자리를 비워도 결정할 수 있는 금액은 얼마인가요?'],
  식상: ['개발자형','직접 보여 줄 것','말로 설득하는 동안 차라리 작은 시제품 하나를 보여주고 싶을 수 있어요.','무료 샘플은 어디까지이고 두 번째 수정부터 얼마를 받을까요?'],
  재성: ['투자자형','회수할 돈','새 주문을 볼 때 얼마를 먼저 넣고 언제 돌려받는지부터 그릴 수 있어요.','첫 입금이 한 달 늦어지면 얼마가 더 필요할까요?'],
  관성: ['운영자형','지킬 약속','급한 주문일수록 결재권자와 납품 기준부터 확정하고 싶을 수 있어요.','고객이 검수 기준을 바꾸면 납기와 비용을 누가 다시 정할까요?'],
  인성: ['전략가형','확인할 근거','다른 고객의 사례와 비슷한 계약을 읽어 봐야 확신이 생길 수 있어요.','어떤 자료를 받으면 조사를 멈추고 첫 제안을 보낼까요?'],
} as const;
function decode(value:string) {
  return value.split('·').flatMap(k=>Object.prototype.hasOwnProperty.call(roles,k)?[roles[k as keyof typeof roles]]:[]);
}
export function founderLens(pick:TyPick) {
  const main=pick.rows.find(r=>r.key==='sip')!;
  const mine=decode(main.me), theirs=decode(main.them);
  const role=mine.map(r=>r[0]).join(' · ');
  const peer=theirs.map(r=>r[0]).join(' · ');
  const shared=mine.filter(r=>theirs.includes(r));
  const solo=mine.find(r=>!shared.includes(r)), other=theirs.find(r=>!shared.includes(r));
  const anchor=shared[0] ?? solo ?? mine[0];
  const alternate=other ?? solo ?? mine[1];
  const distance=pick.rows.find(r=>!r.same && r.me!==r.them && r.key!=='sinsal' && r.key!=='sip');
  const common=pick.rows.filter(r=>r.same).map(r=>r.label);
  const why=shared.length ? '두 명식 모두 ‘'+shared.map(r=>r[1]).join(' · ')+'’에 무게를 둬요.' :
    '내 쪽은 ‘'+mine.map(r=>r[1]).join(' · ')+'’, 상대 명식은 ‘'+theirs.map(r=>r[1]).join(' · ')+'’이 먼저 보여요.';
  const contrast=distance ? distance.label+' 비교 · 나 '+distance.me+' / 상대 '+distance.them : main.same ?
    '같은 유형이어도 자본과 거래처, 경력에 따라 선택은 달라져요.' : '주요 십성의 조합은 '+main.me+' / '+main.them+'로 갈려요.';
  return {role,peer,roleShort:mine.length===5?'다섯 역할 동률':role,peerShort:theirs.length===5?'다섯 역할 동률':peer,common,why,contrast,story:anchor[2],ask:anchor[3],second:alternate?.[3],basis:main.me,peerBasis:main.them};
}

// 같은 조건에 대한 두 가지 질문을 병렬로 보여 준다. 동률일 때는 각 역할을 모두 다룬다.
export const meetings = [
  {name:'견적', situation:'처음 만난 고객이 500만 원짜리 일을 400만 원에 해 달라고 해요.',
    prompts:['100만 원을 조정할 권한은 누구에게 있나요?', '어느 작업을 빼야 400만 원에 같은 품질을 낼 수 있나요?', '선금으로 외주비와 재료비를 모두 낼 수 있나요?', '검수 기준과 수정 횟수도 함께 바뀌나요?', '같은 예산으로 마친 지난 주문에는 몇 시간이 들었나요?'],
    proof:'금액을 낮춘 견적서와 함께 빠지는 항목을 표시한 작업 범위표를 건네세요.'},
  {name:'입금', situation:'납품은 끝났는데 거래처가 잔금 300만 원을 한 달 미뤄 달라고 해요.',
    prompts:['새 지급일을 확답할 수 있는 담당자는 누구인가요?', '다음 작업 중 어디까지 진행했고 어디서 멈출 수 있나요?', '잔금 없이 다음 급여일까지 얼마가 부족한가요?', '기존 계약서에 지연 시 정한 절차가 있나요?', '납품과 검수를 마쳤다는 기록이 어느 문서에 있나요?'],
    proof:'기존 지급일, 미수액, 상대가 제안한 날짜를 구분해 담당자와 서면으로 확인하세요.'},
  {name:'채용', situation:'세 달 연속 주문이 늘어 첫 직원을 뽑을지 고민 중이에요.',
    prompts:['새 직원이 혼자 결정해도 되는 일은 어디까지인가요?', '매주 반복되며 바로 넘길 수 있는 작업이 몇 시간인가요?', '가장 적게 입금된 달에도 인건비를 충당할 수 있나요?', '납품 전에 새 직원의 결과물은 누가 검수할까요?', '처음 온 사람이 혼자 따라 할 수 있는 작업 예시가 있나요?'],
    proof:'두 주 동안 대표가 직접 처리한 일과 다른 사람에게 넘길 수 있는 일을 시간 단위로 기록하세요.'},
] as const;

export function meetingPrompts(basis:string, scene:typeof meetings[number]) {
  return decode(basis).map(r=>({title:r[0],text:scene.prompts[Object.values(roles).indexOf(r)]}));
}
