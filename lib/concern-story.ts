import 'server-only';
import type { Chart } from './engine';
import type { OwnerCycle } from './owner-cycle';
import type { OwnerStage } from './owner-stage';
import type { OwnerConcern } from './owner-concern';
import { contractStory } from './contract-story';
import { dialogue } from './concern-dialogue';
import { voice, impulse, type Concern } from './concern-voice';
import { earlier, annual, outlook, family } from './concern-years';
import { monthsFor } from './concern-months';
import { ILGAN } from './ilgan';
import { ZHI_KO, type Star } from './siksin';
import { ZHI } from './manse-core';
import { GROUPS, interpretChart, type Interpretation } from './saju-interpretation';
import { josa } from './josa';

export type ConcernStory = {
  opening:string;
  basis:string;
  past:string;
  now:string;
  clue:string;
  paidTitle:string;
  paid:string[];
};

const branch=(z:number)=>ZHI_KO[z]+'('+ZHI[z]+')';
const position=(s:string)=>s.replace('년지','연지').replace('년간','태어난 해의 윗글자')
  .replace('월간','태어난 달의 윗글자').replace('시간','태어난 시각의 윗글자');
const seatOf=(r:Interpretation)=>r.hidden[2].stems.at(-1)!;
const leadOf=(r:Interpretation)=>r.leaders.includes(r.monthGroup)?r.monthGroup:r.leaders[0];

export function usesDayBranch(topic:OwnerConcern) {
  return topic==='continue'||topic==='trust'||topic==='relief';
}

export function anchorOf(r:Interpretation,topic:OwnerConcern) {
  return usesDayBranch(topic) ? seatOf(r).star : r.monthStar;
}

function basis(c:Chart,r:Interpretation,topic:Concern) {
  const who=ILGAN[c.dGan].slug;
  const day=branch(c.dZhi);
  const month=branch(c.mZhi);
  const seat=seatOf(r).star;
  const work=r.monthStar;
  const one=(start:string,star:Star)=>start+' '+impulse[topic][star];
  switch(topic) {
    case 'income': return one(`${who} 일간인 대표님에게 태어난 달의 ${month} 속 ${ILGAN[r.monthMain].slug}${josa(ILGAN[r.monthMain].slug,'은')} ${work}입니다.`,work);
    case 'continue': return one(`대표님을 뜻하는 ${who} 바로 아래, 일지 ${day}의 중심에는 ${seat}${josa(seat,'이')} 있어요.`,seat);
    case 'trust': return one(`${who} 일간이 가까운 사이에서 무엇을 기대하는지는 태어난 날의 ${day}에 담긴 ${seat}에서 읽어 봅니다.`,seat);
    case 'expand': return one(`일터에서 ${who} 일간이 힘을 쓰는 방식은 월지 ${month}의 중심인 ${work}${josa(work,'으로')} 살펴봐요.`,work);
    case 'relief': return one(`${who} 일간인 대표님이 어디서 마음을 놓는지, 태어난 날의 아래 글자 ${day} 속 ${seat}${josa(seat,'을')} 짚어 봤어요.`,seat);
    case 'start': {
      const lead=GROUPS[leadOf(r)];
      const why=lead===family[work]
        ? `${who} 일간에게 태어난 달의 ${month} 속 ${work}${josa(work,'은')} ${lead}에 속합니다.`
        : `${who} 일간인 대표님은 태어난 달의 ${month} 속 ${work}${josa(work,'과')} 사주 전체에서 두드러진 ${lead}${josa(lead,'을')} 함께 볼 만해요.`;
      return one(why,work);
    }
  }
}

