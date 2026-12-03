import type { Group, SajangResult } from './sajang';

export const PARTNER_QUESTIONS = {
  'partner-site': '내가 현장을 맡으면, 이번 상대에게 어떤 결정을 맡기는 게 좋을까요?',
  'partner-method': '내가 공법을 제안하면, 이번 상대와 실행 책임은 어떻게 나누는 게 좋을까요?',
  'partner-cost': '견적을 맞춘 다음, 이번 상대와는 어떤 비용부터 합의하는 게 좋을까요?',
  'partner-roles': '양쪽 일정이 어긋날 때, 이번 상대와는 누가 최종 결정을 맡는 게 좋을까요?',
  'partner-terms': '내가 조건을 확인했다면, 이번 상대와는 누가 협의를 마무리하는 게 좋을까요?',
  'partner-change': '내가 방법을 냈을 때, 이번 상대는 결정을 맡아 줄까요?',
  'partner-handover': '내가 첫 공정을 열면, 이번 상대는 어느 일부터 맡는 게 좋을까요?',
} as const;
export type PartnerFocus = keyof typeof PARTNER_QUESTIONS;
export function isPartnerFocus(id: unknown): id is PartnerFocus {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(PARTNER_QUESTIONS, id);
}

// 대등한 회사 간 협정의 유료 본문에도 쓰는 발췌문. 상대를 입력하기 전에는 예시로만 표시한다.
export const PARTNER_EXCERPT = '공종을 나눠 맡았어도 공사가 하루 밀리면 두 회사 지시가 엇갈릴 수 있습니다. 첫 회의에서 “일정 변경을 현장에 최종 전달할 사람”까지 정해 보세요.';

type Moment = { lead: string; detail: string; action: string; basis: string };
export type Partnership = Omit<Moment, 'lead'> & { focusId: PartnerFocus };

