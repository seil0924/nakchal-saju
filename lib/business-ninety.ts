import 'server-only';
import {chartFromBirth,type Chart} from './engine';
import {cashRunway} from './cash-runway';
import {family} from './concern-years';
import {decisionMonths} from './decision-months';
import {stemStar} from './ilgan';
import {GAN,ZHI} from './manse-core';
import type {OwnerCycle} from './owner-cycle';
import {storyBlock as block} from './owner-story';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {activeCycle} from './business-annual-depth';
import {interests,join,name,object,root,subject,topic,touch} from './business-contacts';

type Group=(typeof family)[Star];
// 한 거래에 대해 제안과 검토가 서로 다른 일을 맡도록 나눈다.
// 양쪽 월간의 십성이 같아도 두 사람이 똑같은 활동만 맡지 않는다.
const lead:Record<Group,[string,string,string]>={
 비겁:['손님이 내 이름을 빼도 돈을 낼 만한 한 가지를 정합니다.','내 이름으로 대신 내 준 돈을 장부에서 따로 표시합니다.','내가 자리를 비워도 유지할 수 있는 조건에 표시합니다.'],
 식상:['돈을 받고 넘길 첫 결과물의 크기와 수량을 정합니다.','보완을 더 해 드린 날마다 원가를 다시 적어 봅니다.','두 번 이상 바꿔 드린 일을 다음 견적의 선택 항목으로 옮깁니다.'],
 재성:['예약금만으로 재료를 살 수 있는 수량을 적습니다.','거래처별로 입금이 밀린 날과 그동안 대신 낸 돈을 적습니다.','물량을 두 배로 늘려 요청받을 때 먼저 나갈 돈을 계산합니다.'],
 관성:['언제까지 무엇을 건네면 첫 주문이 끝나는지 한 줄로 보냅니다.','최종 확인이 늦어져도 먼저 청구할 수 있는 부분을 찾아봅니다.','이전 주문의 보완 기간과 다음 납기가 겹치는 날을 찾습니다.'],
 인성:['무료로 설명할 범위와 돈을 받고 진단할 부분을 나눠 둡니다.','견적에 빠진 자료 준비와 설명 시간을 원가에 더합니다.','두 번째에는 준비하지 않아도 될 자료를 골라 실제로 시간을 재봅니다.'],
};
const reply:Record<Group,[string,string,string]>={
 비겁:['처음 소개한 분의 약속과 지금 견적이 다른 데가 있는지 살핍니다.','어느 한쪽만 내는 출장비나 장비 사용료가 뒤에 남아 있는지 봅니다.','한 사람이 빠지면 똑같은 품질에 얼마가 더 드는지 따져 봅니다.'],
 식상:['고객 입장에서 받은 견본과 유료 납품의 차이를 설명해 봅니다.','견적이 바뀐 마지막 날 이후 더 해 준 일까지 세어 봅니다.','첫 주문과 두 번째 주문을 끝내는 데 실제로 걸린 시간을 비교합니다.'],
 재성:['시험 물량만 받고 끝나도 손해가 없는지 계산합니다.','청구서별 약정일과 입금일을 맞추고 미수금에 표시합니다.','제일 큰 거래를 빼고도 지난달 고정비를 낼 수 있었는지 비교합니다.'],
 관성:['납품을 확인할 사람과 대금을 승인할 사람이 같은지 묻습니다.','추가 요청 때마다 누가 돈을 더 쓸 권한을 가졌는지 대조합니다.','반품이나 중도 해지 때도 이 조건을 지킬 수 있을지 묻습니다.'],
 인성:['고객이 같은 질문을 두 번 한 부분을 첫 답변에 보탭니다.','고객이 검수 자료를 받은 날과 수정 요청을 보낸 날을 확인합니다.','다른 사람에게 설명을 맡겨 보고 단골이 다시 물은 내용을 모읍니다.'],
};
const decisions:Record<Group,[string,string,string]>={
 비겁:['“한 명만 왔다 가도 지금처럼 두 사람 몫을 받아야 할까요?”','“둘 중 한 사람이 먼저 낸 돈은 어느 날에 갚기로 할까요?”','“첫 주문을 소개한 분에게 세 번째 주문도 같은 몫을 드리나요?”'],
 식상:['“여기까지만 만들어도 얼마에 사시겠다는 답을 받았나요?”','“다시 손본 것 중 손님이 실제로 돈을 더 주신 건 어느 부분이죠?”','“어느 한 단계를 빼도 손님이 같은 값으로 다시 사실까요?”'],
 재성:['“이 주문을 받으려고 내 돈으로 얼마를 먼저 써야 하죠?”','“입금이 더 밀리면 다음 주문은 어디까지 진행할 수 있죠?”','“지금 잔액에서 다음 두 건을 동시에 시작할 수 있을까요?”'],
 관성:['“정식 주문으로 보는 시점은 견적 승인인가요, 예약금 입금인가요?”','“중간에 멈춘 작업에 대해 지금 청구할 근거가 있나요?”','“이미 약속한 일을 다 하고도 다음 기한을 맞출 수 있나요?”'],
 인성:['“이번에 알아낸 답을 건네는 데까지가 첫 주문일까요?”','“설명을 어디까지 해 드려야 대금이 나오는지 처음에 어떻게 말했죠?”','“다음에는 처음 온 직원도 이 기록만 보고 끝낼 수 있을까요?”'],
};
const headings=['30일 · 첫 유료 실험','60일 · 회수와 권한','90일 · 같은 조건으로 다시 할 수 있을까요?'];
const stamp=(start:string,offset:number)=>new Date(Date.parse(start+'T00:00:00Z')+86400000*offset).toISOString().slice(0,10);
const show=(date:string)=>date.slice(0,4)+'년 '+Number(date.slice(5,7))+'월 '+Number(date.slice(8))+'일';
const ref=(n:number)=>Math.abs(n)+'만 원';
const balance=(n:number)=>n<0?ref(n)+'이 부족합니다':ref(n)+'이 남습니다';

