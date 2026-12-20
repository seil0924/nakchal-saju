import 'server-only';
import {firstJob, startAdvice} from './start-reading';
import {stageQuestion,type OwnerStage} from './owner-stage';
import {freeFortune} from './owner-fortune';
import { ownerAdvice } from './owner-advice';
import { judgeSajang } from './sajang';
import { contracts, firstOffers, annualExample, cardScene, ownerGuide, moneyBasis, monthScenes, ownerScenes } from './owner-reading';
import { GAN_KO, ZHI_KO } from './siksin';
import { GAN, ZHI, EL } from './manse-core';
import type { Chart, Seun, Sajeong } from './engine';
import type { Section } from './report-copy';
import { GROUPS, elementName, interpretChart, periodReading, type Interpretation } from './saju-interpretation';
import type { PaidPreview } from './paid-preview';
import { CEO_ROLE_FOCUS, ENTRY_QUESTIONS } from './reading-focus';

export function cardPaidPreview(c: Chart, id?: string, stage?:OwnerStage): PaidPreview | null {
  const original=baseCardPreview(c,id);
  if(!original || !stage || !original.fortune) return original;
  const question=stageQuestion(stage,id,original.fortune.question);
  const fortune={...original.fortune,question};
  if(stage==='running') {
    const next=id==='card-business' ? ['기존 거래처에서 다음 일감을 찾는 법','고객의 반응을 읽고 제안할 말','반복 업무를 나누는 기준'] : original.next;
    return {...original,ownerStage:stage,fortune,next};
  }
  const scene=cardScene(interpretChart(c),judgeSajang(c).type.group);
  const hint=startAdvice(scene.group,id);
  const lead=id==='card-money'?'처음에는 주문보다 지출이 먼저 생길 수 있어요. '
    :id==='card-contract'?'첫 거래를 놓치기 싫을 때일수록 평소 기질이 드러나요. '
    :id==='card-partner'?'동업을 정하기 전에 작은 일 하나를 함께 해 본다고 생각해 보세요. '
    :'지금까지 주변에서 어떤 부탁을 자주 받았는지 떠올려 보세요. ';
  return {...original,ownerStage:stage,question,fortune:{...fortune,body:lead+fortune.body,detail:id==='card-money'?'첫 견적에 '+firstJob[scene.group].expense+'까지 넣어 보셨나요? 아직 손님이 없어도 미리 나갈 돈을 계산하면 첫 주문을 받을 때 지킬 기준이 생겨요.':fortune.detail,hook:hint.preview.question},
    advice:hint.preview,next:hint.next,excerptTitle:'창업 전에 해볼 일',excerpt:hint.preview.first,action:'내 창업 준비 풀이 보기'};
}

function baseCardPreview(c: Chart, id?: string): PaidPreview | null {
  if (id !== 'card-contract' && id !== 'card-money' && id !== 'card-business' && id !== 'card-partner') return null;
  const a = interpretChart(c);
  const scene = cardScene(a, judgeSajang(c).type.group);
  const guide = ownerGuide[scene.group];
  const reason = `${scene.group} ${a.counts[GROUPS.indexOf(scene.group)]}자리 · 월지 본기 ${a.monthStar} · ${a.hourKnown ? '시주 포함' : '시주 제외'}`;
  const fortune=freeFortune(c)[['card-business','card-money','card-contract','card-partner'].indexOf(id)];
  const base = { cat: 'daepyo' as const, reason, fortune, advice: ownerAdvice(scene, id).preview };
  if (id === 'card-contract') {
    const deal = contracts[scene.group];
    return {
      ...base, sectionMk: '決', question: deal.question, excerptTitle: '서명 전 확인할 조건', excerpt: deal.review,
      next: ['거래처에 바로 건넬 질문', '검수부터 정산까지 남길 기록', '내 강점이 부담으로 바뀌는 상황'],
      action: '내 계약운과 협상 예시 보기',
    };
  }
  if (id === 'card-money') return {
    ...base, sectionMk: '財', question: scene.money, excerptTitle: '돈이 새기 쉬운 순간', excerpt: guide.margin,
    next: ['내 금액과 시간으로 바꿔 보는 견적 계산표', '내 견적에서 빠뜨리기 쉬운 항목', '같은 강점을 살릴 수 있는 사업과 운영 방식'],
    action: '내 금전운과 정산 예시 보기',
  };
  if (id === 'card-business') return {
    ...base, sectionMk: '方', question: '내 강점을 어떻게 다음 일감으로 이어갈까요?', excerptTitle: '내가 값을 받을 만한 일', excerpt: guide.offer,
    next: ['기존 거래처에서 다음 일감을 찾는 법', '고객에게 건넬 말과 반응을 읽는 법', '창업 전에 작게 시험할 일'],
    action: '내 강점을 살려 키울 일 찾기',
  };
  const theme = a.themes.find(t => t.group === scene.group)!;
  return {
    ...base, sectionMk: '人', question: scene.partnerQuestion, excerptTitle: theme.label + ' · 어디까지 맡길까요?',
    excerpt: roleExamples[scene.group].keep,
    next: ['내 역할과 최종 결정권 구분하기', '동업자와 나눌 수 있는 합의 문장', '책임과 비용을 정할 때 확인할 조건'],
    action: '내 역할과 합의 예시 보기',
  };
}

