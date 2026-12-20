import 'server-only';
import {CLIENTS} from './clients';
import {EL,GAN,relation,yearGanji,type Chart,type Seun} from './engine';
import {stemStar} from './ilgan';
import {josa} from './josa';
import {GAN_KO,ZHI_KO,type Star} from './siksin';

type Relation=ReturnType<typeof relation>;
type Match={
  owner:Chart; client:Chart; rel:Relation; base:number; score:number; seun?:Seun;
};
type Case={
  group:string;
  headline:string;
  subject:string;
  answer:string;
  meaning:string;
  question:string;
  situation:string;
  cost:string;
  evidence:string;
  ask:string;
  decision:string;
};

// 설립일의 일간을 대표 일간과 견준다. 실제 공고나 기관의 심사 관행으로 해석하지 않는다.
const cases:Record<Relation,Case>={
  in:{
    group:'인성',
    headline:'견적을 내기 전에 도면의 수정일을 보세요',
    subject:'같은 이름의 도면이 두 장이라면',
    answer:'견적의 근거로 삼은 도면에 <b>파일명과 수정일</b>을 함께 적어 두세요. 공고가 정정됐을 때 바뀐 수량을 찾기 쉬워요.',
    meaning:'인성은 나를 뒷받침하는 자료와 기록으로 읽습니다. 이미 익숙한 양식일수록 어느 자료를 근거로 셈했는지가 중요해요.',
    question:'수정 도면과 수량표가 다르면 어느 쪽으로 견적을 낼까요?',
    situation:'설치 장소가 처음 도면에는 12곳이었는데, 수정 도면에는 15곳으로 표시됐다고 해 볼게요. 함께 올라온 수량표에는 여전히 12곳만 적혀 있습니다.',
    cost:'한 곳에 드는 자재비와 인건비가 20만 원이라면 12곳은 240만 원, 15곳은 300만 원입니다. 파일 하나에 따라 내부 원가가 60만 원 달라져요.',
    evidence:'공고 번호와 정정 차수, 수정 도면의 쪽수, 수량표의 해당 항목을 한 줄에 모으세요. 이전 파일도 구별해 두면 어느 시점에 세 곳이 늘었는지 설명할 수 있습니다.',
    ask:'수정 도면에는 설치 장소가 15곳, 수량표에는 12곳으로 표시돼 있습니다. 견적에 반영할 수량과 기준 자료를 알려 주시겠습니까?',
    decision:'파일을 나중에 올렸다는 이유만으로 수량까지 확정하지 마세요. 공식 답변에서 세 곳을 추가한다면 그곳까지 가는 운반비도 다시 계산해 보세요.',
  },
  jae:{
    group:'재성',
    headline:'한 번에 보낼지, 나눠 보낼지 먼저 보세요',
    subject:'같은 수량에 달라지는 운반비',
    answer:'수량이 같아도 배송 횟수에 따라 남는 돈이 달라집니다. 물품 단가를 정하기 전에 <b>한 번에 몇 개씩 어디로 보낼지</b>부터 확인하세요.',
    meaning:'재성은 내가 관리할 돈과 자원을 뜻해요. 거래 총액에서 눈에 잘 띄지 않는 비용을 빼 보아야 실제로 남는 몫이 보입니다.',
    question:'100개를 네 번에 나눠 보내면 한 개당 비용은 얼마나 더 들까요?',
    situation:'물품 100개의 납품 장소는 한 곳입니다. 한꺼번에 받는다는 말은 없고, 요청이 있을 때마다 보내 달라는 조건이 있다고 해 볼게요.',
    cost:'차량 한 대를 한 번 부를 때마다 8만 원이 든다면 한 번에 전부 보낼 때는 8만 원, 25개씩 네 번 보내면 32만 원입니다. 차액 24만 원을 100개로 나누면 한 개당 2,400원이 더 들어요.',
    evidence:'납품 일정표에서 회당 수량을, 계약 조건에서 운반비가 단가에 포함되는지 확인하세요. 납품할 때마다 검수도 따로 받는다면 대금 청구 날짜도 나눠 적어 보세요.',
    ask:'총 100개의 예상 납품 횟수와 회당 수량을 알 수 있을까요? 분할 배송에 드는 운반비도 물품 단가에 포함하는지 확인 부탁드립니다.',
    decision:'네 번은 비교를 위해 정한 횟수예요. 실제 횟수가 정해지지 않았다면 한 번 더 다녀올 때마다 줄어드는 금액까지 적고, 감당할 수 있는 범위를 정해 두세요.',
  },
  bi:{
    group:'비겁',
    headline:'함께한 실적에서 우리 몫을 구분해 보세요',
    subject:'공동으로 끝낸 일의 실적 증명',
    answer:'여럿이 맡았던 일을 실적으로 낸다면 <b>전체 계약액과 우리 회사가 수행한 금액</b>을 나란히 적어 보세요. 두 금액 중 무엇을 증명해야 하는지부터 확인할 수 있어요.',
    meaning:'비겁은 같은 자리에 선 동료와 각자의 몫을 뜻합니다. 함께 이룬 일에서 대표님 회사가 직접 해낸 부분을 구별해 읽는 이유예요.',
    question:'1억 원짜리 공동 실적으로 5천만 원 요건을 채울 수 있을까요?',
    situation:'공고에 한 건당 5천만 원 이상의 실적이 필요하다고 가정할게요. 예전에 두 회사가 함께 마친 계약은 1억 원이고, 그중 우리 회사 지분은 40%였습니다.',
    cost:'총액에 지분율을 곱하면 4천만 원입니다. 총액으로 보면 요건을 넘지만 지분액만 보면 1천만 원이 모자라요. 지분액과 실제 수행액도 서로 다를 수 있습니다.',
    evidence:'공동수급협정서에서 지분율을, 실적증명서에서 우리 회사의 공종과 수행액을 찾으세요. 공고가 정한 실적 인정 방식에 맞는 금액을 어느 서류로 증명할 수 있는지 보세요.',
    ask:'공동수급 실적은 전체 계약액, 지분에 따른 금액, 실제 수행액 중 어떤 금액으로 판단하나요? 인정에 필요한 증빙도 알려 주시겠습니까?',
    decision:'지분에 따른 금액만 인정한다는 답을 받았다면 이 사례의 실적 한 건으로는 부족합니다. 여러 건을 합산하기 전에 공고에 ‘단일 계약’이라는 제한이 있는지 확인하세요.',
  },
  sik:{
    group:'식상',
    headline:'납품 뒤 사용자 교육도 견적에 담아 보세요',
    subject:'제품을 넘긴 뒤에 남는 일',
    answer:'사용법을 알려 주는 일까지 맡는다면 <b>교육 장소와 횟수</b>를 먼저 물어보세요. 한 자리에서 끝낼 일인지 여러 곳을 방문할 일인지에 따라 들이는 품이 달라집니다.',
    meaning:'식상은 내 솜씨를 밖으로 드러내고 설명하는 힘입니다. 손에 익어 쉽게 해 주는 설명에도 시간이 든다는 점을 살펴볼 조합이에요.',
    question:'교육 한 번으로 끝날 줄 알았는데 세 곳에 가야 한다면 얼마를 더 잡을까요?',
    situation:'장비를 세 시설에 설치하는 조건에 ‘사용자 교육 포함’이라고만 적혀 있다고 해 볼게요. 세 곳의 담당자를 한 번에 모을지, 시설마다 방문할지는 정해지지 않았습니다.',
    cost:'강사 한 명이 두 시간씩 교육하고 한 시간의 내부 인건비를 4만 원으로 잡으면 한 번은 8만 원, 세 번은 24만 원이에요. 차액 16만 원에는 이동 시간과 교통비가 빠져 있습니다.',
    evidence:'과업지시서에서 교육 대상과 횟수를 찾고, 완료 보고서 양식에 시설별 참석 명단이나 교육 사진이 필요한지 살펴보세요. 필요한 증빙에 따라 준비할 일도 달라집니다.',
    ask:'세 시설의 담당자를 모아 한 번에 교육해도 될까요? 시설별 방문이 필요하다면 회당 교육 시간과 완료 증빙을 알려 주시겠습니까?',
    decision:'시설별 교육이 필요하다면 장비를 설치하는 날 교육도 함께 할 수 있는지 보세요. 따로 방문해야 한다면 교육비와 별개로 추가 이동 시간을 잡아 두세요.',
  },
  gwan:{
    group:'관성',
    headline:'납품일과 검사일을 구분해 보세요',
    subject:'설치한 날과 검사를 마친 날',
    answer:'납품 조건에서 <b>기한 안에 끝내야 할 마지막 일</b>을 찾아보세요. 검사까지 마쳐야 한다면 설치팀을 보낼 날을 더 앞당겨야 할 수 있어요.',
    meaning:'관성은 지켜야 할 기준과 책임으로 읽습니다. 이 관계에서는 내가 끝낼 수 있는 일과 다른 사람의 확인을 기다려야 하는 일을 나눠 보는 것이 핵심이에요.',
    question:'3월에 설치하고 4월에 검사받으면 3월 말 기한을 지킨 걸까요?',
    situation:'공고에는 ‘3월 31일까지 납품’이라고 적혀 있다고 가정할게요. 설치는 3월 28일에 끝낼 수 있지만, 현장에서 함께 검사할 수 있는 날은 4월 2일입니다.',
    cost:'검사 때 설치팀이 다시 가야 하면 비용도 달라져요. 두 사람이 각 세 시간씩 일하고 시간당 인건비가 3만 원이라면 한 번 더 방문할 때 18만 원이 듭니다. 교통비는 별도예요.',
    evidence:'납품 조건의 기한과 검사 절차를 나란히 보세요. 설치 완료 확인서, 검사 요청서, 검사 결과서에 찍히는 날짜가 각각 무엇을 증명하는지 구분해 두세요.',
    ask:'3월 31일까지 설치를 마치고 검사를 요청하면 기한을 지킨 것으로 보나요? 그날까지 검사도 끝나야 한다면 사전에 어떤 절차로 일정을 잡아야 할까요?',
    decision:'검사까지 끝나야 한다면 4월 2일 일정으로는 맞추기 어렵습니다. 기한 안에 검사가 가능한지부터 확인하세요. 검사 요청일이 기준이라면 요청이 접수된 날짜를 남길 방법을 챙기세요.',
  },
};

