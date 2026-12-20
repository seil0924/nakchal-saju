import 'server-only';
import type {Chart} from './engine';
import {element, type birthReading} from './owner-fortune';
import type {OwnerStage} from './owner-stage';
import type {OwnerCycle} from './owner-cycle';
import {HIDDEN_STEMS} from './saju-interpretation';
import {ILGAN} from './ilgan';
import {isWealth} from './timing-preview';
import {GAN_KO, ZHI_KO,judgeSiksin} from './siksin';
import {GAN,GAN_EL,ZHI} from './manse-core';
import {josa} from './josa';

type Reading = ReturnType<typeof birthReading>;
type StageCases = Record<Reading['group'], Record<OwnerStage,string>>;

// 표면 분포는 지지의 대표 오행으로 한 번만 센다. 지장간은 재물의 종류와 위치를 찾는 데만 쓴다.
function wealthPlace({r,wealth,il,seen,hidden}:Reading) {
  const intro=`${il.slug} 일간이 다루는 재물의 기운, 곧 재성은 ${wealth}입니다.`;
  if(!r.counts[2]) {
    const scope=r.hourKnown?'겉으로 보이는 여덟 글자':'생시를 뺀 여섯 글자';
    if(!hidden.length)return `${intro} ${scope}와 지지 속까지 살펴도 재성이 뚜렷하지 않아요. 이럴 때는 손님에게 당연한 듯 해 오던 일에 어떤 값이 숨어 있는지부터 짚습니다.`;
    const places=hidden.map(b=>b.position.replace('년지','연지')+' '+ZHI_KO[b.zhi]+'('+ZHI[b.zhi]+')');
    const names=[...new Set(hidden.flatMap(b=>b.stems.filter(s=>s.group===2).map(s=>ILGAN[s.gan].slug+'('+s.star+')')))];
    const where=places.length===2?places[0]+josa(places[0],'과')+' '+places[1]:places.join(', ');
    return `${intro} ${scope}에는 ${wealth}${josa(wealth,'이')} 없지만 ${where} 안에 ${names.join('·')}${josa(wealth,'이')} 숨어 있어요.`;
  }
  const visible=seen.map(s=>s.position.replace('년간','연간').replace('시간','시주의 윗글자')+' '+GAN_KO[s.gan]+'('+GAN[s.gan]+'·'+s.star+')');
  const inside=new Map<string,string[]>();
  for(const b of hidden){
    const location=`${b.position.replace('년지','연지')} ${ZHI_KO[b.zhi]}(${ZHI[b.zhi]})`;
    for(const s of b.stems.filter(s=>s.group===2)){
      const name=`${GAN_KO[s.gan]}(${s.star})`;
      inside.set(name,[...(inside.get(name)??[]),location]);
    }
  }
  const buried=[...inside].map(([name,places])=>places.join('·')+' 속 '+name);
  const sky=visible.length ? ' 위에 드러난 글자 중에서는 '+visible.join(', ')+josa(GAN_KO[seen.at(-1)!.gan],'이')+' 재성에 해당해요.' : '';
  const earth=buried.length ? ' 아래 글자 안에 든 기운까지 살피면 '+buried.join(', ')+(visible.length?'에서도':'에서')+' 재성을 찾을 수 있습니다.' : '';
  return intro+sky+earth;
}