export function representativePaidPreview(c: Chart): PaidPreview {
  const a = interpretChart(c);
  const t = a.tensions[0];
  const questions: Record<string, string> = {
    '빠른 실행과 신중한 검토': '내 사주에는 왜 실행력과 신중함이 함께 나올까요?',
    '자율성과 책임 의식': '내 방식대로 하고 싶은 마음과 책임감은 어떻게 함께 읽을까요?',
    '새로운 제안과 절차 준수': '새로운 방법을 찾는 성향과 원칙을 지키는 성향은 어떻게 조절할까요?',
    '성과 지향과 감당할 범위': '성과를 내고 싶은 마음과 내가 감당할 범위는 어떻게 나눠 볼까요?',
  };
  return {
    cat: 'daepyo', sectionMk: '決',
    question: questions[t.title] ?? '내 사주의 강점은 어떤 상황에서 부담으로 바뀔까요?',
    reason: `${t.evidence}${a.hourKnown ? '' : ' · 생시 미상으로 시주 제외'}`,
    advice: ownerAdvice(cardScene(a, judgeSajang(c).type.group)).preview,
    excerptTitle: t.title,
    excerpt: t.body, // 決 장의 동일 단락. 적용 방법과 나머지 장은 결제 후 전송한다.
    next: ['내게 맞는 사업과 돈이 들어오는 해', '올해부터 3년, 확장과 내실의 갈림길', '계약운과 동업운'],
  };
}

const escape = (s: string) => s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]!));
const p = (...texts: string[]) => texts.map(t => `<p>${escape(t)}</p>`).join('');
const cards = (rows: { title: string; body: string }[]) => `<div class="interpretation-cards">${rows.map(r => `<div class="interpretation-card"><h3>${escape(r.title)}</h3>${p(r.body)}</div>`).join('')}</div>`;

