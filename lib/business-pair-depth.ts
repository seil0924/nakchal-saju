import 'server-only';
import type {Chart} from './engine';
import {josa} from './josa';
import {yearGanji} from './manse-core';
import {stemStar} from './ilgan';
import {family} from './concern-years';
import {storyBlock as block} from './owner-story';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {bond,interests,join,main,name,object,root,subject,topic,touch} from './business-contacts';

// 월주는 현장에서 약속하는 과정, 일지는 둘 사이 정산, 연주는 오래된 인연으로 구분한다.
// 같은 기둥이라도 상대 일간에서 본 십성과 본인이 읽는 십성을 섞지 않는다.
const priceQuestions:Record<Star,string>={
 비견:'“제가 오늘 확답할 수 있는 조건은 어느 선까지죠?”',
 겁재:'“이 건을 처음 소개한 분에게 다음 주문에도 같은 몫을 드리기로 했나요?”',
 식신:'“지난번에 견본을 다시 만든 횟수도 이번 일정에 넣으셨어요?”',
 상관:'“방법을 조금 바꿔서 날짜를 맞춰도 손님이 괜찮다고 하셨나요?”',
 편재:'“다음에 물량을 늘리겠다는 말이 없어도 지금 이 값에 할 건가요?”',
 정재:'“지난번 대금이 모두 들어온 날짜를 먼저 확인해도 될까요?”',
 편관:'“그날 맞추려면 이미 잡은 일정 중 누구에게 양해를 구해야 하죠?”',
 정관:'“손님이 생각하는 완료일은 보내는 날인가요, 받아 보고 확인하는 날인가요?”',
 편인:'“지난번에 지체된 이유는 이번에 해결한 게 맞나요?”',
 정인:'“새로 온 담당자에게 어디까지 다시 설명해야 하는지 알아봤나요?”',
};
const charges:Record<Star,[string,string]>={
 비견:['직접 현장을 지킨 시간','다른 사람이 갔어도 지급했을 하루 보수'],
 겁재:['급할 때 대신 메운 근무','원래 당번과 실제로 나간 사람의 출근 기록'],
 식신:['재료를 다듬고 다시 포장한 시간','첫 주문과 재주문 각각에 든 실제 작업 시간'],
 상관:['계약 뒤 바뀐 사양을 다시 맞춘 수고','최초 도면과 납품 직전 도면 사이의 수정 내역'],
 편재:['새 일감을 소개받으러 다닌 출장','계약으로 이어진 건과 무산된 건의 방문 기록'],
 정재:['미수금을 확인하고 정산을 마친 수고','마지막 청구일부터 실제 입금일까지 연락한 횟수'],
 편관:['마감에 쫓겨 혼자 한 야간 작업','퇴근 이후 따로 일한 시간'],
 정관:['검수 서류를 다시 낸 수고','승인이 날 때까지 서류를 보완한 횟수'],
 편인:['시작 전에 해 둔 원인 조사','첫 상담에서 문제를 재현하기까지 쓴 시간'],
 정인:['거래처 직원을 따로 교육한 시간','인수인계 후 다시 가르친 날짜와 참석자 기록'],
};
function work(a:Chart,b:Chart){
 const one=root(a,a.mZhi),two=root(b,b.mZhi);
 const g=bond(a.mGan,b.mGan),z=touch(a.mZhi,b.mZhi);
 const label=(c:Chart,s:Star)=>name(c.mGan,c.mZhi)+'월의 본기 '+GAN_KO[main(c.mZhi)]+'('+s+')';
 const why='일터의 습관을 보려고 태어난 달을 짚었습니다. 대표 쪽은 '+label(a,one)+', 동업자 쪽은 '+label(b,two)+'입니다.';
 const together=g?'두 월주의 윗글자인 '+join(GAN_KO[a.mGan])+' '+subject(GAN_KO[b.mGan])+' '+object(g)+' 이룹니다. 둘이 낸 제안을 한 견적으로 묶을 때 각자 양보한 항목을 하나씩 밝혀 보세요.':
   z?.type==='충'?'월지끼리 '+z.label+'입니다. 대표가 원하는 작업 순서와 동업자가 짠 일정 중 먼저 바꾸기 어려운 것부터 달력에 표시하세요.':
   z?.type==='합'?'두 월지가 '+object(z.label)+' 이룹니다. 함께하면 금방 끝날 것 같은 일도 각자 손을 놓을 수 있는 시각은 다를 수 있어요.':
   z?'두 분의 월지는 모두 '+ZHI_KO[a.mZhi]+'입니다. 평소 일하는 순서가 비슷해 보여도, 금요일 오전을 비워 두었다는 말이 몇 시부터인지 따로 적어 보세요.':
   '첫 질문으로 다루는 조건을 손님 답변 옆에 적어 두세요. 한 사람만 확인한 조건은 다음 통화 때 빠지기 쉽습니다.';
 return block('전화를 끊고 둘이 나눌 첫마디',why,
   '대표 쪽에서 '+object(interests[one])+' 떠올리면 이렇게 물어볼 수 있습니다. '+priceQuestions[one],
   one===two?'동업자도 같은 대목을 짚는다면 질문 하나를 더 붙여 보세요. “손님이 우리 둘과 다른 답을 생각하고 있을 만한 조건이 뭐죠?”':
   '동업자에게 '+subject(interests[two])+' 먼저라면 이어질 질문입니다. '+priceQuestions[two],together);
}

