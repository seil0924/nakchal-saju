import 'server-only';
import type {ReportInput} from './report';
import {hasProductInputs} from './report-categories';
import {compute,yearGanji,type Chart} from './engine';
import {ILGAN,stemStar} from './ilgan';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {HIDDEN_STEMS} from './saju-interpretation';
import {josa} from './josa';
import {storyBlock as block} from './owner-story';
import {relatedDateError} from './reading-input';
import {meaning,scenes,type Party} from './relationship-scenes';
import {dateFromYmd} from './kst';
import {elCounts,houseHarmony,weakElOf} from './taek-house';
import {DIR8,dirOf,favorDir,moveDays,yearCaution} from './taek-map';
import type {JariInput} from './taek-report';

// 상대 생일과 설립일은 본문과 똑같이 양력 삼주로만 읽는다. 이름이나 주소를 해석에 쓰지 않는다.
function dateChart(date?:string|null) {
  if(!date || relatedDateError(date))return null;
  const [y,m,d]=date.split('-').map(Number);
  return compute(y,m,d,null);
}
const gan=(g:number)=>ILGAN[g].slug;
const pillar=(g:number,z:number)=>GAN_KO[g]+ZHI_KO[z];
const main=(z:number)=>HIDDEN_STEMS[z].at(-1)!;
const subject=(s:string)=>s+josa(s,'은');
const withWord=(s:string)=>s+josa(s,'과');
const obj=(s:string)=>s+josa(s,'을');
const group:Record<Star,number>={비견:0,겁재:0,식신:1,상관:1,편재:2,정재:2,편관:3,정관:3,편인:4,정인:4};

