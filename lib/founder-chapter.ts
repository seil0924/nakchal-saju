import 'server-only';
import { compute, EL, GAN, SIP, relation, type Chart } from './engine';
import { founderCases } from './founder-cases';
import { josa } from './josa';
import type { OwnerStage } from './owner-stage';
import { GAN_KO, ZHI_KO, type Star } from './siksin';
import { ILGAN, stemStar } from './ilgan';
import { HIDDEN_STEMS } from './saju-interpretation';
import { shortlist, threePillars, type TraitRow, type TyPick } from './tycoon';

const elements: Record<string, string> = {
  木: '목(木)', 火: '화(火)', 土: '토(土)', 金: '금(金)', 水: '수(水)',
};
const read = (value: string) => value.split('·').map(key => elements[key]).join('·');

// 오행의 개수만으로 유·불리를 단정하지 않고 일간과의 관계에서 점검할 일을 짚는다.
const groups = { bi:'비겁', sik:'식상', jae:'재성', gwan:'관성', in:'인성' } as const;
const roles = {
  비겁: {
    trait:'함께 일할 사람과 내 몫을 정하는 힘',
    borrow:'이 일을 함께할 사람이 얻는 몫도 정해 놓았나요?',
    guard:'대표님이 하루 자리를 비워도 누가 결정을 이어 갈 수 있을까요?',
  },
  식상: {
    trait:'생각을 손에 잡히는 결과로 만드는 힘',
    borrow:'손님이 달라진 점을 직접 확인하려면 무엇을 보여 주면 될까요?',
    guard:'결과를 한 번 더 손보다가 정작 약속한 일을 마칠 시간이 모자라지는 않을까요?',
  },
  재성: {
    trait:'들어간 돈이 어떻게 돌아올지 가늠하는 힘',
    borrow:'실제로 돈이 들어오는 날은 언제고 그때까지 얼마나 더 써야 할까요?',
    guard:'손에 남는 돈을 셀 때 대표님이 직접 들인 시간도 셈에 넣었나요?',
  },
  관성: {
    trait:'맡은 일의 기준을 지키는 힘',
    borrow:'그 일을 마쳤다고 인정할 기준은 누구와 정하면 될까요?',
    guard:'지금 약속을 모두 지키려면 어떤 부탁까지 받을 수 있을까요?',
  },
  인성: {
    trait:'기록과 경험을 바탕으로 판단하는 힘',
    borrow:'다른 사람이 봐도 어디까지 마쳤는지 알 수 있는 기록이 남을까요?',
    guard:'더 알아보는 사이 거래처가 답을 기다릴 수 있는 기한이 지나지는 않을까요?',
  },
};

const signs: Record<string, string> = {
  괴강살:'앞장서서 이끄는 기질', 백호살:'위기에서 발휘하는 결단력', 양인살:'독립심과 추진력',
  천을귀인:'주변의 도움', 현침살:'작은 허점을 찾아내는 눈', 역마살:'이동과 변화', 화개살:'한 분야에 깊이 몰두하는 기질',
};

function commonText(c: Chart, pick: TyPick) {
  const [el, yin, strong, weak, , sin] = pick.rows;
  const lines: string[] = [];
  if (el.same && yin.same) {
    const stem = GAN_KO[c.dGan] + elements[el.me][0] + '(' + GAN[c.dGan] + el.me + ')';
    lines.push(`나를 나타내는 일간은 두 사람 다 ${stem}입니다.`);
  } else if (el.same) {
    lines.push(`두 사람 모두 일간의 오행이 ${read(el.me)}입니다.`);
  } else if (yin.same) {
    lines.push(`두 사람 모두 일간이 ${yin.me}입니다.`);
  }
  const most = read(strong.me);
  const least = read(weak.me);
  if (strong.same || weak.same) {
    const prefix = lines.length ? '오행 중에는 ' : '두 명식 모두 ';
    const high = strong.same ? most + josa(most,'이') + ' 가장 많' : '';
    const low = weak.same ? least + josa(least,'이') + ' 가장 적' : '';
    lines.push(prefix + [high, low].filter(Boolean).join('고 ') + (low ? '어요.' : '아요.'));
  }
  // 신살은 하나만 겹쳐도 일치로 센다. 공통된 신살만 언급한다.
  if (sin.same) {
    const common = pick.matched.at(-1)!;
    const sign = signs[common];
    const meaning = sign ? sign + josa(sign,'을') + ' 상징하는 ' : '';
    lines.push(`${meaning}${common}${lines.length ? '도' : josa(common,'이')} 양쪽에 보여요.`);
  }
  return lines.join(' ');
}