type RoleExample = { question: string; scene: string; keep: string; handoff: string; returnWhen: string };
const roleExamples: Record<(typeof GROUPS)[number], RoleExample> = {
  비겁: {
    question: '예약 두 건이 겹쳤을 때 담당자가 지킬 순서는 무엇일까요?',
    scene: '서로 다른 두 사람이 같은 시간에 도와 달라고 합니다. 둘 다 잡고 싶은 마음에 내가 직접 뛰겠다고 한 적이 있나요?',
    keep: '마지막 한 자리에 단골 예약과 새 손님 문의가 겹쳤다면 어느 쪽이 먼저인지 정해 보세요. 담당자가 상대 눈치를 보지 않고 설명할 수 있는 순서가 필요합니다.',
    handoff: '“예약을 먼저 확정한 분께 자리를 드리고, 기다리는 분께는 언제까지 다시 알려 드릴지 정해 주세요.” 이렇게 정하면 대표님이 누구와 더 가까운지 물을 필요가 없어요.',
    returnWhen: '먼저 확정한 손님도 날짜를 옮겨야 할 만큼 사정이 달라지면 그때는 직접 연락하세요. 부탁을 대신 전하는 사람에게 마무리까지 맡기면 새 약속이 어디서 어긋났는지 놓치기 쉬워요.',
  },
  식상: {
    question: '직원이 “이대로 내보내도 될까요?” 묻는다면?',
    scene: '하는 법을 묻는 직원에게 설명을 시작했다가 어느새 직접 마무리하고 계신가요? 대표님이 옆에 없는 날에도 같은 솜씨가 나오려면 무엇을 보여 줘야 할까요?',
    keep: '손님에게 건네도 되는 것과 한 번 더 살펴야 하는 것을 나란히 보여 주세요. 그 둘의 차이를 직원도 자기 말로 설명할 수 있어야 대표님이 하던 확인을 이어받을 수 있습니다.',
    handoff: '“이번에는 먼저 해 보고, 손님이 가장 좋아할 부분과 걱정되는 부분을 하나씩 골라 주세요.” 담당자가 짚은 곳이 대표님과 같다면 다음번에는 그 자리에서 끝내도록 맡겨 보세요.',
    returnWhen: '손님이 새로 원한 것 때문에 처음 정한 수준으로는 부족해졌을 때 다시 나서세요. 어떻게 다르게 해 줄지 합의하고 나면 마무리는 처음 맡았던 사람이 해도 됩니다.',
  },
  재성: {
    question: '견적 두 장에서 어떤 줄에 표시해 달라고 할까요?',
    scene: '두 거래처가 같은 금액을 불렀는데 한쪽에만 빠진 비용이 먼저 눈에 들어오시나요? 그 비용이 실제로 얼마인지 알아보는 일까지 직접 하고 있지는 않나요?',
    keep: '받을 금액이 달라지지 않아도 받을 날이 바뀌면 손에 쥘 돈은 달라집니다. 언제까지 받아야 다음 달 약속을 지킬 수 있는지 대표님이 먼저 짚어 주세요.',
    handoff: '“두 곳에서 제시한 금액 옆에 언제 입금되는지 적어 주세요. 그날까지 우리 쪽에서 먼저 낼 돈도 적어 주시고요.” 이러면 담당자도 두 조건의 차이를 바로 설명할 수 있어요.',
    returnWhen: '입금일을 미뤄 주면 다른 곳에 줄 돈이 모자라거나, 값을 깎아 주면 다음번에도 같은 값으로 받아야 할 때는 대표님이 판단할 차례입니다.',
  },
  관성: {
    question: '오늘 안에 끝나지 않는 일을 직원이 먼저 알았다면?',
    scene: '일정표에 담당자가 비어 있는 칸을 보면 내 이름부터 넣으시나요? 책임지고 싶었던 일이 어느새 매번 직접 해야 하는 일로 굳어질 수 있어요.',
    keep: '평일 저녁에 들어온 요청을 누가 확인하고 언제까지 답할지 먼저 정하세요. 당장 해결하기 힘든 일도 손님은 언제 다시 연락이 올지 알면 기다릴 수 있습니다.',
    handoff: '“오늘 안에 끝낼 수 없으면 손님에게 먼저 사정을 알리고 다시 연락할 시간을 잡아 주세요.” 한 사람이 연락부터 마무리까지 맡아야 같은 설명을 되풀이하지 않습니다.',
    returnWhen: '이미 다른 사람과 한 약속까지 미뤄야 한다면 대표님도 함께 순서를 다시 정하세요. 한 사람의 일정 안에서 풀리는 일은 원래 맡은 사람에게 두는 편이 좋습니다.',
  },
  인성: {
    question: '어제 들은 말과 오늘 받은 글이 다를 때 누가 답할까요?',
    scene: '다들 회의를 끝낸 뒤에도 손님이 보낸 문장의 뜻이 마음에 걸리시나요? 어디서 의견이 갈리는지 좁히고 나면 혼자 읽어야 할 내용이 줄어듭니다.',
    keep: '전화로 들은 내용과 글로 받은 조건이 조금 다르다면 어느 차이가 손님의 선택까지 바꿀지 대표님이 골라 보세요. 그 질문에 필요한 근거부터 모으면 됩니다.',
    handoff: '“지난번 손님께 안내한 내용과 오늘 받은 답에서 서로 다른 문장만 골라 주세요.” 그중 이미 설명한 부분을 담당자가 직접 답하게 하면 남는 질문이 분명해집니다.',
    returnWhen: '손님의 답을 듣고도 두 가지로 해석되는 말이 있으면 그때 다시 나서세요. 둘 중 어느 쪽인지에 따라 비용이나 책임이 달라지는 경우부터 확인할 만합니다.',
  },
};

function roleBasis(a: Interpretation) {
  const groups = a.themes.map(t => t.group).join('·');
  const pillars = a.hourKnown ? '생년월일과 태어난 시각' : '태어난 시각을 뺀 생년월일';
  return a.themes.length === 1
    ? `${pillars}에서 ${groups}의 비중이 가장 커, 이 성향이 드러날 만한 일로 풀었습니다.`
    : `${pillars}에서 ${groups}의 비중이 같습니다. 함께 나타난 성향을 각각 살펴볼 수 있습니다.`;
}