const targetName:Record<Party,string>={client:'발주처 설립일',partner:'상대 생일',ally:'협정 상대 회사 설립일',legal:'회사 설립일'};
const ownerTask:Record<Star,string>={
  비견:'맡기로 한 범위를 내 말로 다시 정해 보고 싶어질 때가 있습니다. 상대가 이미 맡겼다고 여기는 일과 내 목록을 견줘 보세요.',
  겁재:'함께할 때 일이 빨라지는 대신 누가 얼마를 보탰는지 기록이 늦어지기 쉽습니다. 작은 비용도 처음 낸 사람 옆에 적어 보세요.',
  식신:'두 번째 할 때 더 잘할 수 있는 일을 찾습니다. 처음 한 번에만 드는 시간과 매번 드는 시간을 견줘 보세요.',
  상관:'더 나은 방법이 눈에 띄면 말부터 꺼내기 쉽습니다. 상대가 원했던 결과와 내가 권한 개선을 따로 적어 보세요.',
  편재:'한 건에서 다음 일거리가 보일 수 있습니다. 두 건의 준비 기간이 겹치는 날에 필요한 돈부터 계산해 보세요.',
  정재:'정해 둔 값이 제때 들어와야 다음 일을 시작하기 편합니다. 청구한 날과 입금이 확인된 날 사이를 세어 보세요.',
  편관:'남들이 급하다고 할 때 먼저 나설 수 있습니다. 그동안 기다리게 될 다른 거래처 한 곳부터 떠올려 보세요.',
  정관:'누가 승인했는지 분명할 때 움직이기 편합니다. 구두로 받은 지시를 기록해 둔 적이 있는지 생각해 보세요.',
  편인:'막힌 원인을 찾다 보면 시간이 금세 갑니다. 원인 확인까지만 맡을 때의 비용을 먼저 계산해 보세요.',
  정인:'제대로 알려 줘야 마음이 놓일 수 있습니다. 설명이 한 번 더 필요했던 대목을 다음 사람도 볼 수 있게 남겨 보세요.',
};
const close:Record<Party,string[]>={
  client:[
    '한 업체만 결정해도 되는 일과 공동수급체가 함께 확인할 일을 질의서에서 나눠 보세요.',
    '샘플을 만들기 전에 어떤 상태로 제출해야 다시 만들지 않을지 규격서에서 찾아보세요.',
    '내역서의 수량은 같아도 한 번에 낼 때와 여러 번 나눠 낼 때 달라지는 운송비를 적어 보세요.',
    '납품 기한과 검사 완료 기한이 같은 뜻으로 쓰였는지 공고 원문에서 두 표현을 찾아보세요.',
    '질의 답변을 받은 뒤에는 정정 공고가 따로 나왔는지 보고, 견적의 근거가 된 문서의 날짜를 남겨 보세요.',
  ],
  partner:[
    '둘이 같은 결정을 내릴 때보다 의견이 갈리는 날이 중요합니다. 다음 주문 하나만큼은 누가 마지막 결정을 내릴지 정해 보세요.',
    '마무리한 일을 서로 바꿔 점검해 보세요. 한쪽만 알아보는 불량이 있다면 그 기준을 사진으로 남기는 게 첫 일입니다.',
    '둘이 먼저 가져갈 보수와 나중에 나눌 이익을 실제로 다른 줄에 적어 보세요. 한 달 적자가 나도 받을 금액이 보입니다.',
    '어느 금액 이상이면 둘이 서명해야 하는지 정해 보세요. 거래 금액에는 작게 보이는 위약금도 포함해 보세요.',
    '둘 중 한 명이 쉬는 날, 거래 내역을 처음부터 찾을 수 있는지 함께 열어 보세요. 비밀번호를 나누기보다 필요한 열람 권한을 정해 두세요.',
  ],
  ally:[
    '각 회사가 자기 이름으로 약속할 수 있는 일과 공동 확인이 필요한 일을 협정서 옆에 표시해 보세요.',
    '두 회사가 만나는 인계 지점에서 불량 한 건이 나왔다고 가정해 보세요. 다시 만드는 쪽과 검사하는 쪽이 바로 정해질까요?',
    '작업을 더 맡은 쪽이 대금도 같은 시점에 받는지, 각 회사의 청구일과 입금일을 나란히 적어 보세요.',
    '현장에 있는 사람이 승인할 수 있는 일과 주관사의 문서가 있어야 하는 일을 나눠 보세요.',
    '결과물을 넘길 때 두 회사가 같은 도면을 보고 있는지 파일의 최종 변경일을 함께 읽어 보세요.',
  ],
  legal:[
    '작은 주문 하나를 직원이 혼자 결정하게 해 보세요. 대표님이 돌아와서 다시 손댄 곳이 결재 기준에 빠진 대목입니다.',
    '이번 달 최다 판매 품목에서 반품 한 건을 골라 보세요. 마지막 점검 때 잡을 수 있었는지 보는 게 다음 생산량을 정하는 데 도움이 됩니다.',
    '매출이 큰 거래처부터 세 곳을 적고 대금을 받은 순서로 다시 놓아 보세요. 순서가 바뀐 곳은 결제 조건을 확인할 차례입니다.',
    '한 주 동안 대표님에게 올라온 결재 중 나중에 책임을 물을 수 있는 것만 표시하세요. 나머지는 담당자가 끝내도 될지 검토해 보세요.',
    '설명이 가장 오래 걸리는 일을 새 직원에게 맡겨 보세요. 어디에서 다시 질문하는지 살피면 매뉴얼의 첫 장이 정해집니다.',
  ],
};