const element=['목','화','토','금','수'];
const natural=['나무','불','흙','쇠','물'];
const generate=['나무가 불을 살리는','불이 타고 남은 재가 흙을 이루는','흙에서 쇠가 나는','찬 쇠에 물이 맺히는','물이 나무를 키우는'];
const control=['나무가 흙을 가르는','불이 쇠를 녹이는','흙이 물을 막는','쇠가 나무를 다듬는','물이 불을 다스리는'];
function relationText(m:Match) {
  const a=m.owner.dayMasterEl,b=m.client.dayMasterEl;
  switch(m.rel) {
    case 'bi':return '양쪽 모두 '+natural[a]+' 기운을 지닌';
    case 'in':return generate[b]+' ‘'+element[b]+'생'+element[a]+'’의';
    case 'sik':return generate[a]+' ‘'+element[a]+'생'+element[b]+'’의';
    case 'jae':return control[a]+' ‘'+element[a]+'극'+element[b]+'’의';
    case 'gwan':return control[b]+' ‘'+element[b]+'극'+element[a]+'’의';
  }
}

const annual:Record<Star,string>={
  비견:'내 몫을 스스로 결정하는 힘이에요. 현장에서 바로 정할 수 있는 일과 회사의 승인을 거칠 일을 나눠 보세요.',
  겁재:'여럿이 함께 일하며 나누는 몫을 뜻합니다. 비용을 나누기 전에 어느 쪽이 먼저 지출하는지 따져 보세요.',
  식신:'같은 일을 꾸준히 해내는 솜씨예요. 현장이 바뀌어도 첫 현장과 같은 시간 안에 마칠 수 있는지 보세요.',
  상관:'불편한 절차를 고치는 기운입니다. 방법을 바꿔도 되는 부분과 규격대로 지켜야 하는 부분을 구별하세요.',
  편재:'새 판로에서 만나는 기회를 뜻합니다. 처음 거래하는 곳이라면 첫 입금 전까지 회사가 마련할 돈을 세어 보세요.',
  정재:'정해진 때에 받을 대가를 뜻해요. 한 번에 청구할 수 있는 일과 나눠서 청구할 일을 구분해 보세요.',
  편관:'어려운 책임을 감당하는 힘입니다. 일정이 밀렸을 때 내 쪽에서 당길 수 있는 공정이 남아 있는지 살펴보세요.',
  정관:'명확한 기준을 세우는 기운이에요. 제출 직전에 다른 사람이 같은 문구를 읽어도 기한과 금액을 똑같이 이해하는지 확인하세요.',
  편인:'남들이 놓친 원인을 찾는 힘입니다. 견적에 예외로 둔 항목이 실제 현장에서는 자주 생기는 일인지 물어보세요.',
  정인:'기록으로 쌓은 신뢰를 뜻합니다. 이전 거래에서 한 번에 인정받은 증명서라도 이번 공고가 요구하는 발급일과 양식에 맞는지 보세요.',
};

