import 'server-only';
import type {Chart} from './engine';
import type {DecisionMonths} from './decision-months';
import type {OwnerCycle} from './owner-cycle';
import {family} from './concern-years';
import {GAN,SIP,ZHI} from './manse-core';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {HIDDEN_STEMS} from './saju-interpretation';
import {completedTrios} from './newyear-trios';
import {storyBlock as block} from './owner-story';
import {bond,interests,join,main,name,object,root,subject,topic,touch} from './business-contacts';

type Month=DecisionMonths[number];
type Cycle=NonNullable<OwnerCycle['cycle']>['blocks'][number];
type Group=(typeof family)[Star];
type Place='연'|'월'|'일'|'시';
type Column={place:Place;g:number;z:number};
const fromMonth=(b:Cycle)=>b.from.y*12+b.from.m;
const ym=(iso:string)=>Number(iso.slice(0,4))*12+Number(iso.slice(5,7));
const monthZ=(m:Month)=>ZHI.findIndex(z=>z===m.hanja[1]);
function pillars(c:Chart):Column[]{
 const known:Column[]=[{place:'월',g:c.mGan,z:c.mZhi},{place:'일',g:c.dGan,z:c.dZhi},{place:'연',g:c.yGan,z:c.yZhi}];
 if(c.hGan!==null&&c.hZhi!==null)known.unshift({place:'시',g:c.hGan,z:c.hZhi});
 return known;
}
// 대운의 시작은 양력 월까지만 나온다. 해당 절기월의 시작 달에 유효한 블록으로
// 읽되 교운이 구간 안에 있으면 별도로 표시한다. 첫 대운 전과 마지막 이후는 비운다.
export function activeCycle(r:OwnerCycle,iso:string){
 const blocks=r.cycle?.blocks;
 if(!blocks)return;
 const t=ym(iso);
 const next=blocks.findIndex(b=>fromMonth(b)>t);
 const index=(next<0?blocks.length:next)-1;
 if(index<0)return;
 const found=blocks[index];
 if(t<fromMonth(found)+120)return found;
}
const cash:Record<Group,string>={
 비겁:'둘 중 한 사람만 한 달을 쉬면 누가 얼마를 가져가는지부터 다시 써 보세요. 일한 값과 공동으로 쓰는 돈이 구분돼야 합니다.',
 식상:'작업을 한 번 되풀이하는 데 든 시간과 재료를 따로 떼어 보세요. 새 주문 한 건이 밀려도 감당할 수 있는 수정 횟수가 보입니다.',
 재성:'견적을 보낸 날부터 통장에 찍힌 날까지 직접 낸 돈을 더하세요. 미리 내는 돈이 가장 컸던 날의 잔액을 기준으로 다음 물량을 보세요.',
 관성:'완료일을 지켰는데도 입금이 늦었던 건에서 마지막 도장을 찍은 날을 찾아보세요. 검수 대기도 돈을 먼저 써야 하는 기간에 들어갑니다.',
 인성:'설명할 때 쓴 자료를 그대로 보내고 질문만 받은 날을 골라 보세요. 한 건에 아낀 시간을 계산해야 교육을 한 번 더 할 여력이 보입니다.',
};
const checks:Record<Group,[string,string,string,string]>={
 비겁:['친한 분이 “내가 한 번 사 줄게”라고 한 주문을 빼도 남는 첫 손님은 몇 분인가요?',
  '일당을 안 받는 가족이 하루 쉬면 누구를 얼마에 부르실 건가요?',
  '둘 중 한 명이 자리를 비워도 결정할 수 있는 금액을 같은 숫자로 적으셨나요?',
  '계약을 따온 사람이 달라져도 매달 같은 소개료를 남겨 두실 건가요?'],
 식상:['손님이 먼저 고른 기능만 남겨 보세요. 만드는 시간이 얼마나 줄었나요?',
  '어제보다 더 잘해 주고 싶어 한 시간을 더 썼다면 다음 주문도 그 값을 받을 수 있을까요?',
  '처음 맡은 분이 만든 것과 내 것을 섞어 놓으면 고객은 어디서 차이를 느낄까요?',
  '다음에도 똑같이 달라고 한 것이 완성품일까요, 중간에 고쳐 드린 방식일까요?'],
 재성:['문의가 많았던 날과 처음 돈을 받은 날 사이에는 어떤 답이 있었나요?',
  '마진이 같아도 한 곳은 바로 입금하고 한 곳은 다음 달 말에 준다면 어느 주문을 더 받을 수 있나요?',
  '직원이 발주한 날과 결제한 날 사이에 자금이 모자랐던 적은 없었나요?',
  '단가를 그대로 둘 때 입금일을 얼마나 앞당겨야 다음 매입에 무리가 없을까요?'],
 관성:['누구의 확인을 받아야 첫 주문으로 인정할지 처음부터 서로 알고 있었나요?',
  '납기 하루를 지키려고 더 쓴 비용까지 빼면 그날 거래 하나에서 얼마나 남았나요?',
  '담당자가 혼자 거절해도 좋다고 정해 둔 요청이 하나라도 있나요?',
  '기존 계약이 끝나도 다음 계약 첫 달에 무상으로 가 줘야 할 날이 며칠인가요?'],
 인성:['첫 상담이 끝났을 때, 손님이 답을 더 듣고 싶은 문제를 직접 말한 적이 있나요?',
  '계약이 무산된 건에 들인 준비 시간까지 나눠 넣으면 유료 상담 한 번의 값은 어떻게 달라지나요?',
  '가르친 뒤에도 같은 전화가 왔다면 누구든 보고 판단할 예외 한 가지를 남겨 둘까요?',
  '지난 계약의 자료를 새 담당자에게 다시 설명할 시간도 갱신 금액에 잡으셨나요?'],
};
const places:Record<Place,[string,string,string,string]>={
 연:['처음 소개받은 손님과 직접 찾아온 손님을 나누어 첫 답을 확인해 보세요.',
    '예전부터 아는 분이라 예외로 해 드린 일에 원래 가격을 붙여 보세요.',
    '한 분의 소개로 이어 온 관계라면 새 담당자도 함께 인사할 자리를 잡아 보세요.',
    '첫 거래 때 서로 이해한 조건이 지금 계약서에도 남아 있는지 확인해 보세요.'],
 월:['평소 소화할 수 있는 물량 안에서 시험한 주문만 다시 세어 보세요.',
    '일터에서 가장 바쁜 시간에 새 주문 한 건을 더 넣으면 밀릴 작업부터 적어 보세요.',
    '직원이 결정을 기다리는 동안 멈췄던 작업 한 건을 떠올려 보세요.',
    '계약 기간을 늘리기 전에 가장 바빴던 주의 근무표를 다시 펼쳐 보세요.'],
 일:['대표님이 직접 가야 팔렸던 첫 주문에 표시해 보세요.',
    '견적을 낸 뒤 대표님이 따로 해결한 일에 하루 품삯을 붙여 보세요.',
    '한나절 전화를 받지 않아도 되는 날을 실제로 만들어 보세요.',
    '다음 계약에서도 대표님이 꼭 직접 하기로 한 약속을 한 줄로 남겨 보세요.'],
 시:['한 번 팔고 난 뒤에야 시작되는 일을 떠올려 보세요. 설명 전화도 첫 주문에 든 시간입니다.',
    '인계하고 나서 다시 불려간 횟수가 많은 일부터 비용을 맞춰 보세요.',
    '마지막까지 따라가지 않아도 다른 사람이 마칠 수 있었던 일을 먼저 세어 보세요.',
    '새 약속에 서명하기 전에 지난 주문에서 끝까지 남은 부탁을 누구에게 넘길지 정하세요.'],
};
const trios:Record<Group,string>={
 비겁:'기여한 사람이 늘면 몫도 달라집니다. 직접 끝낸 일과 연결만 해 준 일을 갈라 보세요.',
 식상:'시범으로 더 해 준 것 중 다음에도 기꺼이 살 만한 부분을 고객에게 직접 물어볼 만합니다.',
 재성:'주문서 금액과 내 통장 잔액이 다르게 움직이는 때를 보세요. 첫 입금 전까지 대신 낸 돈은 얼마인가요?',
 관성:'여러 사람의 부탁이 한꺼번에 모일 때 누구의 승인으로 마칠 수 있을지 정해 보세요.',
 인성:'같은 설명을 두 곳에서 기다린다면 한 자리에서 함께 가르쳐도 되는지 물어보세요.',
};