function work(c:Chart) {
  const g=main(c.mZhi),star=stemStar(c.dGan,g);
  return '태어난 '+pillar(c.mGan,c.mZhi)+'월의 지지 '+ZHI_KO[c.mZhi]+' 속 중심 글자는 '+gan(g)+'입니다. '+gan(c.dGan)+' 일간에게 '+star+'에 해당합니다. '+ownerTask[star];
}
function ending(c:Chart) {
  const source=c.hGan===null || c.hZhi===null ? c.dZhi : c.hZhi;
  const g=main(source);
  const basis=c.hGan===null || c.hZhi===null
    ? '출생 시각을 몰라 여섯 글자로 읽습니다. 태어난 날의 지지 '+ZHI_KO[c.dZhi]+' 속 본기 '+subject(gan(g))
    : '일을 마친 뒤의 몫은 '+pillar(c.hGan,c.hZhi)+' 시주에서 살핍니다. 윗글자 '+subject(gan(c.hGan))+' '+stemStar(c.dGan,c.hGan)+', 아래 글자 '+ZHI_KO[source]+' 속 본기 '+subject(gan(g));
  const star=stemStar(c.dGan,g);
  return {star,basis:basis+' '+star+'입니다. 여기서는 ‘'+meaning[star]+'’에 무게를 둡니다.'};
}

// 상대 일간과 똑같은 글자가 내 천간에 놓인 경우와 지장간에만 있는 경우를 구분한다.
function trace(c:Chart,g:number) {
  const pillars=[
    ['연',c.yGan,c.yZhi],['월',c.mGan,c.mZhi],['일',c.dGan,c.dZhi],
    ...(c.hGan===null||c.hZhi===null?[]:[['시',c.hGan,c.hZhi] as const]),
  ] as const;
  const visible=pillars.filter(([,stem])=>stem===g).map(([name])=>name+'간');
  if(visible.length)return '이 '+subject(gan(g))+' 대표님 원국의 '+visible.join('·')+'에도 보입니다. 익숙한 일이라 서로 같은 뜻으로 알아들었다고 넘긴 말이 있는지 돌아보세요.';
  const hidden=pillars.filter(([, ,z])=>HIDDEN_STEMS[z].includes(g)).map(([name,,z])=>name+'지 '+ZHI_KO[z]);
  if(hidden.length)return '대표님 원국에서 이 '+subject(gan(g))+' 겉으로 드러난 천간에는 없고 '+hidden.join('·')+' 속 지장간에 있습니다. 처음엔 말하지 않았어도 막상 일을 해 보니 중요했던 조건 하나를 떠올려 보세요.';
  return '대표님 원국에서 드러난 천간과 지지 속에 숨은 글자를 살펴봐도 '+gan(g)+'의 자리가 보이지 않습니다. 낯선 조건 하나를 미리 예로 들어 아래 질문에 답해 보세요.';
}
function meeting(c:Chart,other:Chart,party:Party) {
  const [a,b]=[c.dZhi,other.dZhi];
  const relation='대표님의 일지 '+withWord(ZHI_KO[a])+' '+targetName[party]+'의 일지 '+subject(ZHI_KO[b]);
  if(a===b)return '대표님의 일지와 '+targetName[party]+'의 일지에 같은 '+ZHI_KO[a]+' 글자가 놓입니다. 양쪽에서 같은 일을 두 번 하는 곳이 있는지 보세요.';
  if(Math.abs(a-b)===6)return relation+' 서로 마주 보는 충입니다. 한쪽 일정이 바뀌었을 때 다른 쪽도 제때 알 수 있는지부터 살펴보세요.';
  if((a+b)%12===1)return relation+' 육합으로 짝을 이룹니다. 말이 잘 통한다고 느낀 조건일수록 누가 끝까지 맡을지 정해 두세요.';
  const star=stemStar(c.dGan,main(b));
  return targetName[party]+'의 일지 '+ZHI_KO[b]+' 속 본기 '+subject(gan(main(b)))+' 대표님에게 '+star+'입니다. 처음 보인 조건 외에 ‘'+meaning[star]+'’까지 함께 살펴보세요.';
}
// 태어난 달의 본기와 상대 월지 속 본기를 각각 자기 일간 기준으로 읽는다.
// 상대를 사람으로 가정할 수 없는 설립일에는 성격·의도 대신 업무 항목만 대입한다.
function twoMonths(c:Chart,o:Chart,party:Party) {
  const a=stemStar(c.dGan,main(c.mZhi)),b=stemStar(o.dGan,main(o.mZhi));
  const month=party==='partner'?'상대가 태어난':party==='legal'?'회사를 세운':party==='client'?'발주처를 세운':'협정 상대 회사를 세운';
  const basis=month+' '+pillar(o.mGan,o.mZhi)+'월의 월지 '+ZHI_KO[o.mZhi]+' 속 본기는 '+gan(main(o.mZhi))+'입니다. '+gan(o.dGan)+' 일간에서 보면 '+b+'에 해당해요.';
  const same=a===b?'양쪽 월지에서 같은 '+obj(a)+' 읽습니다. ‘'+meaning[a]+'’에 관해 서로 같은 기준을 쓸지 확인해 보세요.':
    '대표님이 태어난 달의 '+withWord(a)+' 나란히 보면 ‘'+meaning[a]+'’ 항목 옆에 ‘'+meaning[b]+'’도 적어 둘 만합니다.';
  return basis+' '+same;
}
function caseStudy(c:Chart,other:Chart,party:Party,second=false) {
  const star=stemStar(c.dGan,other.dGan),[title,scene,ask]=scenes[party][star];
  const basis=targetName[party]+'의 '+pillar(other.dGan,other.dZhi)+' 일주에서 '+obj(gan(other.dGan))+' 대표님의 '+gan(c.dGan)+' 일간에 비춰 보면 '+star+'입니다. 이 관계를 ‘'+meaning[star]+'’에 대입해 볼게요.';
  const end=ending(c);
  const first=second?twoMonths(c,other,party):trace(c,other.dGan);
  const last=second?'앞서 살핀 대표님의 '+obj(end.star)+' 두 회사의 업무에 대입하면 ‘'+meaning[end.star]+'’ 문제가 남습니다.':end.basis;
  return block(title,basis,first,(second?'협정을 맺은 두 회사를 예로 들어 볼게요. ':'예를 들어 볼게요. ')+scene)+
    block(party==='client'?'공고에서 답을 찾지 못했다면':party==='legal'?'다음 회의에서 물어볼 말':party==='ally'?'협정서에 서명하기 전에 나눌 말':'합의 전에 한 사람씩 답해 보세요',
      '“'+ask+'”',meeting(c,other,party),second?'':work(c),second?'':twoMonths(c,other,party))+
    block(party==='client'?'질의 뒤 견적에 남겨 둘 것':party==='ally'?'두 회사가 일을 넘기는 날':party==='partner'?'둘이 일을 마치고 나서':'다음 결재 전에 살펴볼 일',
      last,close[party][group[end.star]]);
}

