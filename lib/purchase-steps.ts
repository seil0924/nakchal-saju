import type {OwnerPath} from './owner-comparison';
import {ownerConcerns} from './owner-concern';
import {IDLE} from './visit';

type Match=(p:OwnerPath)=>boolean;
const paid:Match=p=>p.approved||p.directApproval;
const order:Match=p=>p.checkout||p.directCheckout;

// 같은 첫 방문에서 첫 대표 풀이만 집계한다. 30분이 지나지 않은 방문은 이탈률 분모에서도 뺀다.
export function firstSteps(paths:OwnerPath[],now:number) {
  const settled=paths.filter(p=>p.at+IDLE<=now);
  const count=(test:Match)=>settled.filter(test).length;
  const step=(label:string,from:string,base:Match,next:Match,optional=false)=>({
    label,from,base:count(base),advanced:count(p=>base(p)&&next(p)),optional
  });
  const overall:Match=()=>true;
  const free:Match=p=>p.free;
  const choices=count(p=>!!p.concern);
  return {
    first:paths.length, done:settled.length, pending:paths.length-settled.length,
    choices,paid:count(paid),direct:count(p=>p.directCheckout&&!p.checkout),
    concerns:ownerConcerns.map(c=>({label:c.label,count:count(p=>p.concern===c.id)})),
    rows:[
      step('고민 선택','첫 방문',overall,p=>!!p.concern),
      step('생년월일 입력 시작','첫 방문',overall,p=>!!p.started),
      step('생년월일 확인 완료','입력 시작¹',p=>p.milestones===2&&!!p.started,p=>!!p.completed),
      step('무료 풀이 완료','입력 완료¹',p=>p.milestones===2&&!!p.completed,free),
      step('무료 풀이 완료','첫 방문',overall,free),
      step('유료 예시 열람','무료 풀이',free,p=>p.preview,true),
      step('구매 버튼 클릭','무료 풀이',free,p=>!!p.clicked),
      step('주문창 진입','구매 버튼 클릭',p=>!!p.clicked,order),
      step('결제 버튼 클릭','주문창',order,p=>!!p.submitted),
      step('카드 결제창 호출','결제 버튼 클릭',p=>!!p.submitted,p=>!!p.card),
      step('결제 승인','카드 결제창 호출',p=>!!p.card,paid),
      step('결제 승인','주문창',order,paid),
      step('결제 승인','첫 방문',overall,paid),
    ]
  };
}
