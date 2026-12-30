import type {Path} from './admin-blog';
import type {Action} from './blog-events';
import {IDLE} from './visit';
import {ownerConcerns} from './owner-concern';

// 기간과 유입처 필터 안에서만 브라우저를 묶는다. 주문서의 개인정보는 사용하지 않는다.
export function ownerMetrics(paths:Path[],ready:boolean,now=Date.now()){
  const browsers=new Map<number,{first:number;visits:number;items:Set<string>}>();
  for(const p of paths){
    const seen=browsers.get(p.browser)??{first:p.s.start,visits:0,items:new Set<string>()};
    seen.first=Math.min(seen.first,p.s.start);
    seen.visits++;
    for(const sale of p.s.sales)if(sale.item!=='복채' && sale.item!=='유료 상품')seen.items.add(sale.item);
    browsers.set(p.browser,seen);
  }
  const visitors=[...browsers.values()];
  const buyers=visitors.filter(v=>v.items.size);
  const home=paths.flatMap(p=>{
    const screens=p.s.flow.flatMap(e=>'screen' in e?[e.screen]:[]);
    const landing=screens.filter(s=>s.kind==='home');
    if(!landing.length)return [];
    const actions=new Set(landing.map(s=>s.action).filter(Boolean));
    const bid=screens.some(s=>['balju','today','taekil'].includes(s.kind) ||
      (s.kind==='product' && ['sajeong','balju','calendar'].includes(s.slug??'')) ||
      ['product_balju','product_sajeong','go_balju','read_balju','read_calendar','read_sajeong','product_calendar','go_taekil','go_today'].includes(s.action));
    const status=p.status==='paid' && !p.s.sales.some(s=>s.item!=='복채')
      ? now-p.s.last>=IDLE?'exit':'recent' : p.status;
    return [{actions,bid,first:p.s.start===browsers.get(p.browser)!.first,status}];
  });
  type Visit=typeof home[number];
  const has=(action:Action)=>(v:Visit)=>v.actions.has(action);
  const selected=(v:Visit)=>ownerConcerns.some(c=>v.actions.has('concern_'+c.id as Action));
  const personal=home.filter(has('owner_v3'));
  const free=personal.filter(has('free_result')), buyer=personal.filter(has('buyer_start'));
  const ratio=(title:string,count:number|null,total:number)=>({title,count,total});
  function event(title:string,group:Visit[],action:Action){
    return ratio(title,group.filter(has(action)).length,group.length);
  }
  const exit=(title:string,group:Visit[],next:Action)=>{
    const ended=group.filter(v=>v.status!=='recent');
    return ratio(title,ready?ended.filter(v=>v.status==='exit'&&!has(next)(v)).length:null,ended.length);
  };
  const steps=[
    ratio('홈 방문',home.length,paths.length),
    ratio('홈 → 고민 선택',home.filter(selected).length,home.length),
    event('입력 화면 → 생년월일 입력·불러오기',personal.filter(has('input_view')),'birth_start'),
    event('입력 화면 → 무료 풀이 완료',personal.filter(has('input_view')),'free_result'),
    exit('무료 풀이 후 주문 전 이탈 추정',free,'checkout_open'),
    event('무료 풀이 → 기질 펼침',free,'trait_open'),
    event('무료 풀이 → 가격 안내 바로가기',free,'offer_jump'),
    event('무료 풀이 → 예시 노출',free,'sample_view'),
    event('무료 풀이 → 예시 펼침·PDF 열기',free,'sample_open'),
    event('무료 풀이 → 구매 버튼 클릭',free,'bridge_click'),
    event('무료 풀이 → 주문 확인',free,'checkout_open'),
    event('주문 확인 → 구매자 입력',personal.filter(has('checkout_open')),'buyer_start'),
    exit('구매자 입력 후 주문 제출 전 이탈 추정',buyer,'order_submit'),
    event('주문 확인 → 카드창 호출',personal.filter(has('checkout_open')),'card_window'),
    ratio('기간 내 재방문 브라우저',visitors.filter(v=>v.visits>1).length,visitors.length),
    ratio('기간 내 다른 상품도 구매한 브라우저',ready?buyers.filter(v=>v.items.size>1).length:null,buyers.length),
  ];
  function cohort(label:string,match:(v:Visit)=>boolean){
    const entries=home.filter(match);
    return {label,visits:entries.length,free:entries.filter(has('free_result')).length,
      checkout:entries.filter(has('checkout_open')).length,paid:ready?entries.filter(v=>v.status==='paid').length:null};
  }
  const groups=[
    cohort('기간 내 첫 방문',v=>v.first),cohort('재방문',v=>!v.first),cohort('입찰·계약 도구',v=>v.bid),
    cohort('현직 대표',has('stage_running')),cohort('예비창업자',has('stage_starting')),
    ...ownerConcerns.map(c=>cohort(c.brief,has(`concern_${c.id}`))),
  ];
  return {home:home.length,steps,groups};
}