export function ceoRoleIntro(a: Interpretation,stage?:OwnerStage) {
  return { ...(stage && {ownerStage:stage}),basis: roleBasis(a), scenes: a.themes.map(t => ({ label: t.label,
    text:stage==='starting'?firstJob[t.group].idea:roleExamples[t.group].scene })) };
}
export type CeoRoleIntro = ReturnType<typeof ceoRoleIntro>;

export function delegationAdvice(a: Interpretation) {
  const role = roleExamples[a.themes[0].group];
  return {
    preview: { first: role.keep, question: role.question },
    steps: [role.handoff, role.returnWhen],
  };
}

export function ceoRoleChapter(c: Chart,stage?:OwnerStage): { preview: PaidPreview; html: string } {
  const a = interpretChart(c);
  const first = a.themes[0];
  const focus = ENTRY_QUESTIONS[CEO_ROLE_FOCUS];
  if(stage==='starting'){
    const hint=startAdvice(first.group,CEO_ROLE_FOCUS);
    return {preview:{cat:'daepyo',ownerStage:stage,sectionMk:focus.mk,question:stageQuestion(stage,CEO_ROLE_FOCUS,focus.question),
      reason:roleBasis(a),advice:hint.preview,excerptTitle:'창업할 때 직접 맡을 일',excerpt:hint.preview.first,next:hint.next},
      html:hint.steps.map(step=>p(step)).join('')};
  }
  const preview: PaidPreview = {
    cat: 'daepyo', ownerStage:stage, sectionMk: focus.mk, question: stageQuestion(stage,CEO_ROLE_FOCUS,focus.question), reason: roleBasis(a),
    advice: delegationAdvice(a).preview,
    excerptTitle: first.label + ' · 대표님이 직접 정할 일', excerpt: roleExamples[first.group].keep,
    next: ['담당자에게 일을 넘길 기준과 실제로 건넬 말', '대표님이 다시 나서서 결정할 상황'],
  };
  const html = a.themes.map(t => {
    const r = roleExamples[t.group];
    return `<div class="interpretation-card"><h3>${escape(t.label)} · 직접 맡을 일</h3>${p(r.keep)}<h3>담당자에게 넘길 때</h3>${p(r.handoff)}<h3>대표님이 다시 나설 때</h3>${p(r.returnWhen)}</div>`;
  }).join('');
  return { preview, html };
}