function earnings(c:Chart,r:Interpretation) {
  const element=['목(木)','화(火)','토(土)','금(金)','수(水)'][(c.dayMasterEl+2)%5];
  const subject=ILGAN[c.dGan].slug;
  const lead=`${subject}${josa(subject,'이')} 다루는 ${element}${josa(element,'을')} 명리에서는 재물의 기운인 재성이라 해요.`;
  const seen=r.visible.find(s=>s.group===2);
  const hidden=r.hidden.find(b=>b.stems.some(s=>s.group===2));
  if(seen) {
    const which=seen.star==='정재'
      ? '약속한 날에 맞춰 돈이 들어올 때 마음이 놓이는 만큼, 제때 받은 돈이라도 계속 같은 품을 들일 만한지 한 걸음 더 짚어야 해요.'
      : '낯선 손님에게서도 일거리를 찾는 힘이에요. 그분에게서 돈을 받기까지 내가 먼저 쓸 몫도 함께 봅니다.';
    return `${lead} ${position(seen.position)} ${ILGAN[seen.gan].slug}${josa(ILGAN[seen.gan].slug,'은')} ${seen.star}입니다. ${which}`;
  }
  if(hidden) {
    const s=hidden.stems.find(s=>s.group===2)!;
    const where=position(hidden.position)+' '+branch(hidden.zhi);
    return `${lead} 천간에 드러나지 않아도 ${where} 안에 ${s.star}인 ${ILGAN[s.gan].slug}${josa(ILGAN[s.gan].slug,'이')} 있어요. 이럴 때는 일이 내 손을 떠난 뒤에도 어디까지 돌봐 드려야 비로소 돈을 받는지 살펴봐요.`;
  }
  return `${lead} 지금 읽은 ${r.hourKnown?'여덟':'여섯'} 글자 속에는 재성이 뚜렷하지 않습니다. 돈복이 없다는 뜻으로 걱정하실 필요는 없어요. 이런 때는 무엇을 해 주면 얼마를 받는지 서로 분명히 정해 두는 일에 더 의미를 둡니다.`;
}

const keep: Record<Star,string> = {
  비견:'내가 고른 방식으로 끝까지 맡을 작은 일 하나', 겁재:'서로 자극이 되면서 어려울 때 손을 내밀 수 있는 동료',
  식신:'날마다 조금씩 손에 익어 가는 일', 상관:'익숙한 일에도 새 방법을 써 볼 자유',
  편재:'지금 하는 일로도 새로운 사람을 만날 기회', 정재:'일한 대가가 정해진 날에 돌아오는 생활',
  편관:'막힌 데서 내가 나서 풀 수 있는 역할', 정관:'내 이름을 걸고 오래 지킬 수 있는 약속',
  편인:'풀리지 않은 문제를 내 방식대로 알아갈 시간', 정인:'내 경험을 누군가에게 알려 줄 자리',
};
function purpose(c:Chart,r:Interpretation) {
  const star=r.monthStar;
  const same=seatOf(r).star===star;
  const contrast=same
    ? `태어난 달의 ${branch(c.mZhi)}에서도 앞서 일지에서 본 ${star}${josa(star,'이')} 중심을 잡습니다. 손을 대기 전의 기대와 일이 끝난 뒤의 보람이 닮았어요.`
    : `일을 맡을 때의 마음은 월지 ${branch(c.mZhi)}의 ${star}, 다 마치고 나서도 오래 남는 마음은 일지 ${branch(c.dZhi)}의 ${seatOf(r).star}${josa(seatOf(r).star,'으로')} 봅니다.`;
  const held=keep[star];
  return `${contrast} 이 일을 조금 다르게 이어 간다면 가장 남겨 두고 싶은 것은 ${held}${josa(held,'이')} 아닐까요?`;
}

const respect: Record<Star,string> = {
  비견:'각자 맡은 일이나 결정할 권한을 인정해 주는지에 마음이 갑니다.',
  겁재:'함께 애쓴 일을 다른 사람 앞에서도 둘이 한 일로 기억해 주는 분이 오래 남을 수 있어요.',
  식신:'다들 그냥 지나치는 수고 하나를 알아봐 주는 사람과 오래 일하고 싶은 마음이 듭니다.',
  상관:'생각이 다를 때도 이유를 물어봐 주는 사람에게 마음을 열기 쉬워요.',
  정재:'금액보다도 서로 정한 날짜를 어김없이 기억해 주는 모습에 안심이 됩니다.',
  편재:'새 사람에게 나를 어떻게 소개하는지에서 상대가 내 일을 얼마나 알아주는지 느낄 수 있어요.',
  정관:'잘 아는 사람에게도 같은 기준을 지키는 모습에서 믿음을 얻기 쉽습니다.',
  편관:'큰 문제가 터졌을 때 자기 몫을 먼저 나서서 수습하는 사람을 더 깊이 믿게 되기도 해요.',
  정인:'내가 그동안 알려 주고 도운 일까지 기억해 주는 사람에게 정이 가기 쉬워요.',
  편인:'모르겠는 대목을 물어도 귀찮아하지 않고 함께 답을 찾는 사람이 편하게 느껴질 수 있어요.',
};