function pay(a:Chart,b:Chart){
 const one=root(a,a.dZhi),two=root(b,b.dZhi);
 const [left,evidence]=charges[one],[right,proof]=charges[two];
 const why='함께 일하고 둘만 남았을 때의 마음은 일지 안의 중심 기운에서 살핍니다. 대표의 '+ZHI_KO[a.dZhi]+' 속 '+topic(GAN_KO[main(a.dZhi)])+' '+one+', 동업자의 '+ZHI_KO[b.dZhi]+' 속 '+topic(GAN_KO[main(b.dZhi)])+' '+two+'입니다.';
 return block('작업 보수 160만 원 안에 들어 있어야 할 일',
   why,
   one===two?'두 분 모두 ‘'+left+'’'+josa(left,'을')+' 먼저 떠올려 보세요. 같은 일을 했어도 더 오래 남은 사람이 있다면 '+object(evidence)+' 대조할 때 차이가 보입니다.':
     '대표에게는 ‘'+left+'’, 동업자에게는 ‘'+right+'’'+josa(right,'이')+' 빠지기 쉬운 대목입니다. '+join(evidence)+' '+object(proof)+' 서로 보여 주세요.',
   '가령 한 사람만 보수에 안 넣은 일을 다섯 시간 더 했고 두 분이 시간당 2만 원을 인정한다면 10만 원입니다. 그만큼 작업 보수를 올리면, 전액을 받은 경우 반품에 대비한 돈을 그대로 두고 나눌 이익은 120만 원에서 110만 원으로 줄어요.',
   '“이번 한 번만 더 한 일일까요? 다음에도 부탁한다면 견적에 넣을까요, 일하는 순서를 바꿀까요?” 이미 보수에 넣은 시간은 다시 빼지 마세요.');
}
function boundaries(a:Chart,b:Chart){
 const fromA=stemStar(a.dGan,b.yGan),fromB=stemStar(b.dGan,a.yGan);
 const key=touch(a.yZhi,b.yZhi);
 const why='오래된 거래처처럼 각자 일터 밖에서 가져오는 인연은 태어난 해의 기둥으로 봅니다. 동업자의 연주 '+name(b.yGan,b.yZhi)+'에서 윗글자를 대표의 일간으로 읽으면 '+fromA+', 반대로 대표의 연주 '+name(a.yGan,a.yZhi)+'에서 윗글자를 동업자의 일간으로 읽으면 '+fromB+'입니다.';
 const reply=key?.type==='충'?'연지에 '+subject(key.label)+' 보여요. 손님 앞에서 서로 다른 답이 나왔다면 “둘이 합의한 조건을 오늘 한 장으로 다시 보내 드릴게요”라고 시간을 벌어 보세요.':
   key?.type==='합'?'연지는 '+key.label+'입니다. “친한 분이라 처음 한 번만 더 해 드린다는 말씀도 같이 전하셨나요?” 서로 말하지 않아도 알 거라 여긴 부분부터 물어보세요.':
   key?'두 연지가 '+key.label+'입니다. “두 곳에서 같은 소개가 들어오면 누구 쪽 고객으로 적을까요?” 두 분이 아는 손님 한 명을 가정해 보세요.':
   '“단골과 우리가 새로 하는 일을 먼저 구분할까요? 소개받기 전에 하던 일까지 같이 정산하면 안 될 것 같아요.”';
 return block('동업 전부터 알던 손님의 두 번째 부탁',
   why,
   fromA===fromB?'두 사람 모두 ‘'+interests[fromA]+'’에 마음이 간다면 각자가 ‘예전과 같은 조건’이라고 생각하는 범위를 나란히 써 보세요.':
   '대표가 먼저 신경 쓰는 것이 ‘'+interests[fromA]+'’라면 동업자는 ‘'+interests[fromB]+'’ 쪽을 보고 있을 수 있어요. 단골에게 예전처럼 해 드리자는 말에 두 분이 같은 뜻으로 동의했는지 돌아보세요.',
   reply);
}
const watch:Record<(typeof family)[Star],[string,string,string]>={
 비겁:['대표 없이도 둘이 결정한 조건이 지켜졌나요?','더 자주 출근한 쪽의 몫도 함께 바꿀까요?','둘 중 누가 나가더라도 남은 사람 혼자 정할 일은 어디까지죠?'],
 식상:['처음 보여 드린 것 중 손님이 다시 찾은 건 무엇인가요?','한 번 손봐 준 부분도 앞으로 계속 포함할까요?','우리가 같이 만든 견본을 나중에 각자 써도 될까요?'],
 재성:['첫 입금 전까지 누구 돈이 묶여 있었나요?','거래가 두 배가 되면 재료비도 미리 두 배를 넣어야 할까요?','마지막 잔금이 들어온 뒤 나눌 몫을 어떻게 확인할까요?'],
 관성:['끝났다는 확인은 둘 중 누가 받았나요?','일감이 늘어도 하자에 대응할 사람은 그대로인가요?','기존 손님에게 약속한 지원은 언제 마치기로 했나요?'],
 인성:['처음 혼자 하려니 다시 물어본 일은 무엇인가요?','직원 한 명을 더 가르치면 누구 시간이 얼마나 줄까요?','일을 넘기는 데 필요한 자료 중 누가 무엇을 보관할까요?'],
};
function yearContact(c:Chart,z:number){
 for(const [place,p] of [['월지',c.mZhi],['일지',c.dZhi],['연지',c.yZhi]] as const){
  const hit=touch(p,z);
  if(hit)return hit.type==='같음'?place+' '+subject(ZHI_KO[p])+' 되풀이됩니다':place+' '+join(ZHI_KO[p])+' '+subject(ZHI_KO[z])+' '+object(hit.label)+' 이룹니다';
 }
 return '';
}
export function pairDepth(a:Chart,b:Chart){
 return {jobs:work(a,b),money:pay(a,b),conflict:boundaries(a,b),yearLine(year:number,i:number){
   const z=yearGanji(year).z;
   const one=root(a,z),two=root(b,z);
   const intro=one===two?'두 분에게 '+ZHI_KO[z]+'의 중심 기운은 같은 '+one+'입니다.':
    '이 해의 지지 '+ZHI_KO[z]+' 안에서 대표는 '+one+', 동업자는 '+object(two)+' 읽습니다.';
   const pivot=[a,b,a][i];
   const side=i===1?'동업자':'대표';
   const hit=yearContact(pivot,z);
   return intro+(hit?' '+side+'의 '+hit+'.':'')+' '+side+' 쪽에서 먼저 물어보세요. “'+watch[family[root(pivot,z)]][i]+'”';
 }};
}