function anchor(c:Chart,month:Month){
 const g=GAN.findIndex(g=>g===month.hanja[0]),z=monthZ(month);
 const cols=pillars(c);
 const relation=completedTrios(c,z)[0];
 if(relation){
  const group=SIP[(relation.el-c.dayMasterEl+5)%5];
  const refs=relation.branches.filter(b=>b!==z).map(b=>{
   const p=cols.find(col=>col.z===b)!;
   return p.place+'지 '+ZHI_KO[b];
  });
  return {line:join(refs[0])+' '+refs[1]+'에 이달의 '+subject(ZHI_KO[z])+' 더해져 '+relation.name+' '+relation.kind+'의 세 글자가 모입니다. 여기서 짚을 대목은 '+group+'입니다.',group,extra:trios[group]};
 }
 // 일지는 기존 월별 본문에서 읽는다. 이곳에서는 시지, 월지, 연지에 새로 생기는 접점을 먼저 찾는다.
 for(const p of cols){
  if(p.place==='일')continue;
  const match=touch(p.z,z);
  if(!match)continue;
  const star=root(c,p.z);
  const why=match.type==='같음'?p.place+'지의 '+subject(ZHI_KO[z])+' 이달에 돌아옵니다.':
   p.place+'지 '+join(ZHI_KO[p.z])+' 이달의 '+subject(ZHI_KO[z])+' '+object(match.label)+' 이룹니다.';
  return {line:why+' 그 자리의 본기 '+GAN_KO[main(p.z)]+'에서 '+object(star)+' 읽어 ‘'+interests[star]+'’에 주목합니다.',group:family[star],place:p.place};
 }
 const same=cols.find(p=>p.g===g && p.place!=='일');
 const pair=cols.find(p=>bond(p.g,g));
 const hidden=cols.find(p=>HIDDEN_STEMS[p.z].includes(g));
 if(same||pair||hidden){
  const p=(same??pair??hidden)!;
  const why=same?'이달의 '+subject(GAN_KO[g])+' 원국의 '+p.place+'간과 같습니다.':
   pair?'이달의 '+join(GAN_KO[g])+' '+p.place+'간 '+subject(GAN_KO[p.g])+' '+object(bond(p.g,g))+' 이룹니다.':
   '이달의 '+subject(GAN_KO[g])+' 원국의 '+p.place+'지 '+ZHI_KO[p.z]+' 속 지장간에도 있습니다.';
  return {line:why+' '+month.star+'에서 살피는 일은 ‘'+interests[month.star]+'’입니다.',group:family[month.star],place:p.place};
 }
 const p=cols[0];
 const star=root(c,p.z);
 const pivot=p.place+'주 '+name(p.g,p.z)+'의 지지 속 본기 '+GAN_KO[main(p.z)];
 const line=month.branch===star?'월지의 중심도 원국의 '+pivot+'도 '+star+'입니다. 두 곳 모두 ‘'+interests[star]+'’에 주목합니다.':
   '이달의 '+month.branch+'에서 ‘'+interests[month.branch]+'’에 마음이 갈 때, 원국의 '+topic(pivot)+' '+star+'입니다. ‘'+interests[star]+'’도 함께 돌아보세요.';
 return {line,group:family[star],place:p.place};
}