function together(c:Chart,r:Interpretation) {
  const branches=`월지 ${branch(c.mZhi)}${josa(branch(c.mZhi),'과')} 일지 ${branch(c.dZhi)}`;
  const compared=c.mZhi===c.dZhi
    ? `일하는 방식을 보는 월지와 가까운 사이의 마음을 보는 일지가 모두 ${branch(c.dZhi)}입니다. 내가 일할 때 지키는 기준을 상대도 소중히 여길 거라고 기대하기 쉬워요.`
    : Math.abs(c.mZhi-c.dZhi)===6
      ? `${branches}${josa(branch(c.dZhi),'은')} 마주 서는 충입니다. 일할 때는 분명하게 말하던 사람도 가까운 사이에서는 서로 알아서 헤아려 주기를 바랄 수 있어요.`
      : (c.mZhi+c.dZhi)%12===1
        ? `${branches}${josa(branch(c.dZhi),'은')} 짝을 이루는 육합입니다. 손발이 잘 맞는다고 느끼면 내 사정도 이미 알고 있을 거라 여기기 쉬워요.`
        : `일터에서는 월지 ${branch(c.mZhi)}의 ${r.monthStar}${josa(r.monthStar,'이')} 먼저 보입니다. ${respect[r.monthStar]}`;
  return compared+' 둘이 같은 몫을 갖기로 한 일에서도 누가 먼저 양보한 적이 있는지 서로 다르게 기억할 수 있지요.';
}

function capacity(c:Chart,r:Interpretation) {
  const me=ILGAN[c.dGan].slug;
  const roots=r.roots.map(b=>position(b.position)+' '+branch(b.zhi)).join(', ');
  const anchor=roots
    ? `${roots} 안에 ${me}${josa(me,'과')} 같은 오행이 있어요. 명리에서는 이런 자리를 일간이 뿌리내린 곳으로 봅니다.`
    : `태어난 때의 아래 글자에 ${me}${josa(me,'과')} 같은 오행이 보이지 않아, 일간을 거들어 주는 힘을 다른 곳에서도 찾아야 해요.`;
  if(r.support===3)return anchor+' 태어난 달과 천간에서도 힘을 보태니 맡은 일을 꾸준히 해낼 바탕이 있습니다. 그 덕에 혼자 두 몫을 해 온 기간까지 평소의 여유로 잘못 셈하지 않는 게 중요해요.';
  if(r.support===0)return anchor+' 태어난 달과 천간에서도 받침이 두드러지지 않으니, 내 시간을 더 쓰지 않고도 한 건을 더 소화할 수 있을 때에 무게를 둡니다.';
  return anchor+' 일을 벌이는 솜씨와 오래 감당하는 힘을 따로 살펴봐야 해요. 바쁜 날 뒤에 하루를 통째로 쉬어야 한다면 그 하루까지가 한 번에 해낼 수 있는 양입니다.';
}

function ease(r:Interpretation) {
  const help=r.visible.find(s=>s.group===4);
  const peer=r.visible.find(s=>s.group===0);
  const inner=r.hidden.find(b=>b.stems.some(s=>s.group===4));
  if(help) {
    const who=help.star==='정인'?'내 사정을 여러 번 말하지 않아도 아는 사람':'남들이 다 같은 답을 할 때 유독 다른 길을 아는 사람';
    return `${position(help.position)}에 ${ILGAN[help.gan].slug}${josa(ILGAN[help.gan].slug,'이')} 드러나는데, 이를 ${help.star}${josa(help.star,'으로')} 읽어요. 일간에 기운을 보태는 인성입니다. 대표님에게는 ${who}의 도움이 유난히 귀할 수 있습니다.`;
  }
  if(peer)return `${position(peer.position)}에 나와 같은 오행의 ${peer.star}${josa(peer.star,'이')} 보입니다. 나와 비슷한 자리에 서 본 사람을 뜻하기도 해요. 어려운 고비를 먼저 넘긴 분에게 그때 무슨 일을 혼자 해내지 않아도 됐는지 물어볼 만합니다.`;
  if(inner) {
    const star=inner.stems.find(s=>s.group===4)!.star;
    return `나에게 힘을 보태는 인성이 윗글자에 바로 보이지 않아도 ${position(inner.position)} ${branch(inner.zhi)} 안에 ${star}${josa(star,'이')} 있습니다. 남이 먼저 알아채기 힘든 걱정일수록 구체적으로 사정을 아는 사람이 힘이 될 수 있어요.`;
  }
  return '지금 살핀 글자에는 나를 돕는 인성이 두드러지지 않아요. 내 편이 없다는 뜻으로 읽지는 않습니다. 누군가 도와주겠다고 할 때 내 사정을 처음부터 전부 설명해야 한다는 부담을 덜 수 있는지도 살피는 대목이에요.';
}