const MOMENTS: Record<PartnerFocus, Moment> = {
  'partner-site': {
    lead: '첫 회의가 끝나기도 전에 “제가 현장부터 보고 오죠”라는 말이 먼저 나오시나요?',
    detail: '대표님은 누가 무엇을 해야 할지 막연할 때 먼저 움직여 일을 여는 쪽입니다. 다만 현장을 한 번 다녀온 사람이 다음번 장비 섭외까지 맡은 것으로 여겨질 수 있습니다.',
    action: '현장 확인을 맡는 날, “장비를 부르는 건 어느 쪽에서 하시겠습니까?”까지 묻고 회의를 마쳐 보세요.',
    basis: '명리에서 자기 판단으로 움직이는 힘을 ‘비겁’이라고 합니다. 이 힘이 두드러져 현장에서 첫발을 떼는 역할로 읽었습니다.',
  },
  'partner-method': {
    lead: '다들 막힌 공정만 얘기할 때, 대표님은 종이를 끌어다가 다른 작업 순서를 그려 보시는 쪽인가요?',
    detail: '말로만 오가던 문제를 눈에 보이는 방법으로 바꾸는 데 강한 편입니다. 그 제안이 채택되면 견적 수정과 현장 설명까지 한꺼번에 넘어오기 쉽습니다.',
    action: '공법을 제안할 때 “현장 설명은 제가 하겠습니다. 바뀐 견적을 확인할 분은 누구실까요?” 하고 나눠 보세요.',
    basis: '이 사주에는 익힌 기술을 결과물로 내놓는 ‘식상’이 두드러집니다. 작업 방법을 풀어 보여 주는 일을 강점으로 읽었습니다.',
  },
  'partner-cost': {
    lead: '두 견적의 합계가 같아도 “장비 대기료는 어느 쪽에 넣었지?” 하는 생각이 먼저 드시나요?',
    detail: '대표님은 총액이 얼추 맞는 자리에서도 각자 어떤 비용을 떠올렸는지 짚는 데 강한 쪽입니다. 상대는 이미 합의했다고 여기는데 대표님만 계산서를 다시 펴는 순간이 생길 수 있습니다.',
    action: '다음 견적 회의에서는 합계를 다시 읽기 전에 “하루 늦어지면 장비 대기료는 누가 맡습니까?” 한 가지부터 맞춰 보세요.',
    basis: '이 사주에서 두드러지는 ‘재성’은 일의 값과 몫을 헤아리는 성향으로 풀이합니다. 공동도급에서는 비용 기준을 맞추는 역할로 읽었습니다.',
  },
  'partner-roles': {
    lead: '회의가 끝날 때 수첩에 담당자 이름이 하나 비어 있으면 그냥 덮기 어려우신가요?',
    detail: '대표님은 공정과 사람을 연결해 약속이 지켜지게 하는 데 강한 쪽입니다. 빈칸을 매번 직접 채우면 어느새 두 회사의 일정 확인까지 대표님 몫이 될 수 있습니다.',
    action: '공정표를 돌릴 때 상대 쪽 담당자 한 분이 자기 이름과 회신 날짜를 직접 적게 해 보세요.',
    basis: '맡은 책임과 순서를 챙기는 힘을 명리에서는 ‘관성’이라고 합니다. 그 힘이 두드러져 여러 사람이 지킬 약속을 정리하는 역할로 읽었습니다.',
  },
  'partner-terms': {
    lead: '다들 “그 정도면 됐죠” 하고 서류를 덮을 때, 마음에 걸린 도면 번호를 다시 펼쳐 본 적 있으신가요?',
    detail: '대표님은 작은 표기 차이가 나중에 어떤 일로 돌아올지 짚는 데 강한 쪽입니다. 다만 확인할 곳이 늘면 상대는 합의 자체가 늦어진다고 느낄 수 있습니다.',
    action: '검토 메모 첫 줄에 “오늘 답이 필요한 한 가지”를 적고, 나머지는 누구에게 언제 받을지 정해 보세요.',
    basis: '자료를 익히고 근거를 살피는 힘을 ‘인성’이라 부릅니다. 이 힘이 두드러져 두 회사가 같은 조건을 보고 있는지 확인하는 역할로 읽었습니다.',
  },
  'partner-change': {
    lead: '도면을 펴면 어디부터 손댈지 보이는데, 회의가 끝나면 변경 전화까지 대표님께 오곤 하나요?',
    detail: '대표님은 얽힌 공정의 순서를 풀어 설명하는 데 강한 쪽입니다. “이대로 두면 내일 아침에도 사람들이 기다리겠네” 싶어 건넨 한마디가, 상대에게는 그 일까지 맡겠다는 약속처럼 들릴 수 있습니다.',
    action: '다음 회의에선 “방법은 제가 잡겠습니다. 변경 승인은 어느 분이 맡으실까요?” 하고 한 번 짚어 보세요.',
    basis: '명리에서 기술을 익혀 표현하는 힘을 ‘식상’이라고 합니다. 이 생일에는 그 힘에 역할과 순서를 정리하는 성향도 함께 보여, 공정을 풀어 설명하는 장면으로 읽었습니다.',
  },
  'partner-handover': {
    lead: '다들 서로 눈치를 볼 때 “제가 먼저 해보죠” 하고 현장을 움직이는 쪽인가요?',
    detail: '대표님은 직접 한 번 보여줘서 사람들을 움직이는 데 강한 쪽입니다. 오늘 하루 손 놓고 기다릴 사람들이 눈에 밟혀 첫 공정을 열었는데, 내일 일까지 대표님 전화만 기다린다면 부담이 될 수 있습니다.',
    action: '다음 회의에선 “첫 공정은 제가 열겠습니다. 두 번째부터는 어느 분이 인계를 받으실까요?” 하고 사람을 정해 보세요.',
    basis: '이 생일에는 기술을 직접 펼치는 힘인 ‘식상’과 자기 방식으로 움직이려는 힘인 ‘비겁’이 함께 보입니다. 여럿이 시작을 망설일 때 먼저 시도하는 장면으로 읽었습니다.',
  },
};

const roleByGroup: Record<Group, PartnerFocus> = {
  bi: 'partner-site', sik: 'partner-method', jae: 'partner-cost', gwan: 'partner-roles', in: 'partner-terms',
};

export function readPartnership(boss: SajangResult): { answer: string; partnership: Partnership } {
  let focusId = roleByGroup[boss.type.group];
  if (boss.type.group === 'sik') {
    if (boss.second?.group === 'gwan') focusId = 'partner-change';
    if (boss.second?.group === 'bi' || (!boss.second && boss.counts.bi > 0)) focusId = 'partner-handover';
  }
  const { lead, detail, action, basis } = MOMENTS[focusId];
  return { answer: lead, partnership: { focusId, detail, action, basis } };
}