function wealthKind({seen,hidden}:Reading) {
  const names=new Set([...seen,...hidden.flatMap(b=>b.stems.filter(s=>s.group===2))].map(s=>s.star));
  if (names.size===2) {
    const steady=seen.some(s=>s.star==='정재');
    const newSales=seen.some(s=>s.star==='편재');
    if (steady && !newSales) return '천간의 정재는 약속대로 거듭 들어오는 돈, 지지에 깃든 편재는 뜻밖에 열리는 판로로 읽어요. 단골 한 사람이 평소와 다른 부탁을 해 올 때가 흥미롭습니다. 다른 손님도 같은 값을 내고 부탁할 만하다면 그 한 건에서 새 상품이 나올 수 있어요.';
    if (newSales && !steady) return '천간의 편재는 새로운 거래를, 지지에 깃든 정재는 약속한 날에 거듭 받는 돈을 뜻해요. 처음 보는 손님이 큰 주문을 넣었을 때 그다음에 소량으로라도 다시 필요할 것을 물어보세요. 다음 달에 내 몫으로 돌아올 일은 거기서 보일 수 있습니다.';
    return '새로운 거래를 뜻하는 편재와 약속한 대가를 거듭 받는 정재가 함께 있습니다. 새 손님을 맞느라 단골을 돌려보낸 날에는 두 주문의 액수만으로 셈이 끝나지 않아요. 그 단골이 한 해에 몇 번이나 다시 오는지도 살펴야 합니다.';
  }
  if (names.has('정재')) return '정재는 서로 정한 몫을 약속한 날에 받는 돈입니다. “또 부탁드릴게요”라는 인사가 “다음 달에도 같은 값으로 부탁드려요”로 바뀌는 순간을 생각해 보세요. 그제야 손님이 돌아올 날과 내게 남을 돈을 함께 가늠할 수 있습니다.';
  if (names.has('편재')) return '편재는 예상 밖의 소개나 낯선 곳에서 물꼬가 트이는 거래로 읽습니다. 큰 주문 한 건이 끝나면 왜 하필 그때 나를 찾았는지 물어보세요. 그 이유를 알아야 비슷한 손님을 또 만날 곳이 보입니다.';
  return '값을 묻고 찾아오는 손님이 드물다면, 오히려 자주 듣는 부탁이 무엇인지 떠올려 볼 만합니다. 걸리는 시간과 받을 값을 미리 알려 드렸을 때도 부탁하는 일이 있으면 거기서 첫 수입의 단서를 얻을 수 있습니다.';
}

function earnings(c:Chart,{r,wealth}:Reading) {
  const [,made,paid]=r.counts;
  if(made && paid) {
    const output=element[(c.dayMasterEl+1)%5];
    const ratio=made>paid?'해 줄 수 있는 일이 돈을 받는 일보다 넓어지기 쉬운 모양입니다.'
      :made<paid?'여러 곳에서 손을 내밀 때 감당할 수 있는 일의 양부터 짚을 필요가 있습니다.'
      :'두 기운이 고르게 보입니다. 손님이 알아본 내 솜씨와 내가 공들인 부분이 같을 때 제값을 청하기도 한결 수월해요.';
    return `${element[c.dayMasterEl]}에서 솜씨를 뜻하는 ${output}${josa(output,'이')} 나오고, 다시 ${wealth}${josa(wealth,'을')} 낳습니다. 이 흐름을 식상생재라고 해요. 겉에 드러난 식상은 ${made}자리, 재성은 ${paid}자리예요. ${ratio}`;
  }
  if (made) return `솜씨를 드러내는 식상은 겉에 ${made}자리 보입니다. 내가 해 줄 수 있는 일은 손님 눈에 금방 띄어도, 그 일이 얼마짜리인지는 내가 입을 열기 전까지 모를 수 있어요.`;
  if (paid) return `겉에 드러난 재성은 ${paid}자리입니다. 내 솜씨를 내보이는 식상은 겉에 보이지 않으니 남이 만든 것 중에 쓰임을 알아보고 필요한 사람에게 연결해 줄 때의 대가도 눈여겨볼 만해요.`;
  return '겉에 드러난 자리에서는 솜씨를 뜻하는 식상도 찾기 어렵습니다. 나를 신뢰하는 사람이 어떤 말로 손님을 소개하는지 들어 보세요. 너무 익숙해서 내세울 생각조차 못 했던 능력을 발견할 수 있어요.';
}