/** 공통 분석 결과로 모든 대표 사주 장을 작성한다. 결제 게이팅은 buildReport에서 수행한다. */
export function representativeSections(c: Chart, s: Sajeong, seun?: Seun, year?: number): Omit<Section, 'free'>[] {
  const a = interpretChart(c);
  const scenes = ownerScenes(a);
  const annual = periodReading(seun?.rel ?? '');
  const daily = periodReading(s.rel);
  const yearLabel = year ? `${year}년` : '선택 연도';
  const hourNote = a.hourKnown
    ? '입력한 생년월일과 시간을 기준으로 네 기둥을 풀이합니다.'
    : '태어난 시간을 몰라 시주를 제외한 세 기둥만 풀이합니다. 시간이 확인되면 기운의 비중과 종합 해석이 달라질 수 있습니다.';
  const scope = '전통 명리의 상징을 정해진 규칙으로 풀이한 참고 정보입니다. 성격·능력·수익이나 낙찰 결과를 확정하지 않습니다.';
  const note = (text: string) => `<p class="interpretation-note">${escape(text)}</p>`;
  const groupEvidence = GROUPS.map((g, i) => `${g} ${a.counts[i]}자리`).join(' · ');
  const foundation = a.support === 3
    ? '월지의 관계, 지장간의 같은 오행, 드러난 비겁·인성이 함께 확인됩니다. 자신의 기준을 유지하는 근거가 겹친 것으로 읽되, 맡는 일의 양까지 판단하지는 않습니다.'
    : a.support === 0
      ? '월지의 관계, 지장간의 같은 오행, 드러난 비겁·인성에서 받침 근거가 확인되지 않습니다. 능력이 부족하다고 단정하지 않고, 준비와 도움을 확보하는 조건을 먼저 살피는 풀이입니다.'
      : '자신을 받치는 근거가 일부 확인됩니다. 받침과 표현·성과·책임에 쓰는 힘을 함께 살펴야 하므로, 한 가지 개수만으로 강하거나 약하다고 확정하지 않습니다.';
  const hiddenRows = a.hidden.map(b => ({ title: `${b.position} ${ZHI[b.zhi]}`,
    body: b.stems.map((v, i) => `${GAN[v.gan]}(${v.star}${i === b.stems.length - 1 ? ', 본기' : ''})`).join(' · ') }));
  const missing = [
    a.hiddenOnly.length ? `표면에서는 보이지 않는 ${a.hiddenOnly.map(elementName).join('·')} 기운이 지장간에는 있습니다. 이 기운을 완전히 없다고 풀이하지 않습니다.` : '표면에 없는 오행 중 지장간에서 새로 확인되는 오행은 없습니다.',
    a.unobserved.length ? `${a.unobserved.map(elementName).join('·')} 기운은 확인한 글자와 지장간에 나타나지 않습니다. 관련 능력이나 기회가 없다는 뜻은 아닙니다.` : '지장간까지 살피면 다섯 오행이 모두 확인됩니다. 이것만으로 균형이 좋다고 단정하지 않습니다.',
  ];
  return [
    { mk: '器', tier: 'free', t: '일할 때 드러나는 내 기질', html:
      cards(scenes.map(r => ({ title: r.question, body: r.reading }))) +
      p(`나를 나타내는 일간은 ${GAN_KO[c.dGan]}${elementName(c.dayMasterEl)[0]}(${GAN[c.dGan]}${EL[c.dayMasterEl]})입니다. 일간을 뺀 ${a.hourKnown ? 7 : 5}자리 중 ${scenes.map(r => r.group).join('·')}의 비중이 가장 큽니다${scenes.length > 1 ? ' (동률)' : ''}. 태어난 계절은 ${a.season}입니다. 태어난 달을 나타내는 ${ZHI_KO[c.mZhi]}(${ZHI[c.mZhi]})의 중심 기운은 ${a.monthStar}입니다.`, monthScenes[a.monthStar]) +
      note(hourNote) + note(scope) },
    { mk: '診', tier: 'free', t: `사주 구성으로 본 ${a.label}`, html:
      p(moneyBasis(a)) +
      cards(a.themes.map(t => ({ title: `${t.group} · ${t.label}`, body: `강점은 ${t.strength}입니다. 주의할 부분은 ${t.risk}입니다. ${t.action}` }))) + note(groupEvidence) },
    { mk: '軸', tier: 'free', t: '해석의 근거 · 겉의 글자와 안의 기운', html: cards([
      { title: '겉으로 드러난 관계', body: a.visible.map(v => `${v.position} ${GAN[v.gan]}(${v.star})`).join(' · ') },
      { title: '같은 오행을 품은 자리', body: a.roots.length ? `${a.roots.map(b => `${b.position} ${ZHI[b.zhi]}`).join('·')}의 지장간에 일간과 같은 오행이 있습니다. 뿌리의 존재를 확인한 것이며, 개수를 힘의 점수로 환산하지 않습니다.` : '확인한 지장간에서 일간과 같은 오행은 보이지 않습니다. 월지와 다른 글자의 도움을 별도로 살핍니다.' },
      { title: '함께 살핀 근거', body: a.evidence },
    ]) + note('표면 개수는 지지의 대표 오행을 한 번씩 셉니다. 지장간은 별도로 살피며, 표면 개수에 중복해서 더하지 않습니다.') },
    { mk: '核', tier: 'free', t: '종합 해석 · 기본 성향과 시기별 흐름', html: cards([
      { title: '기본 성향 · 태어난 사주', body: a.summary },
      { title: `${yearLabel} · ${annual.label}`, body: `${annual.body} ${annualExample(seun?.rel) || annual.action}` },
      { title: `오늘 · ${daily.label}`, body: `${daily.body} ${daily.action}` },
    ]) + p(seun && seun.rel !== s.rel
      ? `${yearLabel}과 오늘은 서로 다른 주제를 강조합니다. 연간 풀이를 모든 날에 그대로 적용하지 않고, 오늘의 점검 사항을 따로 살핍니다.`
      : '기본 성향은 일을 대하는 방식, 기간별 흐름은 그 시기에 살필 주제입니다. 같은 주제가 겹쳐도 결과가 보장되거나 효과가 배가되는 뜻은 아닙니다.') +
      note('연간·오늘의 흐름은 해당 기간의 천간과 일간의 오행 관계를 기준으로 한 간단한 풀이입니다. 전체 사주의 합·충이나 용신을 확정한 해석은 아닙니다.') },
    { mk: '五', tier: 'full', t: '오행 상세 · 지장간까지 함께 본 구성', teaser: '표면에서 보이지 않는 기운이 지장간에 있는지, 태어난 달과 어떤 관계인지 확인합니다.', html:
      p(`표면 ${a.hourKnown ? '8' : '6'}글자의 분포는 ${c.dist.map((n, i) => `${elementName(i)} ${n}`).join(' · ')}입니다. 개수는 관찰한 구성으로, 좋고 나쁨의 순위가 아닙니다.`) +
      cards(hiddenRows) + p(...missing, `월지 ${ZHI[c.mZhi]}의 본기 ${GAN[a.monthMain]}의 관계는 ${a.monthStar}입니다. ${foundation}`) +
      note('지장간 표는 여기·중기·정기 순서로 표시하며, 본기는 중심 기운입니다. 유파별 표와 적용 방식에 차이가 있어 여기서는 일수별 강도나 용신을 계산하지 않습니다.') },
    { mk: '決', tier: 'full', t: '계약운 · 서명 전 확인할 조건과 내 강점', teaser: scenes.map(r => contracts[r.group].question).join(' '), html:
      scenes.map(r => {
        const deal = contracts[r.group];
        return cards([{ title: deal.question, body: deal.review }, { title: '거래처에 이렇게 물어보세요', body: deal.ask }, { title: '마무리할 때 남길 기록', body: deal.close }]);
      }).join('') + note('일하는 성향을 거래 상황에 대입한 예시예요. 계약의 효력과 위험은 실제 문서와 전문가 검토를 통해 확인하세요.') +
      (a.tensions.length ? p('원국에서 함께 나타난 성향이 계약을 검토할 때 어떤 영향을 줄지 살펴보세요.') : '') +
      a.tensions.map(t => `<div class="interpretation-card"><h3>${escape(t.title)}</h3>${p(t.body)}${note(`근거: ${t.evidence}`)}${p(`적용 방법: ${t.action}`)}</div>`).join('') },
    { mk: '人', tier: 'full', t: '협업 · 성향을 역할로 나누는 방법', teaser: '주도권·표현·책임이 협업에서 어떻게 드러나는지, 역할을 나눌 때 확인할 항목을 살핍니다.', html:
      cards(a.themes.flatMap(t => [{ title: t.label + ' · 직접 챙길 일', body: roleExamples[t.group].keep }, { title: t.label + ' · 어디까지 맡길까요?', body: roleExamples[t.group].handoff }])) +
      cards(scenes.map(r => ({ title: '동업자에게 이렇게 제안해 보세요', body: ownerGuide[r.group].agreement }))) +
      cards([
        { title: '주도권과 협력', body: a.counts[0] >= 2 ? '비겁이 여러 자리에 있어 자기 기준과 동료 관계를 함께 살피는 구성입니다. 의견을 제시하는 역할과 최종 결정권을 나누면 기준의 충돌을 줄이는 데 도움이 됩니다.' : '비겁이 표면에서 두드러지지 않습니다. 독립성이나 협업 능력이 부족하다는 뜻은 아니며, 실제로 편한 역할을 대화로 확인합니다.' },
        { title: '설명과 합의', body: a.counts[1] ? '식상이 보여 표현과 실행을 협업의 자원으로 읽습니다. 설명을 많이 하는 것과 상대가 이해하는 것은 별개이므로 합의한 내용을 짧게 남깁니다.' : '표면에서 식상이 확인되지 않아 표현 방식을 단정하지 않습니다. 말이나 문서 중 편한 방식을 정해 역할을 공유합니다.' },
        { title: '책임의 범위', body: a.counts[3] ? '관성이 있어 기준과 책임을 살핍니다. 책임감이 모든 일을 혼자 맡아야 한다는 뜻은 아니므로, 담당자와 완료 기준을 함께 정합니다.' : '표면에 관성이 없다는 이유로 책임감이 없다고 해석하지 않습니다. 실제 업무에서는 담당자와 완료 기준을 명시합니다.' },
      ]) + note('오행이 부족하다는 이유만으로 특정 성향의 사람을 채용하거나 배제하지 않습니다.') },
    { mk: '財', tier: 'full', t: '금전운 · 일한 만큼 남기려면', teaser: scenes.map(r => r.money).join(' '), html:
      scenes.map(r => cards([{ title: '돈이 새기 쉬운 순간', body: ownerGuide[r.group].margin }, { title: r.money, body: r.example }, { title: '다음 견적을 내기 전에', body: r.check }])).join('') +
      note('실제 수익은 계약 조건과 원가, 대금 회수 내역으로 확인하세요.') },
    { mk: '方', tier: 'full', t: '사업운 · 내 강점을 어떤 일로 팔 수 있을까?', teaser: '내게 맞는 업종과 거래처의 반응에서 다음 일감을 찾는 방법을 살펴봅니다.', html:
      scenes.map(r => cards([
        { title: '내가 값을 받을 만한 일', body: ownerGuide[r.group].offer },
        { title: r.business, body: r.trial },
        { title: '고객에게 건넬 제안 · ' + firstOffers[r.group].name, body: firstOffers[r.group].pitch },
        { title: '제안 후 눈여겨볼 반응', body: firstOffers[r.group].evidence },
        { title: '일을 늘리기 전 따져 볼 부담', body: ownerGuide[r.group].limit },
      ])).join('') +
      (a.leaders.includes(4) ? p('검토를 마칠 기준도 필요해요. 고객의 결정이 달라질 질문을 먼저 적고, 답이 모이면 첫 결과물을 전달해 보세요.') : '') +
      note('업종을 고를 때는 보유 자격과 경험, 실제 수요와 비용도 함께 확인하세요.') },
    { mk: '士', tier: 'full', t: '마무리 · 내 풀이를 적용하는 순서', teaser: '기본 성향과 시기별 풀이를 한 번에 적용하는 순서를 정리합니다.', html:
      cards([{ title: '1. 기본 성향의 조건 확인', body: `${a.summary} ${a.themes.map(t => t.action).join(' ')}` },
        { title: '2. 시기별 점검 항목 구분', body: `${yearLabel}은 ${annual.label}, 오늘은 ${daily.label}로 풀이합니다. 장기 계획과 당일 점검 항목을 구분합니다.` },
        { title: '3. 실제 경험과 대조', body: '풀이가 경험과 맞지 않으면 억지로 끼워 맞추지 않습니다. 일정, 준비 상태, 상대와의 합의처럼 확인할 수 있는 조건을 먼저 살핍니다.' }]) + note(hourNote) + note(scope) },
  ];
}