const yearFocus:Record<Star,string>={
  비견:'단독으로 결정할 수 있는 한도',겁재:'나눠 낸 비용과 나중에 돌려받을 몫',
  식신:'두 번째 주문에 다시 드는 원가',상관:'변경 요청에 대한 추가 금액',
  편재:'추가 물량을 받을 때 먼저 들어갈 돈',정재:'납품한 뒤 대금이 들어오기까지의 일수',
  편관:'지연이 생겼을 때 부담하는 비용',정관:'완료를 인정하는 서명',
  편인:'불량의 원인을 확인하는 데 든 시간',정인:'마지막에 남겨야 할 증빙',
};
function yearLink(c:Chart,o:Chart,year:number,company:boolean) {
  const {g,z}=yearGanji(year);
  const star=stemStar(c.dGan,g),other=stemStar(o.dGan,g);
  const basis=year+'년 '+pillar(g,z)+'의 '+subject(gan(g))+' 대표님에게 '+star+', '+(company?'회사':'발주처')+' 설립일의 '+gan(o.dGan)+' 일간에는 '+other+'입니다.';
  const point=star===other?'두 곳에서 같은 십성이 나오니 ‘'+yearFocus[star]+'’ 항목 하나를 골라 기록과 현장이 맞는지 대조해 보세요.':
    '대표님 쪽에서는 ‘'+yearFocus[star]+'’, 설립일 쪽에서는 ‘'+yearFocus[other]+'’ 항목이 눈에 띕니다.';
  const title=company?'대표님과 회사가 같은 해를 다르게 읽는 지점':'설립일과 대표님의 세운을 함께 읽으면';
  return block(company&&star===other?'대표님과 회사가 같은 해에 주목할 일':title,basis,point,company?
    '지난 결산표에서 이 조건이 걸렸던 거래를 하나만 꺼내 보세요. 새 거래가 한 건 늘어날 때도 같은 조건을 지킬 수 있어야 사람이나 공간을 더 쓸 이유가 생깁니다.':
    '기관의 실제 심사 방식은 공고와 공식 답변에서 확인하세요. 두 날짜는 긴 공고문에서 놓치지 말아야 할 대목을 찾는 단서로만 씁니다.');
}

