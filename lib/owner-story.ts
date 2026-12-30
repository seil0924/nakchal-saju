import { timingCheck } from './business-timing';
import 'server-only';
import type { Chart } from './engine';
import { interpretChart, GROUPS, HIDDEN_STEMS } from './saju-interpretation';
import { stemStar } from './ilgan';
import { GAN_KO, ZHI_KO, type Star } from './siksin';
import type { OwnerCycle } from './owner-cycle';

export const dayLens=[
  '새로 벌일 일의 방향을 잡을 때', '기존 고객의 요구에 맞게 제안을 다듬을 때',
  '여럿 앞에서 아이디어를 설명할 때', '누구도 눈여겨보지 않은 한 가지 불편을 해결할 때',
  '일의 큰 틀을 정하고 버틸 때', '고객을 오래 돌보며 반복되는 문제를 찾을 때',
  '불필요한 공정을 잘라낼 때', '마지막 오차를 발견해 완성도를 높일 때',
  '흩어져 있던 사람과 시장을 연결할 때', '문의 기록에서 작은 변화를 읽어낼 때',
];
const monthLens:Record<Star,string>={
  비견:'같은 일을 혼자 끝냈을 때와 둘이 나눴을 때 중 어느 쪽에 시간이 더 남았나요?',
  겁재:'함께 수주한 일에서 소개한 사람과 끝까지 납품한 사람은 각각 얼마를 가져갔나요?',
  식신:'세 번 이상 반복한 작업 중 방법을 설명하지 않고도 같은 품질을 낸 것은 무엇인가요?',
  상관:'고객의 첫 요구를 고쳐 제안한 일이 실제 추가 대금으로 돌아왔나요?',
  편재:'새 거래처가 늘면서 외상으로 묶인 돈도 같은 속도로 늘지 않았나요?',
  정재:'단골에게 매달 해 주는 일 중 청구서에는 빠진 항목이 있나요?',
  편관:'다른 곳에서 거절한 급한 일을 떠맡은 뒤 기존 고객의 약속은 지켰나요?',
  정관:'거래처의 규정을 맞추느라 늘어난 준비 시간을 누가 부담했나요?',
  편인:'남들이 놓친 원인을 발견한 뒤 진단 비용을 따로 받았나요?',
  정인:'직원이나 고객에게 같은 내용을 알려 주느라 지난달 몇 시간을 썼나요?',
};
const routes=[
  {
    title:'직접 일감을 따오는 힘', value:'일을 맡긴 이유가 회사 이름보다 “그 대표가 직접 해 준다”는 믿음에 가까웠을 수 있어요.',
    shift:'내 이름으로 재주문이 오는지', job:'거래처를 직접 개척하고 납품까지 책임지는 소규모 영업·현장 관리',
    leak:'대표가 빈자리를 메운 시간', partner:'나와 같은 고객에게 서로 다른 가격을 약속하는 사람',
    test:'기존 고객 한 곳은 내가 직접, 다른 한 곳은 담당자가 같은 견적으로 응대해 보세요. 계약률보다 어떤 단계에서 대표를 찾는지 기록하세요.',
    money:'팀에 80만 원을 배분한 120만 원짜리 일에서 내가 열 시간을 더 썼다면 남은 40만 원은 시간당 4만 원입니다. 내 시간을 비용에서 빼면 적자를 놓칠 수 있어요.',
    terms:'“제가 단가를 승인하고 담당자가 일정을 확정할게요. 두 조건이 모두 맞으면 주문으로 기록해도 될까요?”',
    trial:'거래처 두 곳에 각자 견적서를 써 본 뒤 나란히 놓으세요. 할인 한도와 무상 범위가 다르면 견적 발송 권한부터 정하세요.',
  },{
    title:'결과물을 보여 주는 힘',value:'소개서를 읽던 고객이 실제 샘플을 보고 나서야 가격을 물었다면, 손에서 나온 결과가 설명을 대신한 셈이에요.',
    shift:'시제품을 본 사람이 제작비까지 내는지',job:'수정 전후가 분명한 디자인·가공·업무 자동화',
    leak:'더 잘해 주려다 늘어난 수정 시간',partner:'작업량을 확인하기 전에 고객에게 무제한 수정을 약속하는 사람',
    test:'같은 작업의 전후 사진 두 장을 준비하세요. 결과물을 사려는 고객과 방법을 배우려는 고객을 나눠 제작과 교육 중 먼저 팔 것을 정하세요.',
    money:'60만 원에 여섯 시간을 잡은 작업을 세 시간 더 고치면 시간당 매출은 10만 원에서 약 6만 7천 원으로 줄어요. 다음에는 마지막 수정 한 건에 쓴 시간부터 단가에 넣으세요.',
    terms:'“시안 하나와 문구 수정 한 번을 포함했습니다. 구성이 바뀌면 작업 전에 새 견적을 보내도 될까요?”',
    trial:'작은 주문 하나에서 한 사람은 요구사항을 받고 다른 사람은 만드세요. 중간에 설명이 바뀐 횟수를 세면 누가 고객과 최종 합의해야 할지 보입니다.',
  },{
    title:'거래를 수입으로 바꾸는 힘',value:'고객이 처음 물어본 품목에 소모품이나 유지 관리를 더해 다음 주문으로 이어 본 경험을 떠올려 보세요.',
    shift:'첫 판매 뒤에 할인 없이 두 번째 입금이 생기는지',job:'재주문 주기가 보이는 소모품 공급·정기 관리',
    leak:'매출이 입금되기 전에 먼저 내는 돈',partner:'세금과 미수금을 빼기 전에 매출부터 나누려는 사람',
    test:'새 거래처 다섯 곳을 찾기 전에 기존 세 곳에 다음 주문일을 물어보세요. 날짜가 겹치는 품목만 사전 주문을 받아 묶어 보세요.',
    money:'500만 원 주문에서 매입비 350만 원을 오늘 지급하고 선금 100만 원을 받으면 잔금 전까지 250만 원이 묶입니다. 장부상 차액 150만 원만 보고 다음 주문을 받지 마세요.',
    terms:'“선금은 자재 주문 전, 잔금은 검수 확인 뒤로 나눌까요? 지급일이 휴일이면 어느 날 입금될까요?”',
    trial:'실제 주문 하나를 골라 반품이 생겼다고 가정하세요. 환불한 뒤에도 소개비를 남길지와 손실 분담 기준을 각각 계산해 맞춰 보세요.',
  },{
    title:'약속을 지켜 신뢰를 쌓는 힘',value:'새로운 기능보다 납기와 증빙을 정확히 지켰다는 이유로 다시 연락이 온 거래가 단서예요.',
    shift:'검수와 사후 대응까지 포함한 금액을 승인받는지',job:'품질 관리·시설 점검·기업 고객 대상 운영 대행',
    leak:'일정을 지키기 위한 야간 대응과 증빙 비용',partner:'이름만 빌리고 책임은 현장 담당자에게 미루는 사람',
    test:'기존 업무 하나를 결과물, 검사 기록, 사후 대응으로 쪼개세요. 거래처가 돈을 더 내고 싶은 항목을 별도 옵션으로 시험하세요.',
    money:'점검비 40만 원에 현장 네 시간만 계산했다가 보고서 두 시간과 재방문 두 시간이 붙으면 시간당 매출은 10만 원에서 5만 원이 됩니다. 재방문 조건을 분리해 보세요.',
    terms:'“납품일과 검수 완료일을 따로 적겠습니다. 검사 담당자와 보완 요청 기한도 정할까요?”',
    trial:'납품 당일 결함이 나왔다고 가정하세요. 고객 응대, 재작업 승인, 비용 부담을 나눠 쓴 뒤 권한 없이 책임만 지는 역할이 있는지 확인하세요.',
  },{
    title:'복잡한 문제의 원인을 짚는 힘',value:'해결책을 듣기 전에 “무엇부터 확인해야 할까요?”라는 질문으로 찾아온 고객을 떠올려 보세요.',
    shift:'상담이 끝난 뒤 진단서 자체에 값을 지불하는지',job:'기술 진단·교육·검토 보고서처럼 지식을 전달하는 서비스',
    leak:'계약 전 무료로 넘기는 분석과 자료',partner:'아이디어를 듣고 출처나 재사용 범위를 정하지 않는 사람',
    test:'무료 통화에서는 문제의 범위만 정하세요. 원인 세 가지와 실행 순서가 담긴 한 장을 유료로 제안해 진단 수요부터 확인하세요.',
    money:'계약 한 건에 상담 네 번, 회당 한 시간이 든다면 성공한 한 건이 네 시간을 감당합니다. 시간당 목표가 5만 원이면 계약 전 상담비만 20만 원이에요.',
    terms:'“이번 진단서는 내부 검토용입니다. 계열사 교육에 쓰려면 사용 범위와 자료 비용을 다시 정할까요?”',
    trial:'공동으로 만든 안내서 한 장을 각자 퇴사 후에도 써도 될지 물어보세요. 원본 보관, 고객 정보 삭제, 교육 수익 배분을 먼저 합의하세요.',
  },
];
export function ownerStory(c:Chart,rhythm:OwnerCycle,preferred?:typeof GROUPS[number]) {
  const r=interpretChart(c);
  const day=GAN_KO[c.dGan]+ZHI_KO[c.dZhi];
  const seat=stemStar(c.dGan,HIDDEN_STEMS[c.dZhi].at(-1)!);
  const lead=r.leaders.find(i=>GROUPS[i]===preferred) ?? (r.leaders.includes(r.monthGroup)?r.monthGroup:r.leaders[0]);
  const main=routes[lead], paired=r.leaders.find(i=>i!==lead);
  const next=paired??r.monthGroup;
  const key=r.leaders.map(i=>GROUPS[i]+' '+r.counts[i]+'자리').join(' · ');
  const balance=r.support===3?'도움을 주는 단서가 세 곳에서 모두 보여요. 내가 해내는 일과 직원에게 넘길 수 있는 일을 나눠야 이 강점을 키울 수 있어요.':
    r.support===0?'겉으로 밀어붙이는 만큼 버틸 여력이 있는지는 따로 확인해야 해요. 일을 한 건 더 받기 전에 비워 둘 시간과 돈을 먼저 정하세요.':
    '도움을 주는 단서와 힘을 쓰는 일이 섞여 있어요. 잘 팔린다는 이유로 두 번째 일을 맡기 전에 첫 건을 끝내고 남은 시간을 보세요.';
  const hiddenWealth=r.hidden.filter(b=>b.stems.some(t=>t.group===2)).map(b=>b.position);
  const wealth=r.counts[2]?'겉에 나타난 재성은 '+r.counts[2]+'자리예요. 매출이 눈에 보이는 시점과 실제로 내 몫이 되는 시점을 나눠 보세요.':
    hiddenWealth.length?'겉에 재성이 없어도 '+hiddenWealth.join('·')+'의 지장간에 재성이 있어요. 이미 가진 기술을 어떤 단위로 청구할지 살펴보세요.':
    '이번 명식에서 재성이 보이지 않는다고 수입이 없다는 뜻은 아니에요. 일의 결과를 단가와 지급일로 바꾸는 절차를 따로 정해 보세요.';
  const block=rhythm.cycle?.blocks[rhythm.cycle.index];
  const y=rhythm.years[0];
  const timing=(block?'현재 '+block.ganjiKo+' 대운의 천간은 '+block.star+', ':'')+y.year+'년 '+y.name+' 세운은 천간 '+y.star+'·지지 본기 '+y.branchStar+'입니다. '+y.tip;
  return {
    title:day+' 일주 · '+main.title,
    basis:key+' / 월지 본기 '+r.monthStar+' / 일지 본기 '+seat,
    story:dayLens[c.dGan]+' 실력이 드러나는지 떠올려 보세요. '+main.value,
    bridge:next===lead?'월지의 본기와 가장 자주 나타난 십성의 계열이 같아요. 익숙한 방식으로 맡은 일만 늘어나는지 살펴보세요.':
      (paired!==undefined?'같은 비중으로 나타난 ':'태어난 달의 중심인 ')+GROUPS[next]+'도 함께 읽으면 ‘'+routes[next].title+'’까지 필요해요.',
    month:monthLens[r.monthStar], seat:monthLens[seat], balance, wealth, timing,
    transition:block ? '대운과 올해의 세운 · '+timingCheck(block.star,y.star) :
      '올해와 다음 입춘 이후 · '+timingCheck(y.star,rhythm.years[1].star),
    evidence:r.evidence,
    role:'직장에 다니고 있다면 퇴사 전에, 이미 사업 중이라면 고정비를 늘리기 전에 ‘'+main.shift+'’부터 확인해 보세요. '+main.job+'처럼 작은 계약으로 검증할 수 있는 분야가 한 가지 예예요.',
    leak:main.leak, partner:main.partner, test:main.test, money:main.money, terms:main.terms, trial:main.trial,
  };
}
export type OwnerStory=ReturnType<typeof ownerStory>;