function proceeds(c:Chart,{r}:Reading) {
  const [,made,paid]=r.counts;
  if(!paid || !made) return '';
  const {adjacent,bothStem}=judgeSiksin(c);
  if(bothStem) {
    const work=r.visible.find(s=>s.group===1)!;
    const sale=r.visible.find(s=>s.group===2)!;
    const label=(s:typeof work)=>s.position.replace('년간','연간').replace('시간','시주 윗글자')+'의 '+s.star;
    const task=work.star==='식신' ? '꾸준히 같은 솜씨를 보인 일' : '상대가 불편해하던 방식을 바꿔 준 일';
    const repeat=sale.star==='정재' ? '정해진 값에 다시 맡기기 쉬워집니다' : '손님이 다른 분에게도 소개하기 쉬워집니다';
    return `천간에는 ${label(work)}${josa(work.star,'과')} ${label(sale)}${josa(sale.star,'이')} 함께 드러납니다. ${task}에 이름을 붙여 두면 ${repeat}.`;
  }
  if(adjacent) return '식상과 재성이 같은 기둥이나 바로 옆 기둥에 있어요. 손님이 달라진 점을 알아보는 자리에서 다음에도 얼마에 맡길 수 있는지 바로 이야기해 볼 만합니다.';
  return '식상과 재성이 서로 떨어진 기둥에 있어요. 솜씨를 알아본 사람과 실제로 돈을 내는 사람이 다르다면, 두 사람 모두에게 일이 어떻게 달라졌는지 보여 줄 방법을 찾아보세요.';
}

const cash:StageCases = {
  비겁:{
    starting:'가령 둘이 100만 원짜리 일을 맡고 내가 20만 원을 먼저 냈다고 해 볼게요. 매출을 반씩 받으면 내게는 30만 원, 상대에게는 50만 원이 남아요. 공동 비용 20만 원을 나에게 먼저 돌려주고 남은 80만 원을 나누면 각자 40만 원입니다. 둘이 말한 ‘반반’이 어느 쪽이었나요?',
    running:'가령 두 사람이 매번 같은 몫을 받는데 한쪽만 매주 두 시간씩 손님 연락을 맡는다면 네 주 만에 여덟 시간 차이가 납니다. 다음 달에 연락을 서로 바꿔 맡아도 일이 잘 풀리면 역할을 돌리고, 한 사람에게 계속 맡겨야 한다면 그 수고까지 정산에 넣을 수 있어요.',
  },
  식상:{
    starting:'가령 첫 수업 준비에 세 시간, 가르치는 데 두 시간이 든다고 해 볼게요. 같은 교안으로 한 번 더 열면 두 번에 일곱 시간이고, 매번 새로 준비하면 열 시간입니다. 첫 수업을 끝낸 뒤 그대로 다시 쓸 수 있는 게 얼마인지부터 봐야 두 번째 수업료를 정할 수 있어요.',
    running:'가령 단골 열 명에게 주문할 때마다 30분씩 따로 설명하면 다섯 시간이 듭니다. 한 시간 들여 공통 질문에 대한 안내문을 만들고 한 사람당 10분 더 설명한다면 모두 두 시간 40분이 걸려요. 두 시간 20분을 아낀 셈입니다. 다만 그 30분의 대화 때문에 다시 오는 손님이라면 지켜야 할 시간입니다.',
  },
  재성:{
    starting:'가령 열 개를 1만 원씩 사거나 서른 개를 8천 원씩 살 수 있습니다. 지금 열 개만 팔리면 큰 주문 쪽에서는 16만 원어치가 아직 물건으로 남아요. 개당 2천 원을 아끼려는 마음이 들 때, 그 스무 개가 다 나가기 전에 또 낼 돈이 있는지 살펴보세요.',
    running:'가령 주문이 늘어 이번 달에 먼저 낼 돈이 150만 원에서 300만 원이 됐다고 해 볼게요. 대금은 다음 달 말에 들어옵니다. 이익이 커질 거래도 당장 150만 원을 더 마련해야 해요. 대금을 나눠 받을 수 있다면 한 번에 큰돈을 받는 조건과 날짜별로 비교해 볼 만합니다.',
  },
  관성:{
    starting:'가령 월 30만 원에 네 번 살펴 주기로 했다면 한 번에 7만 5천 원입니다. 매번 한 차례씩 더 찾아가게 되면 방문 한 번에 돌아오는 금액은 3만 7,500원으로 줄어요. 아직 이동비도 빼기 전이지요. 첫 달에 몇 번을 다녀오는지 봐야 다음 달에도 이 약속을 지킬 수 있을지 압니다.',
    running:'가령 매달 50만 원을 받는 거래처 두 곳이 있어요. 한 곳은 평일 네 번, 다른 곳은 주말을 포함해 여섯 번을 찾습니다. 뒤쪽 두 번이 가장 바쁜 시간이라면 같은 돈을 받으면서 다른 손님까지 놓칠 수 있어요. 다음 달에 예약 시간을 옮겨도 해결이 될지 먼저 물어볼 만합니다.',
  },
  인성:{
    starting:'가령 한 사람의 질문을 풀어 주는 데 자료비가 3만 원 들고 만난 자리에서 5만 원을 받았다면 다른 비용을 빼기 전 2만 원입니다. 다음에도 그 자료를 쓸 수 있을까요? 처음 한 번 사면 되는 자료와 손님마다 새로 살 자료를 나눠야 첫 상담의 값을 가늠할 수 있어요.',
    running:'앞서 이야기한 점검을 예로 들어 볼게요. 반나절을 들여 점검료로 5만 원을 받고 교통비로 1만 원을 쓰면 다른 비용을 빼기 전 4만 원이 남아요. 이동까지 네 시간이라면 한 시간에 1만 원꼴이지요. 전화로도 알 수 있는 내용은 미리 듣고, 직접 봐야만 답할 수 있을 때 찾아가면 대표님도 손님도 그 돈이 어디에 쓰였는지 납득할 수 있어요.',
  },
};