const compareYear:Record<Star,string>={
  비견:'대표님 결재를 기다리느라 출고가 밀린 날이 줄었는지 보세요.',
  겁재:'공동 비용이 늘어난 폭과 그 비용으로 아낀 시간을 비교해 보세요.',
  식신:'같은 물건을 두 번 만들 때 재작업이 줄었는지 확인해 보세요.',
  상관:'고객이 원한 변경과 우리가 먼저 제안한 개선 중 어느 쪽이 청구서에 더 많이 남았나요?',
  편재:'새 고객이 늘어난 만큼 자재를 먼저 사 둘 돈도 늘어나는지 짚어 보세요.',
  정재:'청구한 뒤 30일 넘게 받지 못한 돈이 얼마나 줄었는지 세어 보세요.',
  편관:'급한 일에 들어간 외주비를 합치면 전담 인력을 쓸 때와 얼마나 차이가 날까요?',
  정관:'작업이 끝난 날과 상대가 서류에 서명한 날이 멀어진 사유를 한 건씩 살펴보세요.',
  편인:'원인을 알아내기까지 쓴 시간을 다음 견적에 얼마나 반영했나요?',
  정인:'같은 서류를 다시 제출하느라 놓친 납기나 정산일이 있는지 찾아보세요.',
};
function companyYears(c:Chart,o:Chart,year:number) {
  // 실제 기준 연도와 회사 설립일 일지가 만나는 지점만 찾고 개인 대운과 회사 대운을 섞지 않는다.
  const periods=Array.from({length:Math.min(8,2101-year)},(_,i)=>year+i);
  const cases=periods.flatMap(y=>{
    const {g,z}=yearGanji(y);
    const touched=[{label:'회사 설립일의 일지',branch:o.dZhi},{label:'대표님이 태어난 달의 월지',branch:c.mZhi}];
    const items=touched.flatMap(({label,branch})=>{
      const same=branch===z,clash=Math.abs(branch-z)===6,pair=(branch+z)%12===1;
      if(!same&&!clash&&!pair)return [];
      return [same?label+' '+ZHI_KO[z]+' 글자가 다시 옵니다.':label+' '+withWord(ZHI_KO[branch])+' 이 해의 '+ZHI_KO[z]+' 사이에 '+(clash?'충이 있습니다.':'육합이 있습니다.')];
    });
    if(!items.length)return [];
    const star=stemStar(c.dGan,g);
    return [y+'년 '+pillar(g,z)+' · '+star+'의 해입니다. '+items.join(' ')+' '+compareYear[star]];
  });
  return cases.length?block('결산표를 전년도와 나란히 놓는다면','대표님 일간으로 해마다 들어오는 십성을 읽고, 회사 설립일의 지지 또는 대표님의 월지와 같은 글자나 충·육합이 있는 해를 골랐습니다.',...cases):'';
}

