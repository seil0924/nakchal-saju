import { BUSINESS_TOPICS, businessTopicOfFocus } from './business-reading';
import { isPartnerFocus, PARTNER_QUESTIONS } from './partnership-reading';

export const CEO_ROLE_FOCUS = 'ceo-role';
export const BID_CHECK = { id: 'bid-check', question: '이번 입찰에서 내가 놓치기 쉬운 건 뭘까?', mk: '擇' } as const;
export const ENTRY_QUESTIONS = {
  'card-growth': { question: '앞으로 3년, 사람을 뽑거나 일을 늘리기 전에 무엇을 살필까요?', mk: '士' },
  'card-contract': { question: '이번 계약에서 서명 전에 무엇을 확인하면 좋을까요?', mk: '決' },
  'card-partner': { question: '동업할 때 어떤 일을 맡고 무엇을 나누면 좋을까요?', mk: '人' },
  'card-money': { question: '내가 일한 만큼 돈을 남기려면 어디부터 살펴야 할까요?', mk: '財' },
  'card-business': { question: '내 강점을 살릴 업종과 첫 시도는 무엇일까요?', mk: '方' },
  ceo: { question: '내가 대표가 된다면 어떤 스타일일까요?', mk: '方' },
  [CEO_ROLE_FOCUS]: { question: '내가 대표라면 어디까지 직접 맡아야 할까?', mk: '人' },
  bi: { question: '내 추진력은 언제 강점이 되고, 언제 무리가 될까요?', mk: '人' },
  sik: { question: '아이디어를 실행하는 힘, 어디까지 직접 맡는 게 좋을까요?', mk: '人' },
  jae: { question: '기회를 알아보는 감각과 감당할 범위는 어떻게 나눌까요?', mk: '財' },
  gwan: { question: '책임감을 살리면서 혼자 짊어지지 않으려면 어떻게 할까요?', mk: '人' },
  in: { question: '꼼꼼한 검토가 실행을 늦추지 않으려면 어떻게 할까요?', mk: '方' },
} as const;
export type Focus = { id: string; question: string; mk: string; open: boolean; answer?: string };
export function entryQuestion(id: unknown, cat?: string, allyOnly = false) {
  if (cat === 'sajeong' && id === BID_CHECK.id) return BID_CHECK;
  const business = businessTopicOfFocus(id);
  if (business) {
    const topic = BUSINESS_TOPICS[business];
    if (topic.cat !== cat) return null;
    return { question: isPartnerFocus(id) ? PARTNER_QUESTIONS[id] : topic.question, mk: business === 'partner' && allyOnly ? '協' : topic.mk };
  }
  if (cat !== 'daepyo') return null;
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(ENTRY_QUESTIONS, id) ? ENTRY_QUESTIONS[id as keyof typeof ENTRY_QUESTIONS] : null;
}
export function firstReadingSection(sections: { mk: string; html: string }[], focus?: Focus | null) {
  const target = focus ? sections.findIndex(s => s.mk === focus.mk && !!s.html) : -1;
  return target >= 0 ? target : sections.findIndex(s => !!s.html);
}

// 결제 완료 후에는 일반 소개 대신 질문과 연결된 구매 본문으로 바로 이동한다.
export function purchasedSection(sections:{mk:string; html:string; free?:boolean; passLock?:boolean}[],focus?:Focus|null) {
  const paid=(s:typeof sections[number])=>!!s.html && (s.free===false || (s.mk==='處' && s.passLock===false));
  const requested=sections.findIndex(s=>s.mk===focus?.mk && paid(s));
  if(requested>=0) return requested;
  const included=sections.findIndex(paid);
  return included>=0?included:firstReadingSection(sections,focus);
}