const day=(c:Chart)=>GAN_KO[c.dGan]+ZHI_KO[c.dZhi];
const stem=(c:Chart)=>GAN_KO[c.dGan]+element[c.dayMasterEl]+'('+GAN[c.dGan]+EL[c.dayMasterEl]+')';

function years(m:Match) {
  if(!m.seun)return '';
  const {year}=m.seun;
  const from=year===2100?year-1:year;
  const line=(y:number)=>{
    const {g,z}=yearGanji(y);
    const star=stemStar(m.owner.dGan,g);
    return `<p><b>${y}년(${GAN_KO[g]}${ZHI_KO[z]})의 ${star}</b>${josa(star,'은')} ${annual[star]}</p>`;
  };
  return `<h3>해가 바뀌면 무엇을 다시 볼까요?</h3>`+
    `<p class="cyear">두 날짜로 본 기본 궁합은 ${m.base}점입니다. 여기에 대표님 사주와 ${year}년의 관계인 세운을 반영하면 ${m.score}점이에요.</p>`+
    line(from)+line(from+1);
}

export function baljuHero(m:Match) {
  const item=cases[m.rel];
  return {score:0,big:String(m.score),unit:'점',label:'발주처 궁합',headline:item.headline,
    sub:'대표님 '+day(m.owner)+' 일주 · 설립일 '+day(m.client)+' 일주',up:m.score>=60};
}

