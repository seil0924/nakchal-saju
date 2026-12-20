import { birthDateError, relatedSolarDate, type Calendar } from './reading-input';
import { isPartnerFocus, type Partnership } from './partnership-reading';

export const BUSINESS_TOPICS = {
  annual: {
    question: '이달부터 사업 일정은 어떻게 잡을까요?',
    cat: 'calendar_year', mk: '曆年', product: '사업운 캘린더 · 연간',
    free: '이달과 다음 달의 월운과 일정', paid: '이후 10개월의 월별 일정과 석 달씩 나눈 네 구간의 조언',
  },
  partner: {
    question: '공동도급을 준비할 때 어떤 역할을 맡을까요?',
    cat: 'gunghap', mk: '同', product: '동업·협정 궁합',
    free: '상대와의 궁합 점수와 기본 풀이', paid: '각자 맡을 역할, 부딪히기 쉬운 지점과 협의할 항목',
  },
  schedule: {
    question: '계약 일정을 잡을 때 무엇을 살필까요?',
    cat: 'calendar', mk: '曆詳', product: '이달의 사업운 달력',
    free: '앞으로 30일 달력과 이번 주 풀이', paid: '계약·발표에 참고할 날짜와 주간 풀이',
  },
} as const;
export type BusinessTopic = keyof typeof BUSINESS_TOPICS;
export function isBusinessTopic(key: unknown): key is BusinessTopic {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(BUSINESS_TOPICS, key);
}
export function businessTopicOfFocus(id: unknown): BusinessTopic | undefined {
  if (isBusinessTopic(id)) return id;
  if (isPartnerFocus(id)) return 'partner';
}
export type BusinessBirth = { birth: string; cal: Calendar; leap: boolean };
export function businessBirthError(input: BusinessBirth, today: string): string {
  const { birth, cal, leap } = input;
  return birthDateError(birth, cal, leap) || (relatedSolarDate(birth, cal, leap) > today ? '오늘까지의 생년월일을 선택해 주세요.' : '');
}
export type BusinessSheet = {
  topic: BusinessTopic; asOf: string; name: string; nature: string;
  strong: string; watch: string; annual: string; answer: string;
  partnership?: Partnership;
};
export function isBusinessSheet(value: unknown): value is BusinessSheet {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<BusinessSheet>;
  if (s.partnership !== undefined) {
    const p = s.partnership;
    if (s.topic !== 'partner' || !p || !isPartnerFocus(p.focusId)
      || ![p.detail, p.action, p.basis].every(v => typeof v === 'string' && v.length > 0)) return false;
  }
  return isBusinessTopic(s.topic) && typeof s.asOf === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.asOf)
    && [s.name, s.nature, s.strong, s.watch, s.annual, s.answer].every(v => typeof v === 'string' && v.length > 0);
}
