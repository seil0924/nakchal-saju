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

type RoleExample = { scene: string; keep: string; handoff: string; returnWhen: string };
const roleExamples: Record<(typeof GROUPS)[number], RoleExample> = {
  비겁: {
    scene: '회의에서 다들 서로 눈치를 볼 때 “제가 먼저 해보죠”라는 말이 나오시나요? 첫 방향은 대표님이 정하고, 그다음 한 구간은 맡을 사람의 이름을 정해 보세요.',
    keep: '두 팀이 각자 다른 일을 먼저 하려는 아침이라면, 오늘 어느 현장을 먼저 열지는 대표님이 정할 만합니다. 두 현장에 쓸 수 있는 장비가 한 대뿐일 때처럼 양쪽 사정을 함께 봐야 하는 결정이 대표님 몫입니다.',
    handoff: '우선순위를 정했다면 장비를 부르고 시간을 맞추는 연락은 한 사람에게 모아 보세요. “오전에는 A현장이 먼저입니다. 도착 시간은 현장끼리 맞추고 제게는 결과만 알려주세요”라고 건넬 수 있습니다.',
    returnWhen: '두 현장에서 같은 장비를 다시 요구하거나 먼저 하기로 한 현장의 약속을 바꿔야 할 때 돌아오면 됩니다. 정한 순서대로 일이 굴러가는 동안에는 담당자가 자기 이름으로 마무리하게 두세요.',
  },
  식상: {
    scene: '직원이 방법을 물어보면, 설명하다 어느새 대표님이 공구를 잡고 계신가요? 첫 구간은 직접 보여주고, 같은 작업을 하는 두 번째 구간은 직원 손으로 끝내게 해 보세요.',
    keep: '새 공법을 처음 쓰는 날에는 첫 구간의 마감 상태를 직접 확인해 보세요. 대표님 눈에만 보이는 차이 하나를 사진에 표시하면, 다음 구간부터는 직원도 같은 기준으로 판단할 수 있습니다.',
    handoff: '두 번째 구간에서는 담당자에게 “이 기준으로 마무리해 보고, 손을 다시 봐야 할 곳을 한 군데만 짚어 주세요”라고 맡겨 보세요. 담당자가 기준을 설명할 수 있으면 다음 작업부터는 설명과 확인도 함께 넘길 수 있습니다.',
    returnWhen: '자재나 도면이 바뀌어 첫 구간의 기준을 그대로 쓸 수 없을 때 다시 나서세요. 새 기준만 함께 정하고, 이어지는 반복 작업은 원래 담당자에게 돌려주면 됩니다.',
  },
  재성: {
    scene: '견적 합계는 같은데 한쪽에 빠진 비용이 먼저 눈에 들어오시나요? 어느 조건까지 받아들일지는 직접 정하고, 견적을 한 줄씩 대조하는 일은 담당자에게 맡겨 보세요.',
    keep: '이번 일을 받을 때 지켜야 할 조건 하나를 직접 정해 보세요. “장비 대기료가 생기면 누가 부담하는지 먼저 확인한다”처럼 담당자가 견적서를 보고 판단할 수 있는 기준이면 충분합니다.',
    handoff: '담당자에게 두 견적의 차이를 한 장에 정리해 달라고 해보세요. 항목 이름만 다른 것은 담당자가 맞추고, 실제로 회사 몫이 달라지는 줄에만 표시해 달라고 하면 됩니다.',
    returnWhen: '담당자가 표시한 차이 때문에 처음 합의한 비용 부담이나 지급 시점을 바꿔야 할 때 대표님이 다시 살펴보세요. 같은 기준 안의 확인은 담당자 선에서 마칠 수 있습니다.',
  },
  관성: {
    scene: '공정표에 담당자가 비어 있는 칸을 보면 내 이름부터 넣으시나요? 마지막에 누가 확인할지는 직접 정하고, 날짜별 진행 연락은 그 일을 맡은 사람이 하게 해 보세요.',
    keep: '여러 업체가 이어서 일하는 공정이라면, 다음 팀이 들어와도 되는 조건과 그 판단을 맡을 사람까지 정해 보세요. 이 약속이 있으면 대표님이 현장마다 전화를 돌릴 일이 줄어듭니다.',
    handoff: '각 팀이 자기 칸에 완료 시간과 인계받을 사람을 직접 적도록 맡겨 보세요. “정해진 시간 안이면 다음 팀에 바로 알리고, 시간이 넘어갈 때 저에게 알려주세요”라고 말할 수 있습니다.',
    returnWhen: '한 팀의 지연이 다른 업체와 한 약속까지 바꾸거나, 두 담당자가 서로 상대의 결정이라고 할 때 나서 보세요. 엇갈린 책임을 한 번 정리한 뒤 연락은 다시 담당자에게 넘기면 됩니다.',
  },
  인성: {
    scene: '다들 서류를 덮은 뒤에도 도면의 작은 표시 하나가 마음에 걸리시나요? 해석이 갈리는 조건은 직접 보고, 자료를 모아 서로 다른 부분을 찾는 일은 나눠 보세요.',
    keep: '설계도와 내역서의 작업 범위가 다르게 읽힌다면, 어느 내용을 상대에게 확인해야 하는지 대표님이 정해 보세요. 질문 하나가 분명하면 자료 전체를 혼자 다시 읽을 필요가 줄어듭니다.',
    handoff: '담당자에게는 “두 문서에서 다른 줄과 해당 도면 번호를 한 장에 모아 주세요”라고 부탁해 보세요. 근거가 모인 뒤 함께 답을 고르면 검토와 실행이 이어집니다.',
    returnWhen: '상대의 회신으로도 작업 범위가 두 가지로 읽힐 때 다시 판단해 보세요. 뜻이 분명한 나머지 항목은 미리 정한 시간까지 담당자가 진행하도록 두면 됩니다.',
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
    preview: { first: role.keep, question: '직원에게 어떻게 맡기고, 언제 다시 나서야 할까요?' },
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
    ask: '두 번째 지점에도 내가 있어야 할까요?',
    test: '대표가 자리를 비운 날 고객이 결정을 기다린 횟수를 세어 보세요. 자주 멈추는 한 가지 결정부터 금액 한도와 예외 조건을 정해 맡겨 보는 거예요.',
    risk: '내 결재를 기다린 시간까지 계산해야 새 지점에 필요한 관리 인력이 보여요.',
  },
  겁재: {
    ask: '정규 채용과 외부 협업 중 어디부터 시험할까요?',
    test: '최근 일이 가장 몰린 주와 가장 한산한 주를 비교해 보세요. 두 주에 모두 남는 업무를 적으면 계속 맡길 역할과 한시적인 지원을 구별할 수 있어요.',
    risk: '함께 따낸 일이라면 서로 먼저 쓴 돈을 뺀 뒤 나눌 몫을 계산해 보세요.',
  },
  식신: {
    ask: '주문이 두 배가 되면 어느 공정에서 막힐까요?',
    test: '가장 잘 팔리는 품목 하나를 고르세요. 접수부터 포장까지 각 단계의 실제 작업 시간과 대기 시간을 나눠 적으면 장비를 더 사기 전에 바꿀 순서가 보여요.',
    risk: '반복 주문이 끊겨도 계속 내야 하는 장비 임차료와 유지비를 따로 적어 보세요.',
  },
  상관: {
    ask: '기존 상품을 바꿀까, 새 상품을 낼까?',
    test: '고객이 자주 요청한 변경 한 가지를 별도 옵션으로 제시해 보세요. 좋다는 답을 한 사람과 추가 금액을 내고 선택한 사람을 각각 세어 보면 실제 수요가 보여요.',
    risk: '새 방식을 제안할 때 기존 납품 기준과 충돌하는 부분을 먼저 합의해 보세요.',
  },
  편재: {
    ask: '새 거래처를 한꺼번에 늘려도 될까요?',
    test: '큰 주문 한 건의 첫 지출일과 마지막 입금일을 달력에 표시하세요. 두 번째 거래의 자재비와 겹치는 날까지 계산하면 가장 많은 현금이 필요한 때가 보여요.',
    risk: '대금이 한 달 늦게 들어오는 경우에도 급여와 매입 대금을 지급할 수 있는지 확인하세요.',
  },
  정재: {
    ask: '매달 들어오는 돈으로 사람을 더 쓸 수 있을까요?',
    test: '정기 매출에서 매달 나가는 원가와 운영비를 빼 보세요. 가장 큰 고객 한 곳이 갱신하지 않을 때도 고용 비용을 얼마나 충당할 수 있는지 따로 계산해 보세요.',
    risk: '통장에 들어온 돈 중 다음 납품을 준비하는 데 이미 쓸 곳이 정해진 금액을 빼 보세요.',
  },
  편관: {
    ask: '큰 일을 맡을 때 어디까지 책임질 수 있을까요?',
    test: '급한 요청을 받았던 날을 떠올려 보세요. 누가 어떤 일을 멈추고 도왔는지 적어 보면 신규 채용과 긴급 지원 계약 중 어떤 준비가 필요한지 보일 수 있어요.',
    risk: '납품 지연에 대한 책임이 커지는 만큼 상대의 자료 전달 기한도 문서에 남겨 두세요.',
  },
  정관: {
    ask: '큰 고객이 요구하는 기준을 계속 지킬 수 있을까요?',
    test: '거래처가 요구한 증빙을 처음 한 번 제출하는 것과 매달 다시 내는 것으로 나눠 보세요. 두 번째 목록이 길면 계약 기간 전체의 관리 시간을 견적에 포함해 보세요.',
    risk: '대표가 빠진 날에도 검수표를 완성하고 서명할 수 있는 사람이 있는지 확인하세요.',
  },
  편인: {
    ask: '전문가를 영입하면 어떤 일이 줄어들까요?',
    test: '최근 세 번의 재작업에서 늦게 발견한 문제를 하나씩 적어 보세요. 같은 원인이 반복되면 그 부분만 외부 검토를 받아 보고 실제로 줄어든 시간을 비교해 보세요.',
    risk: '한 사람만 아는 작업이 늘지 않도록 검토 기록을 다음 담당자도 읽을 수 있게 남기세요.',
  },
  정인: {
    ask: '경력자를 뽑기 전에 무엇부터 정리할까요?',
    test: '신입에게 매번 다시 설명하는 작업을 한 장에 적어 보세요. 동료가 그 종이만 보고 해 본 뒤 다시 물어본 부분이 교육과 채용에서 확인할 항목이에요.',
    risk: '자격을 갖추는 비용에 교육을 받는 동안 비워 둘 자리와 대체 인력 비용도 포함하세요.',
  },
};

export function growthAdvice(rhythm: import('./owner-cycle').OwnerCycle) {
  const [first, next] = rhythm.years;
  return {
    preview: {
      first: growth[first.star].test,
      question: first.year + '년에 일을 늘릴 때 어떤 부담을 살피고, 다음 해에는 무엇을 시험할까요?',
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