// 원국에서 어디에 있던 글자가 해당 세운의 천간·지지 본기로 돌아오는지 확인한다.
// 신(辛)과 신(申)처럼 소리만 같은 글자는 각각 천간과 지지 표에서 구별한다.
function wealthReturn({hidden,seen}:Reading,point?:OwnerCycle['years'][number]) {
  if(!point)return '';
  const {year,star,branchStar,name}=point;
  const branch=ZHI_KO.findIndex(z=>z===name[1]);
  const letters=[
    {gan:GAN_KO.findIndex(g=>g===name[0]),star,place:'첫 글자'},
    {gan:HIDDEN_STEMS[branch].at(-1)!,star:branchStar,place:`아래 글자 ${name[1]}(${ZHI[branch]})의 중심`},
  ];
  const again=letters.find(s=>isWealth(s.star) && hidden.some(b=>b.stems.some(v=>v.gan===s.gan)));
  const echo=again??letters.find(s=>isWealth(s.star) && seen.some(v=>v.gan===s.gan));
  if(!echo)return '';
  const origin=again?'원국의 지지에 있던':'원국의 천간에 있던';
  const stem=ILGAN[echo.gan].slug;
  const same=`${origin} ${stem}${josa(stem,'이')} ${year}년(${name})에는 ${echo.place}에 놓입니다.`;
  if(isWealth(star) && isWealth(branchStar)) {
    return same+(star===branchStar
      ? ` 이 해의 위아래 두 글자에서 모두 ${star}가 보입니다. ${star==='정재'?'단골에게 거듭 받는 돈과 매번 들이는 수고를 함께 견줘 볼 때예요.':'새 손님이 늘어날 때 그만큼 먼저 들어가는 돈을 살펴볼 때예요.'}`
      : ' 이 해를 따로 짚는 까닭은 편재와 정재가 한 해에 만나기 때문이에요. 처음 한 번 받을 돈과 그 뒤에 거듭 들어올 돈을 구분해 보면 어느 손님과 오래 갈지 보입니다.');
  }
  return same+(echo.star==='정재'
    ? ' 정재가 다시 보이는 이 해에는 한 번씩 들어오던 부탁이 꾸준한 수입으로 이어질지 살펴볼 만해요.'
    : ' 편재가 다시 보이는 이 해에는 새로 만난 손님을 통해 어디까지 거래가 넓어질지 눈여겨볼 만해요.');
}