export function storyCards(s:OwnerStory):Record<string,string> {
  return {
    器: storyBlock(s.title,s.story,s.bridge,s.basis),
    核: storyBlock('겉으로 드러난 기질과 실제 여력',s.evidence,s.balance,s.timing),
    財: storyBlock('돈은 어디에서 새기 쉬울까요?',s.wealth,'먼저 볼 것은 '+s.leak+'입니다.','가상 거래 예시 · '+s.money),
    方: storyBlock('직장과 독립 사이, 무엇을 시험할까요?',s.role,s.transition,s.test,'지금 답해 볼 질문 · '+s.month),
    決: storyBlock('이렇게 먼저 물어보세요',s.terms,'태어난 날의 지지 안에서 중심이 되는 기운을 거래에 대입한 질문이에요. '+s.seat),
    人: storyBlock('동업 전에 맞춰 볼 한 가지','주의할 상대의 행동 · '+s.partner+'.',s.trial),
  };
}
// 고정 문안과 계산한 명식 값만 사용한다. 사용자 자유 입력은 받지 않는다.
export function storyBlock(title:string,...lines:string[]) {
  const escape=(v:string)=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return '<div class="interpretation-cards"><div class="interpretation-card"><h3>'+escape(title)+'</h3>'+lines.filter(Boolean).map(l=>'<p>'+escape(l)+'</p>').join('')+'</div></div>';
}
