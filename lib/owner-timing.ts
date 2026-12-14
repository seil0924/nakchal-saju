import 'server-only';
import type {Chart} from './engine';
import type {OwnerCycle} from './owner-cycle';
import {stemStar} from './ilgan';
import {HIDDEN_STEMS} from './saju-interpretation';
import {ZHI_KO,type Star} from './siksin';
import {josa} from './josa';

const themes:Record<Star,[string,string,string]>={
  비견:['내 이름으로 서는 때','다른 사람의 이름 아래 하던 일에서 내 판단을 인정받고 싶은 마음이 커집니다. 단골이 회사보다 대표님을 먼저 찾는다면 독립할 힘이 어디에 있는지 보이기 시작해요.','내가 주도권을 가질 수 있어야 이익이 남습니다.'],
  겁재:['사람이 모이고 몫이 갈리는 때','혼자서는 못 만나던 손님을 동료를 통해 만날 수 있어요. 반면 같은 손님을 두고 어제의 동료가 오늘은 경쟁자가 되는 일도 이 기운으로 읽습니다.','함께 벌 기회가 늘어도 내 몫은 오히려 작아질 수 있습니다.'],
  식신:['한 번의 솜씨가 단골을 부르는 때','익숙한 일을 꾸준히 해 온 사람에게 힘이 실려요. 한 번 잘했다는 칭찬이 다시 찾는 주문으로 바뀐다면 일을 조금씩 넓혀 볼 만한 신호예요.','다시 주문할 이유가 분명한 일일수록 오래 남아요.'],
  상관:['익숙한 판을 바꾸는 때','해 오던 일의 빈틈이 눈에 들어옵니다. 새 상품을 처음 선보일 때는 매력으로 보이던 직설적인 말이 오래 거래한 사람에게는 불만으로 들릴 수도 있어요.','새 제안 하나로 거래의 방향이 달라질 여지가 큽니다.'],
  편재:['바깥에서 돈이 움직이는 때','낯선 거래처와 새 시장 쪽으로 시야가 넓어져요. 큰돈이 오갈 가능성에 눈이 먼저 가지만 내 손에 머무는 기간은 짧을 수 있습니다.','새 판로의 매력과 먼저 내놓아야 할 돈이 함께 커질 수 있어요.'],
  정재:['벌어 온 돈을 내 것으로 만드는 때','익숙한 거래처와의 재계약이나 정해진 날에 들어오는 수입에 힘이 실립니다. 크게 한 번 벌었을 때보다 꾸준히 남는 몫을 확인할 때 마음이 놓이는 흐름이에요.','돌아올 날짜가 분명한 돈에서 안정감을 얻기 쉽습니다.'],
  편관:['큰일을 맡고 시험받는 때','한 단계 높은 일을 맡아 실력을 증명할 기회와 부담이 함께 옵니다. 평소보다 무리해야만 지킬 수 있는 약속이라면 일이 커진 만큼 내 선택의 폭은 좁아질 수 있어요.','이름을 걸 만큼 중요한 일에 힘을 모을수록 유리합니다.'],
  정관:['신용이 자리가 되는 때','그동안 말없이 지킨 약속이 직함이나 정식 계약으로 돌아오는 흐름입니다. 오랜 소개로 가볍게 시작한 일도 어느 순간 대표님의 이름과 책임을 요구할 수 있어요.','서로의 권한과 의무가 분명한 관계에서 길이 열려요.'],
  편인:['남다른 눈이 값이 되는 때','남들이 지나친 문제를 혼자 깊이 파고들고 싶어져요. 여러 일을 동시에 넓히기보다 나만 풀어 본 어려운 문제로 이름을 알리는 데 어울립니다.','흔한 해답으로 풀리지 않는 일에서 차이가 드러나요.'],
  정인:['쌓아 온 실력이 인정을 받는 때','배운 것과 경력을 인정해 주는 사람에게 인연이 닿기 쉬운 흐름이에요. 직접 발로 뛸 때보다 누군가가 대표님을 믿고 소개해 줄 때 일이 더 멀리 갈 수 있습니다.','오래된 신뢰나 경력을 확인해 주는 문서가 힘을 발휘해요.'],
};
const money=(s:Star)=>s==='편재'||s==='정재';
const support=(s:Star)=>s==='편인'||s==='정인'||s==='비견'||s==='겁재';
const span=(b:OwnerCycle['years'][number])=>b.year+'년('+b.name+')';
export function readTiming(c:Chart,rhythm:OwnerCycle){
  const {cycle,years}=rhythm, [first]=years;
  const block=cycle?.blocks[cycle.index];
  const prev=cycle?.blocks[(cycle?.index??0)-1];
  const next=cycle && !cycle.finished?cycle.blocks[cycle.index+1]:undefined;
  const blocks=cycle?.blocks.map(b=>{
    const branch=stemStar(c.dGan,HIDDEN_STEMS[ZHI_KO.findIndex(z=>z===b.ganjiKo[1])].at(-1)!);
    const start=b.from.y+'년 '+b.from.m+'월';
    return {...b,branch,start};
  })??[];
  const now=blocks[cycle?.index??-1];
  const recent=years.filter(y=>money(y.star)||money(y.branchStar));
  const when=recent.map(y=>y.year+'년').join('·');
  const turning=recent.length?
    `${first.year}년부터 ${years.at(-1)!.year}년까지, 여덟 해를 놓고 보면 ${when}에는 재물의 기운인 재성이 해의 위아래 두 글자 중 적어도 한 곳에 옵니다.`:
    '앞으로 여덟 해의 중심 기운에서는 재성이 두드러지지 않아요. 돈이 되는 능력을 키우는 해와 거래가 자리를 잡는 해를 나눠 살펴볼게요.';
  const point=recent.find(y=>money(y.star)&&money(y.branchStar))??recent[0];
  const focus=point ? `특히 ${span(point)}에는 ${point.star===point.branchStar?point.star+' 기운이 위아래로 반복돼요.':point.star+josa(point.star,'과')+' '+point.branchStar+'의 기운이 겹쳐요.'} ${money(point.star)&&money(point.branchStar)?'겉과 속 모두 돈이 주제인 해입니다. ':''}${themes[money(point.star)?point.star:point.branchStar][2]}`:'';
  const windows=recent.map(y=>{
    if(y===point)return focus;
    const star=money(y.star)?y.star:y.branchStar;
    const other=money(y.star)?y.branchStar:y.star;
    const source=star==='편재'?'낯선 인연이나 새로운 거래에서 생기는 돈':'기존 손님과 약속한 대가가 꾸준히 들어오는 흐름';
    return `${span(y)}의 ${star}${josa(star,'는')} ${source}에 가깝습니다. ${other===star?'같은 재성이 하늘과 땅에 모두 들어오는 해입니다.':'함께 오는 '+other+'도 눈여겨보세요. '+themes[other][2]}`;
  });
  const past:string[]=[];
  if(!cycle){
    past.push('성별을 선택하지 않아 대운의 방향과 시작 시기는 정하지 않았어요. 대신 태어난 날의 기운에 해마다 어떤 기운이 더해지는지 살펴볼게요.');
  }else{
    if(prev)past.push(`${prev.from.y}년 ${prev.from.m}월 무렵부터 ${block.from.y}년까지가 ${prev.ganjiKo} 대운이었어요. 당시의 ${prev.star} 기운을 한마디로 풀면 ‘${themes[prev.star][0]}’입니다. ${themes[prev.star][1]} 그 무렵 가장 오래 마음을 썼던 일과 견줘 보세요.`);
    if(now){
      past.push(`${prev?'흐름이 바뀌는 경계는 ':''}${now.start} 무렵${prev?'이에요. 그때부터':'부터'} 지금까지는 ${now.ganjiKo} 대운입니다. 이 열 해의 바깥 기운은 ${now.star}, 안에 깔린 기운은 ${now.branch}입니다. ${themes[now.star][1]}`);
      if(now.star!==now.branch)past.push(`여기에 ${now.branch}도 함께 읽어야 해요. ${themes[now.branch][2]}`);
    }else past.push(cycle.finished?'계산한 여덟 대운이 모두 지난 시점이라 지금의 흐름은 해마다 들어오는 세운으로 읽습니다.':'아직 첫 대운이 시작되기 전입니다. 첫 대운의 시작은 절기를 기준으로 계산했어요.');
    if(next)past.push(`${next.from.y}년 ${next.from.m}월 무렵이면 ${next.ganjiKo} 대운으로 넘어갑니다. 이때 앞에 서는 기운은 ${next.star}입니다. ${themes[next.star][1]}`);
    const compare=blocks.slice(Math.max(cycle.index,0),Math.max(cycle.index,0)+3);
    const moneyBlock=compare.find(b=>money(b.star)||money(b.branch));
    const best=moneyBlock??compare.find(b=>support(b.star)&&support(b.branch));
    if(best && compare.length>1){
      past.push(`그렇다면 어느 열 해에 힘을 실으면 좋을까요? 현재와 가까운 ${compare.length}개 대운을 놓고 보면 ${best.start} 무렵 시작${best===now?'한':'할'} ${best.ganjiKo} 대운이 눈에 들어옵니다. ${moneyBlock?'재성을 중심에서 만나는 첫 구간이라 새 수입원이 생기는지 눈여겨볼 만해요.':'위아래 두 글자 모두 나를 돕거나 내 편을 만드는 기운입니다. 일의 기반을 다지고 내 이름을 알리기에 어울리는 열 해로 봅니다.'}`);
    }
    if(cycle.estimated)past.push('태어난 시간이 없어 정오로 계산했습니다. 대운이 바뀌는 달은 실제와 두 달가량 차이가 날 수 있어요.');
  }
  const echo:Record<Star,string>={
    정인:'소개받은 일과 직접 찾아 나선 일 중 어디서 더 큰 신뢰를 얻는지 보세요. 남이 내 이름을 먼저 꺼내 주는 일이 잦아진다면 그 신뢰가 자산으로 바뀌고 있는 셈입니다.',
    편인:'여럿이 쉽게 하는 일을 늘리기보다 남들이 지나친 문제 하나를 깊게 다룰 때 내 이름을 알리기 좋습니다.',
    비견:'팀의 성과 속에서 나만의 색이 분명해집니다. 독립을 고민한다면 회사 간판이 사라져도 나를 찾아올 사람이 얼마나 되는지 떠올려 보세요.',
    겁재:'함께 시작한 사람이 내 성장을 돕는 동시에 가장 가까운 경쟁자가 될 수 있어요. 서로 다른 강점이 필요한 일에 인연이 깊습니다.',
    식신:'예전에 정성을 들인 일에서 다시 연락이 올 수 있어요. 새로움을 좇을 때보다 익숙한 솜씨를 더 깊게 다듬을 때 반응을 살펴보세요.',
    상관:'접어 두었던 아이디어에 다시 마음이 갈 수 있습니다. 오랫동안 불편했던 방식을 손보는 데 힘을 쓰면 변화를 설득하기 좋아요.',
    편재:'기존 고객이 뜻밖의 사람을 소개하거나 다른 업종에서 제안이 올 때 그 인연을 눈여겨보세요. 기회가 겹칠수록 무리하게 약속을 늘리기 쉽습니다.',
    정재:'큰 거래 한 건보다 작아도 매달 이어지는 수입이 든든합니다. 오래 거래한 고객과 관계를 다시 정하기에 어울립니다.',
    편관:'남들이 결정을 미룬 어려운 일에 내 이름을 걸고 나설 순간이 올 수 있어요. 내게 결정권이 있는지 먼저 살필 때입니다.',
    정관:'비공식적인 부탁이 정식 제안으로 바뀌기 쉬운 때예요. 이미 쌓은 신뢰를 어떤 자리와 조건으로 인정받는지가 중요해요.',
  };
  const three=years.slice(0,3).map(y=>{
    const z=ZHI_KO.findIndex(v=>v===y.name[1]);
    const cross=blocks.find(b=>b.from.y===y.year && b!==now && (!block||b.from.y>block.from.y));
    const hit=z===c.dZhi?'해의 지지가 태어난 날의 지지와 같습니다. 예전에 한번 고민했던 선택이 다른 모습으로 다시 눈에 들어올 수 있어요.':
      Math.abs(z-c.dZhi)===6?'해의 지지와 태어난 날의 지지가 정면으로 마주치는 충입니다. 익숙한 거래 방식이나 가까운 사람과의 역할이 달라질 여지를 읽습니다.':
      (z+c.dZhi)%12===1?'해의 지지와 태어난 날의 지지가 짝을 이루는 육합입니다. 따로 움직이던 사람과 이해가 맞을 때 오래 묵은 일이 풀릴 여지가 있어요.':'';
    const flow=money(y.star)||money(y.branchStar)?'새 거래의 크기보다 그중 얼마가 내게 남을지 보이는 일부터 키우기 좋은 흐름입니다.':
      support(y.star)&&support(y.branchStar)?'밖으로 규모를 넓히기보다 내 이름으로 믿고 맡길 만한 일 하나를 굳히는 데 무게가 실립니다.':
      y.star==='식신'||y.star==='상관'?'이미 잘하는 일의 다른 쓰임을 작게 시험해 볼 만한 해예요.':
      '이미 맺은 인연에서 내 역할이 커지는지부터 눈여겨보세요.';
    return {title:span(y)+' · '+themes[y.star][0],body:[
      `해의 첫 글자 ‘${y.name[0]}’${josa(y.name[0],'은')} ${y.star}입니다. ${[now?.star,prev?.star,next?.star].includes(y.star)?echo[y.star]:themes[y.star][1]}`,
      y.star===y.branchStar?`아래 글자 ‘${y.name[1]}’에서도 같은 기운이 반복돼요. ${flow}`:
        `아래 글자 ‘${y.name[1]}’ 안에서는 ${y.branchStar}${josa(y.branchStar,'이')} 중심을 잡아요. ${themes[y.branchStar][2]} ${flow}`,
      hit,cross?`양력 ${cross.from.m}월 무렵에는 ${cross.ganjiKo} 대운으로 넘어가는 변화도 겹쳐요.`:'',
    ].filter(Boolean)};
  });
  return {past,three,turning,windows,when,now,point,first,headline:now?now.ganjiKo+' 대운, '+themes[now.star][0]:'내게 돈이 움직이는 해',next};
}