export function moneyChapter(c:Chart,reading:Reading,stage?:OwnerStage,point?:OwnerCycle['years'][number]) {
  const start=stage==='starting';
  return {
    label:'금전운', title:start?'첫 주문에서 내 몫을 셈하는 법':'통장에 찍힌 돈에서 내 몫을 찾는 법',
    paragraphs:[wealthPlace(reading),earnings(c,reading),proceeds(c,reading),wealthKind(reading),
      cash[reading.group][stage??'running'],wealthReturn(reading,point)].filter(Boolean),
  };
}

function tucked({r}:Reading, group:number) {
  return r.hidden.flatMap(b=>b.stems.filter(s=>s.group===group).map(s=>{
    const where=b.position.replace('년지','연지');
    return `${where} ${ZHI_KO[b.zhi]}(${ZHI[b.zhi]}) 속 ${GAN_KO[s.gan]}(${s.star})`;
  })).join(', ');
}
function accountability(reading:Reading) {
  const {r,il}=reading;
  const authority=tucked(reading,3);
  const ink=tucked(reading,4);
  const terms=element[(GAN_EL[il.idx]+3)%5];
  const intro=`${il.slug} 일간에 약속과 책임을 뜻하는 관성은 ${terms}입니다. `;
  const weight=r.counts[3]
    ? `겉에 ${r.counts[3]}자리 드러나요. 내 이름으로 한 번 받아들인 일은 사정이 달라져도 물리기 어려울 수 있어요.`
    : authority
      ? `겉에는 없어도 지지에 숨은 글자인 지장간을 살피면 ${authority}에서 찾을 수 있어요. 가볍게 시작한 일도 상대와 정이 들면 내 책임처럼 느낄 수 있습니다.`
      : '이번에 본 글자에서는 관성이 뚜렷하지 않습니다. 일단 해 보고 그때그때 의논하는 쪽이 편하다면 서로 다르게 기억할 대목을 먼저 살펴야 해요.';
  const paper=r.counts[4]
    ? `문서와 기록에 빗대는 인성은 겉에 ${r.counts[4]}자리 있습니다. 만나서 합의한 것과 돌아와서 받은 글이 다를 때는 어색해도 글을 먼저 바로잡아 두는 편이 마음을 덜 씁니다.`
    : ink
      ? `문서로 일을 남기는 인성은 ${ink}에서만 보입니다. 일이 익숙해진 다음에 적으려 하면 처음에 손님이 무슨 말을 했는지 놓치기 쉬워요.`
      : '문서에 빗대는 인성은 이번에 살핀 글자에서 잘 보이지 않아요. 짧은 통화라면 끊자마자 누가 언제 무엇을 해 주기로 했는지 상대에게 한 줄 남겨 보세요.';
  return [intro+weight,paper];
}