function roleText(value: string) {
  const keys = value.split('·');
  if (keys.length === 5) return '다섯 십성이 하나씩 고르게 보여요. 한 가지 역할로 좁혀 읽기 어려운 경우예요.';
  const forces = keys.map(key => roles[key].trait).join(', ');
  return keys.length === 1
    ? `${value}${josa(value,'이')} 도드라져요. ${forces}으로 읽습니다.`
    : `${value}${josa(value,'이')} 나란히 많아요. ${forces}을 함께 읽을 수 있어요.`;
}

// 일간을 제외하고 두 사람 각각의 오행을 십성으로 읽는다. 같은 십성도 일간에 따라 오행은 달라진다.
function commonRole(c: Chart, pick: TyPick, value: string) {
  const offset = SIP.findIndex(v => v === value);
  if (offset < 0) return '두 명식 모두 ' + roleText(value); // 복수 십성이 공동 최다
  const me = (c.dayMasterEl + offset) % 5;
  const them = (pick.el + offset) % 5;
  const mine = threePillars(c).dist[me] - Number(offset === 0);
  const peer = pick.tyDist[them] - Number(offset === 0);
  const detail = mine === peer ? `두 사람 다 ${mine}자리예요.` : `대표님은 ${mine}자리, 상대는 ${peer}자리예요.`;
  const part = read(EL[me]);
  const meaning = {
    비겁:'일간과 같은 오행인', 식상:'일간이 만들어 내는', 재성:'일간이 다루는',
    관성:'일간을 제어하는', 인성:'일간을 돕는',
  };
  return `일간을 뺀 다섯 글자에서 가장 많은 십성은 ${value}입니다. ${detail} 대표님에게는 ${meaning[value]} ${part}${josa(part,'이')} 여기에 해당해요. ${roles[value].trait}으로 읽습니다.`;
}

const unmatched = (a: string, b: string) => a.split('·').find(k => !b.split('·').includes(k));

function roleContrast(sip: TraitRow) {
  const peer = unmatched(sip.them, sip.me);
  const own = unmatched(sip.me, sip.them);
  const lead = '대표님 쪽은 ' + roleText(sip.me);
  const other = sip.them.split('·').length === 5
    ? '상대 쪽은 다섯 십성이 하나씩 고르게 보여요.'
    : `상대 쪽에서는 ${sip.them}${josa(sip.them,'이')} 가장 많아요.`;
  // 동률을 대표 성향 하나로 좁히지 않는다. 서로 겹치지 않는 항목에서 질문 하나만 빌린다.
  const point = peer
    ? `상대의 명식에서 ${peer}${josa(peer,'을')} 빌려 이렇게 물어볼 수 있어요.`
    : `대표님 쪽에 함께 나타난 ${own}${josa(own,'을')} 생각하면 이 질문을 남겨 두고 싶어요.`;
  return { text: [lead, other, point].join(' '), question: peer ? roles[peer].borrow : roles[own].guard };
}

function contrast(c: Chart, pick: TyPick) {
  const [el, yin, strong, weak, sip, sin] = pick.rows;
  if (!sip.same) return roleContrast(sip);
  const focus = sip.me.split('·');
  const check = focus.length === 1 ? roles[sip.me].guard : '여러 역할 가운데 대표님이 직접 맡을 일은 어디까지인가요?';
  for (const row of [weak, strong]) {
    if (row.same) continue;
    const key = unmatched(row.me, row.them) ?? unmatched(row.them, row.me)!;
    const idx = EL.findIndex(e => e === key);
    const me = threePillars(c).dist[idx];
    const them = pick.tyDist[idx];
    const role = groups[relation(c.dayMasterEl, idx)];
    const part = read(key);
    const lead = `가장 ${row.label}${josa(row.label,'은')} 대표님 쪽이 ${read(row.me)}, 상대 쪽이 ${read(row.them)}입니다.`;
    // '가장 적다'의 동률 여부는 달라도 실제 개수는 같을 수 있다.
    const delta = me === them ? '' : `여섯 글자에서 ${part}${josa(part,'을')} 세면 대표님은 ${me}개, 상대는 ${them}개예요. `;
    const text = `${lead} ${delta}대표님에게 ${part}${josa(part,'은')} ${role}, 곧 ${roles[role].trait}이에요. 여기서 한 가지 물어보세요.`;
    return { text, question: me < them ? roles[role].borrow : roles[role].guard };
  }
  const other = !el.same
    ? `두 사람의 일간은 대표님이 ${read(el.me)}, 상대가 ${read(el.them)}${josa(el.them,'으로')} 갈려요. 같은 오행도 일간에 따라 맡는 역할이 달라져요.`
    : !yin.same
      ? `일간의 음양은 대표님이 ${yin.me}, 상대가 ${yin.them}${josa(yin.them,'으로')} 갈려요.`
      : sin.same
        ? '여섯 항목이 다 겹쳐도 두 사람의 경력과 거래 여건은 달라요.'
        : '여기서 비교한 신살 중에는 함께 나타난 것이 없어요.';
  return { text: `${other} 내 사업에 옮기기 전에 한 가지 물어보세요.`, question: check };
}