// 개인 세운을 해마다 달라지는 사업 질문에 대입한다. 회사 설립일 대운과는 구분한다.
type GrowthCase = { ask: string; test: string; risk: string };
const growth: Record<import('./siksin').Star, GrowthCase> = {
  비견: {
    ask: '내가 두 곳을 오가며 일할 수 있을까요?',
    test: '두 곳에서 동시에 전화가 온다고 생각해 보세요. 한쪽에서 대표님이 답할 때까지 기다리지 않아도 되는 결정부터 금액과 예외 조건을 정해 두세요.',
    risk: '두 곳에서 일이 겹쳐 하나를 미뤄야 할 때 어떤 약속부터 지킬지 정해 보세요.',
  },
  겁재: {
    ask: '정규 채용과 외부 협업 중 어디부터 시험할까요?',
    test: '급한 일을 한 번 도와줄 때와 매달 정해진 시간을 함께할 때 들어가는 돈을 따로 적어 보세요. 한 번 도울 때마다 설명을 새로 해야 한다면 그 시간도 셈에 넣을 만합니다.',
    risk: '함께 따낸 일이라면 서로 먼저 쓴 돈을 뺀 뒤 나눌 몫을 계산해 보세요.',
  },
  식신: {
    ask: '주문이 두 배가 되면 어디에서 막힐까요?',
    test: '주문 하나를 받아서 끝낼 때까지 어떤 순서로 움직이는지 적어 보세요. 내가 손을 쓰는 때와 남의 대답을 기다릴 때를 나누면 사람을 더 쓰기 전에 바꿀 순서가 보여요.',
    risk: '반복 주문이 끊겨도 계속 내야 하는 장비 임차료와 유지비를 따로 적어 보세요.',
  },
  상관: {
    ask: '기존 상품을 바꿀까, 새 상품을 낼까?',
    test: '고객이 자주 요청한 변경 한 가지를 별도 옵션으로 제시해 보세요. 좋다는 답을 한 사람과 추가 금액을 내고 선택한 사람을 각각 세어 보면 실제 수요가 보여요.',
    risk: '새 방식을 제안할 때 처음 정한 조건과 충돌하는 부분을 먼저 합의해 보세요.',
  },
  편재: {
    ask: '새 거래처를 한꺼번에 늘려도 될까요?',
    test: '큰 주문 한 건의 첫 지출일과 마지막 입금일을 달력에 표시하세요. 두 번째 거래에 먼저 나갈 돈까지 계산하면 가장 많은 현금이 필요한 때가 보여요.',
    risk: '대금이 한 달 늦게 들어오는 경우에도 급여와 매입 대금을 지급할 수 있는지 확인하세요.',
  },
  정재: {
    ask: '매달 들어오는 돈으로 사람을 더 쓸 수 있을까요?',
    test: '정기 매출에서 매달 나가는 원가와 운영비를 빼 보세요. 가장 큰 고객 한 곳이 갱신하지 않을 때도 고용 비용을 얼마나 충당할 수 있는지 따로 계산해 보세요.',
    risk: '통장에 들어온 돈 중 다음 주문을 준비하는 데 이미 쓸 곳이 정해진 금액을 빼 보세요.',
  },
  편관: {
    ask: '큰 일을 맡을 때 어디까지 책임질 수 있을까요?',
    test: '급한 요청을 받았던 날을 떠올려 보세요. 누가 어떤 일을 멈추고 도왔는지 적어 보면 신규 채용과 긴급 지원 계약 중 어떤 준비가 필요한지 보일 수 있어요.',
    risk: '내가 일을 늦게 끝냈을 때 돌려줄 금액과 함께 상대의 자료 전달 기한도 문서에 남겨 두세요.',
  },
  정관: {
    ask: '큰 고객이 요구하는 기준을 계속 지킬 수 있을까요?',
    test: '거래처가 요구한 증빙을 처음 한 번 제출하는 것과 매달 다시 내는 것으로 나눠 보세요. 두 번째 목록이 길면 계약 기간 전체의 관리 시간을 견적에 포함해 보세요.',
    risk: '대표가 없을 때도 손님이 요청한 확인을 마칠 수 있는 사람이 있는지 살펴보세요.',
  },
  편인: {
    ask: '전문가를 영입하면 어떤 일이 줄어들까요?',
    test: '늦게 발견해서 두 번 하게 된 일을 적어 보세요. 같은 원인이 반복되면 그 부분만 외부 검토를 받아 보고 실제로 줄어든 시간을 비교해 보세요.',
    risk: '한 사람만 아는 작업이 늘지 않도록 검토 기록을 다음 담당자도 읽을 수 있게 남기세요.',
  },
  정인: {
    ask: '경력자를 뽑기 전에 무엇부터 정리할까요?',
    test: '처음 같이할 사람에게 맡길 일을 한 장에 적어 보세요. 그 종이만 보고 해 본 뒤 다시 물어본 부분이 교육과 채용에서 확인할 항목이에요.',
    risk: '자격을 갖추는 비용에 교육을 받는 동안 비워 둘 자리와 대체 인력 비용도 포함하세요.',
  },
};