export function annualDepth(c:Chart,r:OwnerCycle,months:DecisionMonths,today:string){
 const used=new Set<string>();
 // 한 보고서 안에서 같은 질문이 반복되면 다른 근거에 해당하는 대목을 찾는다.
 function take(...lines:(string|undefined)[]){
  const result=lines.find(l=>l&&!used.has(l));
  if(!result)return '';
  used.add(result);return result;
 }
 const activeMonth=(m:Month)=>activeCycle(r,m.from<today?today:m.from);
 function month(m:Month,q:number){
  const a=anchor(c,m);
  const cycle=activeMonth(m);
  const z=monthZ(m);
  let cycleLine='';
  if(cycle){
   const key=ZHI.findIndex(z=>z===cycle.ganji[1]);
   const match=touch(key,z);
   if(match)cycleLine=(match.type==='같음'?cycle.ganjiKo+' 대운의 '+subject(ZHI_KO[key])+' 월지에 다시 옵니다.':
     cycle.ganjiKo+' 대운의 '+join(ZHI_KO[key])+' 월지 '+subject(ZHI_KO[z])+' '+object(match.label)+' 이룹니다.')+
    (match.type==='충'?' 평소에 지키던 조건과 이번 요구가 부딪히는지 보세요.':match.type==='합'?' 이번에 합의한 조건을 다음 거래에도 적용할지 물어보세요.':' 처음 기준을 세웠던 이유가 지금도 같은지 확인하세요.');
  }
  return [a.line+' '+take(a.extra,a.place&&places[a.place][q],checks[a.group][q],checks[family[m.branch]][q]),cycleLine];
 }
 function trial(group:Month[],q:number){
  const first=group[0],end=group.at(-1)!;
  const life=activeMonth(first);
  let message='';
  if(life){
   const matching=group.find(m=>family[m.star]===family[life.star] && activeMonth(m)===life);
   const starts=['첫 손님을 찾을 때','남은 돈을 확인할 때','다른 사람에게 맡겨 볼 때','다음 계약을 협의할 때'];
   message=matching?(matching.star===life.star?matching.term+'에는 '+life.ganjiKo+' 대운의 '+subject(life.star)+' 월간에도 옵니다.':
    matching.term+'에는 '+life.ganjiKo+' 대운의 '+join(life.star)+' 월간의 '+subject(matching.star)+' 모두 '+family[life.star]+'에 듭니다.'):
    starts[q]+'는 '+life.ganjiKo+' 대운의 '+object(life.star)+' ‘'+interests[life.star]+'’에 비춰 보세요.';
   message+=' '+take(checks[family[life.star]][q]);
  }
  const start=ym(first.from<today?today:first.from);
  const finish=ym(end.to);
  const change=r.cycle?.blocks.find(b=>fromMonth(b)>start&&fromMonth(b)<=finish);
  if(change){
   message+=(message?' ':'')+change.from.y+'년 '+change.from.m+'월 무렵부터 '+change.ganjiKo+' 대운의 '+object(change.star)+' 살핍니다. '+change.tip;
  }
  return message;
 }
 function close(){
  const place=c.hZhi===null?'월지':'시지',v=c.hZhi??c.mZhi;
  const first=months.find(m=>monthZ(m)===v)!;
  const opposite=months.find(m=>Math.abs(monthZ(m)-v)===6)!;
  const star=root(c,v);
  const subjectLine=place==='월지'?'일터에서 자주 마주하는 비용은 월지로 짚었습니다.':'손을 떠난 뒤에 남는 비용은 시지로 짚었습니다.';
  const [a,b]=first.from<opposite.from?[first,opposite]:[opposite,first];
  const show=(m:Month)=>m.from.slice(0,4)+'년 '+Number(m.from.slice(5,7))+'월 '+Number(m.from.slice(8))+'일 '+m.term;
  return block('반년 간격으로 장부 두 번 펼치기',
   subjectLine+' '+place+' '+ZHI_KO[v]+'의 본기 '+topic(GAN_KO[main(v)])+' '+star+'입니다. '+cash[family[star]],
   show(a)+'부터는 ‘'+a.title+'’, '+show(b)+'부터는 ‘'+b.title+'’에 들어간 비용을 나란히 적으세요. '+first.term+'에는 '+place+' '+subject(ZHI_KO[v])+' 돌아오고 '+opposite.term+'에는 '+touch(v,monthZ(opposite))!.label+'입니다.',
   '두 기간의 입금액이 같아도 손에 남은 금액은 다를 수 있습니다. 그 차이 중 계약 조건을 바꿔 줄일 수 있는 돈이 다음 협상의 출발점입니다.');
 }
 return {month,trial,close};
}