const roomFocus:Record<Star,string>={
  비견:'일을 혼자 결정할 때 펼칠 자료가 손에 닿는지 앉아서 확인해 보세요.',
  겁재:'공용 물품을 찾으러 오는 사람이 하루에 몇 번 내 자리를 지나가는지 세어 보세요.',
  식신:'많이 나가는 품목 하나를 집어서 포장하고 내보내기까지 몇 걸음인지 재 보세요.',
  상관:'손님이 수정할 곳을 짚어 줄 때 두 사람이 같은 화면을 보며 의논할 자리가 있는지 살펴보세요.',
  편재:'처음 온 손님에게 보여 줄 물건 하나를 꺼내고 돌려놓는 경로를 따라가 보세요.',
  정재:'수금 내역과 거래처 연락처가 출입문 쪽에서 그대로 보이지 않는지 확인해 보세요.',
  편관:'급히 자리를 비워야 할 때 출입구까지 짐을 피해 돌아가야 하는 곳이 있는지 보세요.',
  정관:'서명할 문서와 이미 서명한 문서를 놓는 곳이 한눈에 구분되는지 보세요.',
  편인:'전화가 자주 오는 시간에도 원인 분석이나 견적 계산을 이어갈 수 있는 자리가 있는지 확인해 보세요.',
  정인:'옆에서 한 번 가르친 뒤 직원이 혼자 찾아볼 설명서를 어디에 둘지 정해 보세요.',
};
function relocation(c:Chart,j:JariInput,year:number,now:string){
  const weak=weakElOf(c),counts=elCounts(c),names=['목','화','토','금','수'];
  const thin=names.filter((_,i)=>counts[i]===counts[weak]);
  const fav=favorDir(weak);
  const end=ending(c);
  const same=thin.length===1?'': ' 동률이라 목·화·토·금·수 순서에서 먼저 오는 '+obj(names[weak])+' 택했습니다.';
  const basis='원국 '+(c.hGan===null?'여섯':'여덟')+' 글자에서 '+thin.join('·')+' 기운이 '+counts[weak]+'개로 가장 적습니다.'+same+' 이 기준으로 짚은 방면은 '+DIR8[fav.main]+'쪽과 '+DIR8[fav.alt]+'쪽입니다.';
  const dir=(v?:number|null)=>v!=null&&Number.isInteger(v)&&v>=0&&v<8;
  const h=dir(j.door)&&dir(j.desk)?houseHarmony(j.door,j.desk):null;
  const scene=h?'문은 '+h.door.dir+'쪽, 대표님 자리는 '+h.desk.dir+'쪽입니다. '+(h.level==='good'?'지금 자리에서 반나절 동안 불편했던 순간을 적어 보고 다음 날 같은 시간대와 비교해 보세요.':
    h.line?'문에서 책상까지 곧장 이어지는 길을 살짝 비워 보고 그 전과 후에 몇 번이나 일손을 멈추는지 비교해 보세요.':'책상을 돌리기 전에 같은 사택에 해당하는 다른 자리에서 반나절만 일해 보세요.'):
    '문과 책상 방향을 함께 알지 못해 사택의 조화는 판단을 보류합니다. 현재 자리에서 가장 자주 일어나는 이유부터 적어 보세요.';
  let move='';
  if(j.deg!=null&&Number.isFinite(j.deg)&&j.deg>=0&&j.deg<=360){
    const {idx,name}=dirOf(j.deg),caution=yearCaution(year);
    const warn=[caution.daejanggun,caution.samsal].includes(idx);
    const matches=[fav.main,fav.alt].includes(idx);
    move=year+'년 기준으로 '+name+'쪽은 '+(warn&&matches?'원국에서 보완할 방면과 전통적으로 조심하는 방면이 겹칩니다.':warn?'해의 방위에서 한 번 더 살피는 곳입니다.':matches?'원국의 적은 기운을 보완하는 방향에 속합니다.':'원국에서 짚은 두 방면에도, 해의 주의 방면에도 들지 않습니다.')+' 임대료 외에 원상복구 비용과 영업을 쉬는 날을 더해 두 장소를 비교해 보세요.';
  }
  // 본문의 전체 택일 목록에서만 고른다. 조회 연도 방위와 조회일 이후 90일 일정을 혼동하지 않는다.
  const choices=moveDays(dateFromYmd(now),90);
  const first=choices.find(d=>d.name==='성')!;
  const second=choices.find(d=>d.ymd>first.ymd && d.name==='개')!;
  const describe=(d:typeof first)=>{
    const [y,m,t]=d.ymd.split('-').map(Number);
    const day=compute(y,m,t,null);
    const star=stemStar(c.dGan,day.dGan);
    const note=day.dZhi===c.dZhi?'대표님 일지와 같은 글자가 돌아옵니다.':Math.abs(day.dZhi-c.dZhi)===6?'대표님 일지와 충이 드는 날이라 시간표가 바뀔 때 쓸 대안을 먼저 정해 두세요.':(day.dZhi+c.dZhi)%12===1?'대표님 일지와 육합이 들어 인계하는 사람과 만날 시각을 맞춰 보기 좋습니다.':'일간에서 읽은 ‘'+meaning[star]+'’에 주목해 보세요.';
    return d.ymd.slice(0,4)+'년 '+d.month+'월 '+d.day+'일 · '+pillar(day.dGan,day.dZhi)+'일은 건제십이신의 '+d.name+'일입니다. '+gan(c.dGan)+' 일간에 '+gan(day.dGan)+'의 '+star+' 기운이 옵니다. '+note;
  };
  const expense=move&&j.km!=null&&Number.isFinite(j.km)&&j.km>=0.1?
    '입력한 두 자리 사이는 직선으로 약 '+Math.round(j.km*10)/10+'km입니다. 실제 출퇴근 시간은 붐비는 시간에 재 보세요. 왕복 30분이 더 걸리면 한 달 20일에 한 사람당 열 시간입니다.':
    '예를 들어 새 사무실 월세가 20만 원 싸도 이전비가 240만 원이면 월세 차이로 그 비용을 채우는 데 열두 달이 걸립니다. 영업을 쉰 날의 비용은 별도입니다.';
  return block('짐을 싸기 전에 반나절만 시험해 보세요',basis,scene,end.basis+' '+roomFocus[end.star])+
    block('옮기는 비용과 매달 아끼는 비용',move,expense,'“입주 전에 설비를 시험할 수 있나요? 실제로 영업을 시작할 수 있는 날과 임대료가 붙는 날을 각각 적어 주세요.”')+
    block('앞으로 석 달 중 두 날을 비교하면',describe(first),describe(second),'첫 번째는 일이 마무리되는 성일, 두 번째는 그 뒤 문을 여는 개일입니다. 짐을 들이는 날과 영업을 다시 시작하는 날을 나눌 수 있을 때의 예입니다. 건물의 작업 시간과 실제 인도일을 먼저 확인하세요.');
}

export function relationshipDepth(input:ReportInput,c:Chart,now:string,selYear:number):Record<string,string> {
  if(input.cat==='balju'){
    const other=dateChart(input.client);
    return other?{'處':caseStudy(c,other,'client')+yearLink(c,other,selYear,false)}:{};
  }
  if(input.cat==='gunghap'){
    const partner=dateChart(input.partner),ally=dateChart(input.ally);
    return {...(partner&&{'同':caseStudy(c,partner,'partner')}),...(ally&&{'協':caseStudy(c,ally,'ally',!!partner)})};
  }
  if(input.cat==='daeun'){
    const other=dateChart(input.legal);
    return other?{'法':caseStudy(c,other,'legal'),'運':yearLink(c,other,selYear,true)+companyYears(c,other,selYear)}:{};
  }
  if(input.cat==='ijeon' && hasProductInputs('ijeon',input))return {'宅':relocation(c,input.jari!,selYear,now)};
  return {};
}