// 웹 계산기의 기본 예시와 같은 수치를 만 원 단위로 비교한다. 원국에서 금액을 추정하지 않는다.
const example=['300','600','450','250','300','500','400'];
const rows=cashRunway(example)!.rows;
function cash(i:number){
 const {planned,late,day}=rows[i];
 const begin=i===0?'웹 계산기의 가상 거래로 시작 잔액은 300만 원입니다. ':'';
 const delayed=i===0?'모든 입금이 30일씩 밀리고 지출은 그대로라면 ':'같은 지연이 이어지면 ';
 return begin+'이 기간 입금 '+example[1+i*2]+'만 원, 지출 '+example[2+i*2]+'만 원이면 '+day+'일째 '+balance(planned)+'. '+delayed+balance(late)+'.';
}

// 1인 세트에는 동업자 명식을 만들지 않고 같은 세 시점에 대표 본인이 확인할 질문을 짚는다.
const soloCheck=[
 '“첫 주문을 끝내기까지 예약금으로 충당되지 않는 비용은 얼마죠?”',
 '“지난달에 대신 낸 비용 중 아직 청구하지 않은 금액이 있나요?”',
 '“다음 주문이 한 달 늦어져도 지금처럼 고정비를 낼 수 있을까요?”',
];
export function ninetyDays(c:Chart,rhythm:OwnerCycle,partner:string|null,today:string){
 const peer=partner ? chartFromBirth(partner,null) : null;
 const months=decisionMonths(c,today);
 let previous='';
 return headings.map((heading,i)=>{
   // 오늘을 첫날로 센다. 매 30일의 마지막 날이 실제 어떤 절기월에 속하는지 조회한다.
   const end=stamp(today,30*i+29);
   const month=months.find(m=>m.from<=end&&m.to>=end)!;
   const g=GAN.findIndex(x=>x===month.hanja[0]),z=ZHI.findIndex(x=>x===month.hanja[1]);
   const one=month.star;
   const window=show(stamp(today,30*i))+'부터 '+show(end)+'까지';
   const branch=i===0?c.mZhi:i===1?c.dZhi:c.hZhi??c.mZhi;
   const house=i===0?'월지':i===1?'일지':c.hZhi===null?'월지':'시지';
   const both=touch(branch,z);
   const side=(p:string,n:number,match:ReturnType<typeof touch>,owner:Chart)=>match
     ?match.type==='같음'?p+' '+subject(ZHI_KO[n])+' 월지에 되풀이됩니다':
       p+' '+join(ZHI_KO[n])+' 이달의 '+subject(ZHI_KO[z])+' '+object(match.label)+' 이룹니다'
     :p+' '+ZHI_KO[n]+'의 본기에서 '+object(root(owner,n))+' 읽습니다';
   const cycle=activeCycle(rhythm,end);
   const cue=cycle&&cycle.ganji!==previous?'대표의 '+cycle.ganjiKo+' 대운에서 '+topic(cycle.star)+' ‘'+interests[cycle.star]+'’에 무게를 둡니다.':'';
   previous=cycle?.ganji||'';
   if(!peer){
     const context=window+'입니다. 마지막 날은 '+month.name+'월에 들어요. '+name(c.dGan,c.dZhi)+' 일주인 내게 이달의 천간 '+topic(GAN_KO[g])+' '+one+'입니다.';
     return block(heading,
       i===0?'오늘을 첫날로 세어 한 달씩 장부를 점검해 볼게요. 각 구간 마지막 날의 월운은 어떤 질문부터 꺼낼지 정하는 참고로 쓰고 실제 청구와 지급은 약속한 날에 하세요.':'',
       context, side(house,branch,both,c)+'. '+cue,
       lead[family[one]][i], cash(i),
       i===0?'위 예시에서 입금이 미뤄지면 첫 30일에 돈이 모자랍니다. 예약금으로 먼저 받을 수 있는 금액과, 입금 전에는 미룰 수 있는 지출을 써 보세요.':
       i===1?'60일째 잔액이 남아도 첫 달에 빌린 돈이나 내 통장에서 옮긴 돈이 있다면 그만큼을 따로 표시해 두세요.':
       '입금이 밀린 예시의 마지막 500만 원은 아직 받을 돈입니다. 월말 잔액만 보면 중간에 부족했던 날을 놓칠 수 있으니 다음 주문의 재료비를 낼 날도 표시하세요.',
       soloCheck[i]);
   }
   const two=stemStar(peer.dGan,g);
   const other=[peer.mZhi,peer.dZhi,peer.yZhi][i];
   const who=['월지','일지','연지'][i];
   const counter=touch(other,z);
   const opening=i===0?'오늘을 첫날로, 각 구간 마지막 날의 월운을 두 사람의 일간으로 읽습니다. 날짜는 다시 상의할 시점입니다. 실제 지급일과 마감이 먼저입니다.':'';
   const context=window+'입니다. 마지막 날은 '+month.name+'월로, 월간 '+topic(GAN_KO[g])+' 대표의 '+name(c.dGan,c.dZhi)+' 일주에서 '+one+', 동업자의 '+name(peer.dGan,peer.dZhi)+' 일주에서 '+two+'입니다.';
   const lesson=i===0?'예시처럼 시작할 돈이 모자라면 입금 전에 진행할 수량을 줄이거나 계약금부터 협의해 보세요.':
    i===1?'나중에 돈이 남더라도 첫 30일의 부족분을 누가 메웠는지 확인해야 합니다. 중간에 빌린 돈은 이 예시에 넣지 않았어요.':
    '마지막 500만 원은 지연된 경우 아직 받을 돈입니다. 실제 거래는 기간 중에도 부족할 수 있으니 예정일별 잔액을 따로 확인하세요.';
   return block(heading,opening,context,
     ['평소 일하는 순서를 월지로 보면','정산하는 습관을 일지로 보면',c.hZhi===null?'대표가 평소 일하는 방식과 동업자의 오래된 인연을 짚어 보면':'대표가 손을 뗀 뒤 남을 일과 동업자의 오래된 인연을 짚어 보면'][i]+' 이렇습니다. 대표의 '+side(house,branch,both,c)+'. 동업자의 '+side(who,other,counter,peer)+'.',
     '대표는 '+lead[family[one]][i]+' 동업자는 '+reply[family[two]][i],
     cash(i),lesson,
     (cue?cue+' ':'')+decisions[family[root(c,branch)]][i]);
 }).join('');
}