type PromiseCase = {title:string; starting:string; running:string; words:string; after:string};
const promise:Record<Reading['group'],PromiseCase> = {
  비겁:{
    title:'담당자가 바뀌어도 남는 약속',
    starting:'둘이 첫 수업을 열기로 하고 한 사람이 지인들에게 할인을 약속하면, 손님이 오기 전부터 받을 돈이 달라집니다. 시작할 때 함께 정할 건 값을 바꿀 수 있는 사람입니다.',
    running:'오래 거래한 곳의 담당자가 바뀝니다. 전임자는 늘 전화로 일정을 바꿔 줬는데 새 담당자는 처음 듣는 얘기라고 해요. 누구 말이 맞는지 따지기 전에 다음 변경부터 어느 창구로 받을지 정해 보세요.',
    words:'“날짜나 금액을 바꿔야 할 때 두 분 중 어느 분의 확인을 받고 안내할까요?”',
    after:'연락할 사람이 자리를 비우는 날도 있지요. 그날 바로 정할 수 있는 항목과 답을 기다릴 항목을 나눠 두면 일이 덜 꼬입니다.',
  },
  식상:{
    title:'내 실수를 고칠 때와 손님의 뜻이 바뀔 때',
    starting:'첫 손님에게 보낸 안내문에 내가 날짜를 잘못 썼다면 당연히 바로잡아야겠지요. 손님이 날짜와 장소를 모두 옮기면서 안내문도 새로 부탁한다면 같은 ‘고침’이라도 사정이 달라집니다.',
    running:'지난 계약에서 고쳐 달라는 연락이 잦았다면 두 건만 꺼내 보세요. 약속한 대로 되지 않아 다시 한 건과, 약속한 대로 했지만 손님이 써 보니 다른 게 필요했던 건을 하나씩 고릅니다.',
    words:'“처음 정한 내용과 다른 부분은 제가 바로잡겠습니다. 새로 원하시는 부분은 들어갈 시간과 금액을 먼저 알려 드려도 될까요?”',
    after:'처음부터 설명이 모자랐다면 손님도 선택하기 어려웠을 거예요. 그때는 비용 이야기 전에 다음 손님에게 무엇을 보여 줘야 오해를 줄일 수 있을지 찾는 편이 낫습니다.',
  },
  재성:{
    title:'큰 주문에서 빠뜨리기 쉬운 날짜',
    starting:'첫 단체 주문을 믿고 미리 자리를 비워 뒀는데 하루 전에 인원이 줄었다고 해 볼게요. 언제까지 몇 명이 오는지 확정해 줄 수 있는지 알아야 다른 예약도 제대로 받습니다.',
    running:'지난번에는 열 명이 매주 오겠다고 해서 자리를 비워 뒀는데 실제로는 세 명씩 왔다면, 다음 거래에서는 할인 폭보다 인원을 확정하는 시점부터 꺼내 볼 만합니다.',
    words:'“제가 이만큼을 미리 준비하려면 언제까지 최종 수량이나 인원을 알려 주실 수 있을까요?”',
    after:'수량을 장담할 수 없는 사정이라면 처음부터 확실한 몫만 따로 정하고 나머지는 자리가 남을 때 받는 쪽도 함께 비교하세요.',
  },
  관성:{
    title:'일이 끝난 뒤에도 오는 전화',
    starting:'가게 운영을 돕는 일을 처음 맡는다고 해 볼게요. ‘문제가 생기면 바로 연락 주세요’라는 말은 한밤중에도 와 주겠다는 약속처럼 들릴 수 있습니다.',
    running:'저녁에 받은 전화를 한 번 처리해 줬더니 다음 달 내내 같은 시간에 연락이 옵니다. 새 계약을 논의할 때는 그 가운데 정말 아침까지 기다릴 수 없었던 일이 몇 건이었는지 꺼내 보세요.',
    words:'“연락을 받고 바로 확인해야 할 일과 다음 영업일에 처리해도 되는 일을 같이 정할까요?”',
    after:'급한 일이 드물어도 그 한 번의 피해가 크다면 평소 연락 방법과 비상시에 쓸 방법을 따로 정해 두는 편이 서로 안심됩니다.',
  },
  인성:{
    title:'한 번 설명한 뒤에 어디까지 도울까요?',
    starting:'첫 상담이 끝난 뒤 상대가 “우리 직원에게도 설명 한번 해 주실래요?”라고 물으면 반가울 수 있어요. 직원들이 각자 다른 사정을 가져오면 어느새 여러 번의 개별 상담이 됩니다.',
    running:'자료 한 장을 건넸는데 달마다 새로운 담당자가 사용법을 물어온다면, 다음 계약에는 자료를 받을 사람과 설명을 들을 사람을 구분해 두는 게 좋습니다.',
    words:'“같은 내용을 한 번 더 설명하면 될까요? 각자 하시는 일까지 따로 살펴야 한다면 시간을 더 잡아 볼게요.”',
    after:'처음 건넨 자료만으로는 사용이 어려웠다면 안내부터 보충하세요. 거기까지 해 본 다음에도 남는 질문이 다음에 따로 맡을 일의 단서입니다.',
  },
};