export function growthAdvice(rhythm: import('./owner-cycle').OwnerCycle) {
  const [first, next] = rhythm.years;
  return {
    preview: {
      first: growth[first.star].test,
      question: first.year + '년에는 어떤 부담을 덜고, ' + next.year + '년에는 무엇을 해 볼까요?',
    },
    steps: [
      first.year + '년에는 ' + growth[first.branchStar].risk,
      next.year + '년 · ' + growth[next.star].ask + ' ' + growth[next.star].test,
    ],
  };
}

export function growthChapter(rhythm: import('./owner-cycle').OwnerCycle) {
  const years = rhythm.years.slice(0, 3);
  const first = years[0];
  const preview: PaidPreview = {
    cat: 'daepyo', sectionMk: '士', question: ENTRY_QUESTIONS['card-growth'].question,
    reason: `${first.year}년 ${first.name} · 천간 ${first.star} · 지지 본기 ${first.branchStar}`,
    advice: growthAdvice(rhythm).preview,
    excerptTitle: growth[first.star].ask, excerpt: growth[first.star].test,
    next: [`${first.year}년 확장할 때 확인할 부담`, ...years.slice(1).map(y => `${y.year}년 · ${growth[y.star].ask}`)],
    action: '3년간 확장과 채용 사례 보기',
  };
  const html = years.map(y => {
    const crossing = rhythm.cycle?.blocks.find(b => b.from.y === y.year);
    return cards([
      { title: `${y.year}년 ${y.name} · ${growth[y.star].ask}`, body: growth[y.star].test },
      { title: `천간 ${y.star} · 지지 본기 ${y.branchStar}`, body: growth[y.branchStar].risk },
      ...(crossing ? [{ title: `${crossing.from.m}월 무렵 ${crossing.ganjiKo} 대운 시작`, body: crossing.tip }] : []),
    ]);
  }).join('');
  return { preview, html: p('입춘부터 이듬해 입춘 전까지를 한 해로 봅니다. 천간으로 올해 던질 질문을, 지지 속 중심 기운으로 함께 확인할 부담을 읽었어요. 확장과 채용은 실제 수요와 현금 흐름을 확인한 뒤 판단하세요.') + html };
}
