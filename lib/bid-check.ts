import 'server-only';
import type { Chart } from './engine';
import type { PaidPreview } from './paid-preview';
import { BID_CHECK } from './reading-focus';
import { BID_CONDITIONS } from './reading-input';
import { GROUPS, interpretChart } from './saju-interpretation';

// 화면에서 선택한 상황과 생년월일로만 고른다. 자유 입력이나 실제 공고를 분석한 결과로 표시하지 않는다.
const checks = {
  handoff: {
    title: '마지막 제출을 맡을 사람',
    answer: '“서류는 다 됐습니다”라는 말을 들으면 접수까지 끝난 줄 알기 쉽습니다. 지금 마지막 제출을 누를 사람이 누구인지 한 명만 짚어 보세요.',
    excerpt: '둘이 준비한다면 한 사람은 “파일 확인”, 다른 한 사람은 “제출과 접수 확인”을 맡아 보세요. 혼자 준비할 때도 두 일을 따로 적어 두면, 파일을 닫은 뒤 할 일이 보입니다.',
    final: '제출을 맡은 사람이 공고 번호와 접수 표시를 확인하고 나서 “이 건은 접수됐습니다”라고 알려주도록 정해 두세요. 혼자라면 내 제출 내역에서 같은 두 가지를 확인해 보세요.',
  },
  file: {
    title: '실제로 첨부한 파일',
    answer: '바탕화면에는 최종본이 있는데 제출 창에는 어제 파일이 남아 있을 수 있습니다. 첨부 목록에서 파일 이름과 마지막으로 고친 시간을 맞춰 보세요.',
    excerpt: '견적서에서 마지막으로 고친 한 줄을 기억해 두세요. 제출용으로 골라 둔 파일을 다시 열어 그 줄이 반영됐는지 읽으면, 이름이 비슷한 초안을 가려낼 수 있습니다.',
    final: '파일을 바꿨다면 제출 화면의 첨부 목록을 처음부터 한 번 읽어 보세요. 같은 서류의 초안과 최종본이 함께 올라가 있으면 이번 공고에서 요구한 파일만 남기세요.',
  },
  cost: {
    title: '합계를 맞추며 빠뜨린 비용',
    answer: '견적 합계를 여러 번 고치다 보면 “이 비용은 누가 부담하지?” 했던 줄이 묻히기 쉽습니다. 운반비처럼 포함 여부가 애매했던 항목 하나를 공고에서 다시 찾아보세요.',
    excerpt: '견적에서 가장 최근에 손댄 항목 옆에 금액의 근거가 된 조건을 한 줄 적어 보세요. 현장까지 운반하는 조건이라면 견적에 적힌 인도 장소와 공고가 가리키는 장소를 나란히 읽어 보세요.',
    final: '최종 견적에서 그 항목을 찾아 포함 범위와 합계에 반영됐는지 차례로 보세요. 부담 주체가 여전히 모호하면 확인할 문구와 답변을 한곳에 남겨 두세요.',
  },
  evidence: {
    title: '평가 항목을 뒷받침할 자료',
    answer: '설명을 공들여 쓴 항목도 근거가 어느 쪽에 있는지 찾기 어려울 때가 있습니다. 평가표 한 줄을 골라 제출 자료의 몇 쪽에서 확인할 수 있는지 짚어 보세요.',
    excerpt: '평가표에서 실적 하나를 골라 제안서 쪽수와 근거 서류의 파일 이름을 옆에 적어 보세요. 같은 실적을 가리키는지 사업명과 기간을 맞춰 보면 빠진 근거가 드러납니다.',
    final: '제출용으로 묶어 둔 파일만 열고 적어 둔 쪽으로 가 보세요. 편집하면서 쪽수가 밀렸거나 별첨이 빠졌다면 제출 전에 자료와 목록을 함께 고쳐 두세요.',
  },
  qualification: {
    title: '참가 조건에 적힌 기준일',
    answer: '늘 하던 공종이어도 이번 공고가 자격을 확인하는 날짜는 다를 수 있습니다. 참가 조건에서 기준일을 찾아 회사 서류의 날짜와 나란히 놓아 보세요.',
    excerpt: '공고에서 증빙을 요구한 항목 한 줄을 골라 보세요. 무엇을 증명하는 서류인지, 언제 기준으로 보겠다고 쓰여 있는지 두 곳에 밑줄을 그으면 어느 서류를 꺼낼지 분명해집니다.',
    final: '제출할 서류를 열어 회사명과 표시된 날짜를 공고의 해당 줄과 맞춰 보세요. 어떤 날짜를 뜻하는지 모호하면 그 문구를 그대로 적어 공고의 문의처에 확인해 보세요.',
  },
  deadline: {
    title: '검토를 끝내고 접수로 넘어갈 시각',
    answer: '한 줄만 더 보려다가 정작 파일을 올릴 시간이 짧아질 수 있습니다. 공고의 마감 시각 옆에 대표님이 검토를 끝낼 시각도 적어 보세요.',
    excerpt: '공고 마감에서 거꾸로 시간을 짚어 보세요. 파일을 올리고 접수를 확인할 시간을 먼저 비워 두고, 그 앞에 마지막 검토가 끝날 시각을 표시해 보세요.',
    final: '정해 둔 검토 시간이 되면 남은 메모 중 참가 조건이나 필수 서류에 영향을 주는 것부터 보세요. 문장 다듬기는 접어 두고 접수 상태를 확인할 시간을 지키세요.',
  },
  revision: {
    title: '지난 공고와 달라진 조건',
    answer: '지난번 마감 시각이 머릿속에 남아 있을 수 있습니다. 이번 공고를 열고 새 마감 시각을 지난번 메모 옆에 적어 보세요.',
    excerpt: '지난번에 쓰던 서류 목록을 꺼내 이번 공고의 붙임 목록과 나란히 놓아 보세요. 이름이 같은 서식도 작성 기준일이나 요구 항목이 바뀌었는지 한 번 펼쳐 보는 편이 좋습니다.',
    final: '제출 직전에는 화면의 공고 번호와 차수를 이번 공고와 대조하세요. 바뀐 서식이 있었다면 첨부한 파일 안에 새 항목이 채워졌는지까지 확인해 보세요.',
  },
  receipt: {
    title: '제출 뒤 남는 접수 기록',
    answer: '처음에는 파일을 올린 화면과 접수가 끝난 화면이 비슷해 보일 수 있습니다. 공고에서 안내한 제출 방법을 읽고, 어디에서 접수 여부를 확인할지 먼저 찾아 두세요.',
    excerpt: '제출할 곳을 열어 내 제출 내역으로 돌아가는 길을 먼저 확인해 보세요. 접수 확인서를 주는 방식이라면 어디에 저장할지도 미리 정해 두면 좋습니다.',
    final: '제출한 뒤에는 공고 번호와 접수 시각을 내역에서 확인하세요. 화면이 끊겨 접수 여부가 애매하면 기존 내역을 먼저 조회하고, 판단하기 어려울 때는 공고에 적힌 문의처에 확인하세요.',
  },
  scope: {
    title: '말로 맞춘 일의 범위',
    answer: '통화로 들은 부탁 한 가지가 견적 요청서에는 빠져 있을 수 있습니다. 기억나는 추가 작업을 한 줄 적고 요청서에서 같은 내용을 찾아보세요.',
    excerpt: '지난 통화에서 나온 작업 하나를 골라 요청서와 견적서에서 각각 어디에 적혀 있는지 짚어 보세요. 한쪽에만 있다면 그 작업의 범위와 완료 기준을 상대에게 확인할 질문으로 적어 두세요.',
    final: '상대가 확인해 준 범위를 최종 견적에 옮겼다면 제출할 파일에서도 같은 문구를 찾아보세요. 회신과 제출본을 함께 보관하면 다음 협의 때 같은 기준으로 이야기할 수 있습니다.',
  },
} as const;