export function contractChapter(reading:Reading,stage?:OwnerStage) {
  const example=promise[reading.group];
  const [weight,record]=accountability(reading);
  return {label:'계약운',title:example.title,paragraphs:[weight,example[stage??'running'],example.words,example.after,record]};
}

const partners:Record<Reading['group'],{title:string;starting:string;running:string;words:string;test:string}>={
  비겁:{
    title:'의견이 갈려도 다음 날 함께 일할 사람',
    starting:'둘이 함께 손님을 모으고 싶다면 작은 행사 하나를 열기 전에 먼저 정원이 넘친 경우부터 이야기해 보세요. 서로 아는 사람 한 명씩을 더 들이겠다고 나서면 누가 멈출 수 있을까요?',
    running:'단골 둘이 마지막 한 자리를 두고 부탁합니다. 동업자가 자기 단골을 먼저 받았을 때도 공평하다고 느낄 기준이 있나요? 같은 일을 놓고 두 사람이 동시에 지시할 때 가장 곤란한 건 중간에 선 직원입니다.',
    words:'“우리 둘이 자리를 바꿔도 수긍할 수 있게, 오늘은 어떤 순서로 받을지 먼저 정해 두죠.”',
    test:'자기 사람에게 불리한 날에도 합의한 순서를 지키는 사람이 오래 갈 인연입니다. 두 사람 모두 아는 손님 앞에서 예외를 자주 만든다면 함께 받을 일부터 줄여 보세요.',
  },
  식상:{
    title:'내가 빠뜨린 수고까지 알아보는 사람',
    starting:'같이 일해 보고 싶은 사람에게 첫 손님이라고 생각하고 설명을 들어 달라고 해 보세요. 말로는 금방 해 줄 수 있다고 한 일을 실제로 옆에서 지켜보게 하는 겁니다.',
    running:'요즘 가장 품이 많이 드는 일 하나를 골라 동료와 하루만 역할을 바꿔 보세요. 나는 손님의 연락을 받고 상대는 그 부탁을 끝내는 쪽을 맡습니다.',
    words:'“제 설명만 들으면 금방 끝날 것 같았는데, 막상 해 보니 오래 걸린 게 뭐였어요?”',
    test:'수고가 많이 드는 대목을 콕 집고도 손님이 원하는 핵심을 살려 주는 사람이라면 좋은 짝입니다. 두 사람 모두 재미있는 쪽만 더 손보려 한다면 마감 약속은 따로 챙겨야 해요.',
  },
  재성:{
    title:'놓치기 아까운 제안 앞에서 갈리는 마음',
    starting:'한정된 비용으로 손님을 모아야 한다고 해 볼게요. 같이할 사람에게 첫 홍보비를 얼마까지 쓸지, 신청이 한 명도 없으면 둘째 날 무엇을 할지 따로 써 달라고 해 보세요.',
    running:'지난달 잘 팔린 상품을 다음 달에도 넉넉히 준비하자는 의견이 나옵니다. 동료에게 이번에는 오히려 덜 팔릴 이유를 한 가지 찾아 달라고 해 보세요.',
    words:'“우리가 잘못 짚었다는 걸 어떤 신호로 알 수 있을까요? 그때까지 얼마를 써도 될까요?”',
    test:'좋은 짝은 새 기회 앞에서 쓸 돈과 멈출 때를 같이 제안하는 사람입니다. 말리는 쪽도 다시 시도해 볼 조건을 내놓을 수 있어야 함께 움직일 수 있어요.',
  },
  관성:{
    title:'내가 모르는 실수까지 말해 줄 사람',
    starting:'첫 예약이 두 번 잡힌 상황을 가정해 보세요. 누구부터 연락할지, 상대가 불편을 호소하면 누가 어떤 대안을 제시할지 나눠 보는 겁니다.',
    running:'고객이 약속과 다르다며 바로잡아 달라고 연락한 날을 돌아보세요. 동료가 먼저 알고도 혼자 해결하려다 대표님이 늦게 알게 된 일은 없었나요?',
    words:'“문제를 알게 되면 먼저 누구에게 알리고, 어디까지 혼자 처리해도 괜찮을까요?”',
    test:'내가 곁에 없어도 실수를 일찍 알리고 수습할 수 있는 사람이 든든합니다. 작은 결정마다 대표님을 기다린다면 맡긴 사람에게 실제로 어떤 권한까지 줬는지 살펴보세요.',
  },
  인성:{
    title:'마지막 질문을 해 주는 사람',
    starting:'두 가지 창업 아이디어를 놓고 같이할 사람과 각각 손님 한 명을 만나 보세요. 돌아와서 어떤 이야기를 더 들으면 결정을 바꿀지 나눠 보는 겁니다.',
    running:'새 상품 회의에서 같은 질문이 세 번 나왔다면 곁에 있는 사람에게 그 답을 알았을 때 무엇을 다르게 할지 물어보세요. 답에 따라 방향이 바뀌는 질문만 남겨 봅니다.',
    words:'“오늘 아는 것만 가지고도 작게 해 볼 수 있는 일은 어디까지일까요?”',
    test:'대표님의 설명을 듣고 바로 손님에게 물어볼 말로 바꿔 주는 사람이 잘 맞습니다. 다만 안전이나 법적인 책임이 달린 문제라면 확인을 마칠 때까지 함께 기다릴 사람이어야 해요.',
  },
};