export function baljuSection(m:Match,label:string|undefined,premium:boolean) {
  const item=cases[m.rel];
  const sector=CLIENTS.find(x=>x.name===label)?.cat;
  const star=stemStar(m.owner.dGan,m.client.dGan);
  const basis=`대표님이 태어난 날의 중심 글자는 ${stem(m.owner)}, 발주처 설립일의 중심 글자는 ${stem(m.client)}입니다. ${relationText(m)} 관계로, 대표님에게는 ${item.group} 중 <b>${star}</b>에 해당해요.`;
  const basic=`<p>${item.answer}</p><p>${basis}</p><p>${item.meaning}</p>`+
    `<p class="snote">궁합 점수는 두 날짜를 명리로 비교한 값이에요. 이 점수로 실제 심사 결과나 낙찰 확률을 알 수는 없습니다.</p>`;
  const paid=premium
    ? `<h3>가상 사례 · ${item.question}</h3><p>${item.situation}</p>`+
      `<section class="tkrow"><h3>${m.rel==='bi'?'실적 금액을 나눠 보면':'견적에서 달라지는 돈'}</h3><p>${item.cost}</p></section>`+
      `<section class="tkrow"><h3>확인할 서류</h3><p>${item.evidence}</p></section>`+
      `<section class="tkrow"><h3>공식 질의에 쓸 문장</h3><p>“${item.ask}”</p></section>`+
      `<p class="cwarn">${item.decision}</p>`+years(m)
    : `<p class="baljulock">${item.question} 상세 풀이에는 가상 사례의 계산 과정과 확인할 서류, 공식 질의에 쓸 문장을 담았어요.</p>`;
  return {
    mk:'處',tier:'free' as const,passLock:!premium,
    t:[label||'발주처',sector,item.subject].filter(Boolean).join(' · '),
    teaser:item.question,html:basic+paid,
  };
}