type CheckKey = keyof typeof checks;
const byCondition: Record<typeof BID_CONDITIONS[number], CheckKey> = {
  '저가경쟁 심함': 'cost', '기술평가 중심': 'evidence', '재입찰': 'revision', '첫 도전': 'receipt', '수의계약': 'scope',
};
const byTheme: Record<typeof GROUPS[number], { check: CheckKey; habit: string }> = {
  비겁: { check: 'handoff', habit: '일을 나눠 맡았다면 옆 사람에게 “여기까지 내가 봤고, 이다음은 누가 보죠?”라고 물어보세요. 혼자 준비할 때는 마친 일 옆에 바로 다음 일 하나를 적어 두세요.' },
  식상: { check: 'file', habit: '손이 먼저 움직일 때는 마지막에 바꾼 한 곳에 표시해 두세요. 제출 직전에 그 자리로 돌아가 완성본에 반영됐는지 보세요.' },
  재성: { check: 'cost', habit: '합계부터 보는 편이라면 숫자를 바꾼 이유도 한 줄 남겨 두세요. 마지막에는 그 이유가 여전히 맞는지부터 보면 됩니다.' },
  관성: { check: 'qualification', habit: '확인한 줄에는 표시를 하고 답이 필요한 한 줄만 비워 두세요. 처음부터 되읽는 수고를 덜고 빈칸에 집중할 수 있습니다.' },
  인성: { check: 'deadline', habit: '자료를 하나 더 열기 전에 “어떤 답을 찾으면 검토를 끝낼까?”를 적어 보세요. 그 답을 찾은 항목부터 덮으면 제출까지 남은 시간이 보입니다.' },
};