export function partnerChapter(reading:Reading,stage?:OwnerStage) {
  const {r,group}=reading;
  const p=partners[group];
  const peers=tucked(reading,0);
  const basis=r.counts[0] ? `나와 같은 오행에 속한 기운을 비겁이라 부릅니다. 일간 외에 ${r.counts[0]}자리 드러나요. `+
    (r.counts[0]>1?'힘을 합치려는 마음과 내 몫을 분명히 하려는 마음이 나란히 움직일 수 있어요.':'마음이 맞는 동료가 생기면 혼자서는 미뤘던 일에도 용기를 내기 쉬운 모습입니다.')
    : peers ? `동료나 경쟁자에 빗대는 비겁이 겉에는 보이지 않지만 ${peers}에서 찾을 수 있어요. 사람을 모으는 자리보다 일하면서 서로의 손발이 맞는 순간에 신뢰가 깊어질 수 있어요.`
    : '이번에 살핀 글자에는 동료를 뜻하는 비겁이 뚜렷하지 않아요. 내가 혼자 하는 편이 빠르다고 느끼는 일이라도 어디에서 다른 사람의 눈이 필요한지부터 살펴보세요.';
  return {label:'동업운',title:p.title,paragraphs:[basis,p[stage??'running'],p.words,p.test,
    '여기서는 대표님이 누구와 일할 때 편해지는지 살폈어요. 특정한 두 사람이 서로에게 어떤 영향을 주는지는 상대의 생년월일도 함께 놓고 읽어야 합니다.']};
}