const skill: Record<(typeof GROUPS)[number],string> = {
  비겁:'서로 다른 사람을 모으는 힘', 식상:'솜씨를 눈앞에 보여 주는 힘',
  재성:'쓰임에 맞는 것을 골라내는 눈', 관성:'놓치기 쉬운 일을 끝까지 챙기는 힘', 인성:'배운 것을 나누는 힘',
};
const proposal: Record<(typeof GROUPS)[number],string> = {
  비겁:'여러 사람에게 하나씩 부탁해야 했던 일을 한자리에서 맡아 드리는 일',
  식상:'손님이 손수 여러 번 고치던 것을 다음부터는 한 번에 끝낼 수 있게 바꿔 주는 일',
  재성:'잘못 고르면 다시 사야 하는 물건을 대신 찾아 주거나 필요한 곳을 연결하는 일',
  관성:'처음 하는 사람이 꼭 한 가지씩 빠뜨리는 절차를 마지막까지 챙겨 주는 일',
  인성:'한참을 고민해도 답이 나지 않는 두 가지 중 무엇을 고를지 함께 살펴 주는 일',
};

function offer(r:Interpretation) {
  const main=leadOf(r);
  const group=GROUPS[main];
  const count=r.hourKnown?'일간을 뺀 일곱 자리':'생시와 일간을 제외한 다섯 자리';
  const others=r.leaders.filter(g=>g!==main).map(g=>GROUPS[g]);
  const reason=others.length
    ? `${count} 중 ${group}${josa(group,'과')} ${others.join('·')}${josa(others.at(-1)!,'이')} 각각 ${r.counts[main]}자리로 함께 앞섭니다.`
    : `${count} 중 ${group}${josa(group,'이')} ${r.counts[main]}자리로 가장 많습니다.`;
  const similar=family[r.monthStar]===group
    ? `${group}${josa(group,'은')} ${skill[group]}${josa(skill[group],'을')} 뜻해요.`
    : `월지의 ${r.monthStar}${josa(r.monthStar,'이')} ${skill[family[r.monthStar]]}이라면, ${group}${josa(group,'은')} ${skill[group]}입니다.`;
  return `${reason} ${similar} 첫 일감으로는 ${proposal[group]}을 눈여겨볼 만합니다.`;
}

function origin(c:Chart,r:Interpretation,topic:Concern) {
  switch(topic) {
    case 'income': return earnings(c,r);
    case 'continue': return purpose(c,r);
    case 'trust': return together(c,r);
    case 'expand': return capacity(c,r);
    case 'relief': return ease(r);
    case 'start': return offer(r);
  }
}

export function concernStory(
  c:Chart, rhythm:OwnerCycle, today:string, stage:OwnerStage|undefined, concern:OwnerConcern,
):ConcernStory {
  if(concern==='contracts')return contractStory(c,rhythm,today,stage);
  const situation=stage??'running';
  const view=voice[concern][situation];
  const r=interpretChart(c);
  const anchor=anchorOf(r,concern);
  const group=concern==='start'?GROUPS[leadOf(r)]:family[anchor];
  const [paidTitle,answer,scene]=dialogue[concern][situation][group];
  const months=monthsFor(c,today,concern,stage);
  const active=rhythm.years[0];
  const {past,star:previousStar}=earlier(c,active,concern,stage);
  // 양력 1월 소한은 직전 입춘 연도에 든다. 전환점에 관한 답을 두 달 사이에도 놓을 수 있다.
  const timeline=months.paid.map(m=>m.text);
  const previous=months.paid.filter(m=>m.year===active.year).length;
  timeline.splice(previous,0,outlook(rhythm,concern));
  return {
    opening:view.opening,
    basis:basis(c,r,concern),
    past,
    now:annual(active,today,concern,anchor,previousStar),
    clue:months.clue,
    paidTitle,
    paid:[
      answer,
      origin(c,r,concern),
      ...timeline,
      scene,
      view.exception,
    ],
  };
}