export function bidCheckReading(c: Chart, situation: string) {
  const { themes, monthGroup } = interpretChart(c);
  const theme = themes.find(t => t.group === GROUPS[monthGroup]) ?? themes[0];
  const tendency = byTheme[theme.group];
  const parts = situation.split(' · ');
  const condition = BID_CONDITIONS.find(label => parts.includes(label));
  const check = checks[condition ? byCondition[condition] : tendency.check];
  const basis = themes.length === 1 ? `대표님 사주에서 두드러지는 성향은 ‘${theme.label}’입니다.`
    : `대표님 사주에는 ${themes.map(t => t.label).join(', ')} 성향이 함께 보입니다. 이번에는 ‘${theme.label}’에 초점을 맞췄습니다.`;
  const preview: PaidPreview = {
    cat: 'sajeong', sectionMk: BID_CHECK.mk, question: BID_CHECK.question,
    reason: condition ? `‘${condition}’ 상황을 고르셨습니다. ${basis}` : basis,
    excerptTitle: check.title, excerpt: check.excerpt,
    next: [`제출 직전에 다시 볼 것 · ${check.title}`, `${theme.label} 성향에 맞는 확인 습관`, '오늘부터 30일 길일과 날짜별 참고 시간대'],
    action: '내 입찰 점검 순서와 30일 풀이 보기',
  };
  // HTML에는 위에 정의한 고정 문안만 넣는다. 미리보기와 본문의 첫 문단은 같은 값을 쓴다.
  const html = `<div class="interpretation-card"><h3>${check.title}</h3><p>${check.excerpt}</p><h3>제출 직전에</h3><p>${check.final}</p><h3>${theme.label} 성향에 맞는 확인 습관</h3><p>${tendency.habit}</p></div>` +
    '<p class="interpretation-note">먼저 공고의 마감 시각과 참가 조건을 확인하세요. 준비할 시간이 여럿 있다면 아래 30일 달력에서 참고할 날과 시간대를 살펴보세요.</p>';
  return { answer: check.answer, preview, html };
}