// 기존 여섯 항목의 순위 계산과 분리한다. 두 명식 모두 실제 일간으로 월지 본기를 읽는다.
const firstLook:Record<Star,string>={
  비견:'누구의 판단으로 일을 시작할지',겁재:'누구와 손을 잡아야 길이 열릴지',
  식신:'두 번째에도 같은 품질을 낼 수 있을지',상관:'어떤 불편을 가장 먼저 고쳐 볼지',
  편재:'첫 손님 너머에 다른 판로가 보이는지',정재:'이번에 받는 값으로 다음에도 해 줄 수 있을지',
  편관:'이 일이 틀어지면 누가 수습할지',정관:'누가 확인해야 일이 끝나는지',
  편인:'왜 지금까지 다른 방법이 통하지 않았는지',정인:'어떻게 알려 줘야 다음 사람이 해낼지',
};

function workingStyle(c:Chart,pick:TyPick) {
  const [y,m,d]=pick.tycoon.born.split('-').map(Number);
  const peer=compute(y,m,d,null);
  const note=(p:Chart)=>{
    const g=HIDDEN_STEMS[p.mZhi].at(-1)!;
    const star=stemStar(p.dGan,g);
    return {star,body:ZHI_KO[p.mZhi]+' 속 '+ILGAN[g].slug+'의 '+star};
  };
  const a=note(c),b=note(peer);
  const intro='순위와 별개로, 둘이 같은 주문을 받는다면 어디부터 볼까요? 일터에 빗대는 월지의 중심 글자를 각자의 일간으로 읽으면 대표님은 '+a.body+', '+pick.name+josa(pick.name,'은')+' '+b.body+'입니다.';
  if(a.star!==b.star) {
    return [intro,'대표님 쪽에서는 '+firstLook[a.star]+', 상대 명식에서는 '+firstLook[b.star]+' 먼저 묻는다고 상상해 보세요. 두 번째 질문까지 답해 보면 내 눈에 익숙해서 지나쳤던 조건이 보일 수 있어요.'];
  }
  const dayStar=(p:Chart)=>stemStar(p.dGan,HIDDEN_STEMS[p.dZhi].at(-1)!);
  const me=dayStar(c),them=dayStar(peer);
  const same='두 명식에서 모두 '+firstLook[a.star]+' 묻게 됩니다. ';
  if(me===them) {
    return [intro,same+'가까이 두고 싶은 일에 빗대는 일지의 본기도 둘 다 '+me+'입니다. 같은 생각이 두 번 겹쳤으니, 이번에는 손님이 실제로 두 번 값을 치른 일이 무엇인지 살펴보세요.'];
  }
  return [intro,same+'그런데 일지의 중심은 대표님에게 '+me+', 상대에게 '+them+'입니다. 오래 맡을지 결정할 때 대표님 쪽에서는 '+firstLook[me]+', 상대 쪽에서는 '+firstLook[them]+' 따져 보는 겁니다.'];
}

// 무료 화면에는 7장의 제목과 실제 질문만 보내고 인물별 사례와 해석은 유료 본문에 남긴다.
export function founderTeaser(c: Chart, pick: TyPick) {
  return { title: founderCases[pick.tycoon.en].title, question: contrast(c, pick).question };
}

export function founderChapter(c: Chart, stage?: OwnerStage) {
  const [pick] = shortlist(c).all;
  const { name, count, total, tycoon } = pick;
  const example = founderCases[tycoon.en];
  const rank = pick.tied ? '공동 1위' : '1위';
  const { text, question } = contrast(c, pick);
  const basis = `사업가 ${total}명의 공개된 생년월일과 비교하면 ${name}${josa(name,'이')} ${rank}예요. 양쪽 모두 태어난 시각을 빼고 살핀 여섯 항목 중 ${count}개가 겹칩니다.`;
  const sip = pick.rows.find(row => row.key === 'sip')!;
  const common = commonText(c, pick);
  return {
    label: '닮은 사업가' as const,
    title: `${name}, ${example.title}`,
    paragraphs: [
      example.career + ' ' + example.lesson,
      basis,
      ...(common ? [common] : []),
      ...(sip.same ? [commonRole(c, pick, sip.me)] : []),
      `${text} “${question}”`,
      ...workingStyle(c,pick),
      ...(stage ? [example[stage]] : ['창업을 준비 중이라면 · ' + example.starting, '이미 사업을 운영 중이라면 · ' + example.running]),
    ],
  };
}
