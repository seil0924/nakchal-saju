import 'server-only';
import { buyerKeyFromCookie } from './buyer';
import { ownerTopics, topicFocus } from './owner-topics';
import type { ReportInput } from './report';
import type { CatKey } from './report-categories';
import { purchasedInputs, type CheckoutReport } from './store';

const products: readonly CatKey[] = ['daepyo', 'calendar', 'calendar_year', 'duo', 'annual', 'strategy'];
const homeQuestions = new Set<string>(ownerTopics.map(([key]) => topicFocus(key)));
const question = (r: ReportInput) => r.focus?.id ?? r.focusId ?? '';
const text = (s?: string | null) => typeof s === 'string' ? s.normalize('NFC').trim() : '';

// 대상과 사업 조건이 확실히 같을 때만 구매를 막는다. 고객 확보 경로와 질문 선택 순서는 제외한다.
// 이름은 다른 대상을 구분하는 용도이며, 구매 이력에 접근할 권한을 주지 않는다.
export function sameReading(a: ReportInput, b: ReportInput): boolean {
  if (!a.birth || a.birth !== b.birth || a.cat !== b.cat || !products.some(cat => cat === a.cat)) return false;
  if (a.cat === 'daepyo') {
    // 홈의 네 가지 주제는 한 권이다. CEO 역할·사업 확장 같은 특별 질문은 안내만 한다.
    if (!homeQuestions.has(question(a)) || !homeQuestions.has(question(b))) return false;
  } else if (question(a) !== question(b)) return false;
  const cal = a.cal ?? 'solar';
  if (cal !== (b.cal ?? 'solar') || (cal === 'lunar' && !!a.leap !== !!b.leap)) return false;
  if (a.jari || b.jari || a.cands?.length || b.cands?.length) return false;
  const fields = [
    'name', 'time', 'city', 'gender', 'ownerStage', 'situation', 'worry',
    'partner', 'partnerName', 'ally', 'allyName', 'client', 'clientName', 'legal', 'legalName',
  ] as const;
  return fields.every(key => text(a[key]) === text(b[key]));
}

export async function hasMatchingPurchase(source: CheckoutReport, cat: CatKey, userId: string | null, t: unknown): Promise<boolean> {
  if (!products.includes(cat) || (cat === 'daepyo' && !homeQuestions.has(question(source.input)))) return false;
  const owner = !!userId && source.owner === userId;
  const token = !!source.token && source.token !== source.id && source.token === t;
  if (!owner && !token) return false;

  // 주문 폼에서 새로 받은 연락처로는 과거 리포트를 조회하지 않는다.
  const deviceKey = buyerKeyFromCookie();
  if (!userId && !deviceKey) return false;
  const previous = await purchasedInputs(userId, deviceKey);
  const current = { ...source.input, cat };
  return previous.some(r => sameReading(current, r));
}
