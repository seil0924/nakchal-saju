import 'server-only';
import { buyerKeyFromCookie } from './buyer';
import { ownerTopics, topicFocus } from './owner-topics';
import { concernOf } from './owner-concern';
import type { ReportInput } from './report';
import type { CatKey } from './report-categories';
import { purchasedInputs, type CheckoutReport } from './store';

const products: readonly CatKey[] = ['daepyo', 'calendar', 'calendar_year', 'duo', 'annual', 'strategy', 'newyear', 'decade'];
const homeQuestions = new Set<string>(ownerTopics.map(([key]) => topicFocus(key)));
const question = (r: ReportInput) => r.focus?.id ?? r.focusId ?? '';
const text = (s?: string | null) => typeof s === 'string' ? s.normalize('NFC').trim() : '';

function oneOwnerBook(input: ReportInput) {
  // 예전 기본 사주에도 같은 상황과 명식의 일곱 고민이 전부 들어 있다.
  const focus = question(input);
  return !focus || focus === 'preview' || homeQuestions.has(focus) || !!concernOf(input.concern);
}

// 대상과 사업 조건이 확실히 같을 때만 구매를 막는다. 고객 확보 경로와 질문 선택 순서는 제외한다.
// 이름은 다른 대상을 구분하는 용도이며, 구매 이력에 접근할 권한을 주지 않는다.
function sameSubject(a: ReportInput, b: ReportInput): boolean {
  if (!a.birth || a.birth !== b.birth) return false;
  const cal = a.cal ?? 'solar';
  if (cal !== (b.cal ?? 'solar') || (cal === 'lunar' && !!a.leap !== !!b.leap)) return false;
  if (a.jari || b.jari || a.cands?.length || b.cands?.length) return false;
  const fields = [
    'name', 'time', 'city', 'gender', 'ownerStage', 'situation', 'worry',
    'partner', 'partnerName', 'ally', 'allyName', 'client', 'clientName', 'legal', 'legalName',
  ] as const;
  return fields.every(key => text(a[key]) === text(b[key]));
}

export function sameReading(a: ReportInput, b: ReportInput): boolean {
  if (a.cat !== b.cat || !products.some(cat => cat === a.cat)) return false;
  const common = a.cat === 'daepyo' && oneOwnerBook(a) && oneOwnerBook(b);
  return (common || question(a) === question(b)) && sameSubject(a, b);
}

// 예전에 산 특별 질문에도 지금은 일곱 고민이 포함된다. 반대로 기본 사주에 없었던
// 별도 질문을 처음 요청하면 허용하고, 같은 특별 질문을 반복하면 같은 한 권으로 본다.
function alreadyCovered(current: ReportInput, prior: ReportInput) {
  if (current.cat === 'daepyo' && prior.cat === 'daepyo' && oneOwnerBook(current)) {
    return sameSubject(current, prior);
  }
  if (prior.cat === 'strategy') {
    if (current.cat === 'duo') return sameSubject(current, prior);
    if (current.cat === 'annual' || (current.cat === 'daepyo' && oneOwnerBook(current))) {
      // 종합에 포함된 개인·연간 풀이는 동업자의 정보 없이 계산한다.
      return sameSubject(current, { ...prior, partner: null, partnerName: undefined });
    }
  }
  return sameReading(current, prior);
}

// 이어 본 풀이에는 이름을 복사하지 않고 종합은 사업 상황을 받지 않는다.
// 이 차이는 본인 확인을 돕는 단서로만 쓴다. 두 값이 모두 있고 서로 다르면 별개다.
function mayOverlap(current: ReportInput, prior: ReportInput): boolean {
  const comparable = { ...prior };
  if (!text(prior.name) || !text(current.name)) comparable.name = current.name;
  if (current.partner && current.partner === prior.partner && (!text(prior.partnerName) || !text(current.partnerName))) {
    comparable.partnerName = current.partnerName;
  }
  if (current.cat === 'daepyo' || current.cat === 'strategy') {
    if (!prior.ownerStage || !current.ownerStage) comparable.ownerStage = current.ownerStage;
    // 대표 사주와 종합은 성별을 생략하고 구매해도 책 안에서 대운을 계산할 수 있다.
    if (!prior.gender && (current.gender === 'M' || current.gender === 'F')) comparable.gender = current.gender;
  }
  return alreadyCovered(current, comparable);
}

type PurchaseMatch = 'matching_purchase' | 'possible_purchase' | null;
export async function purchaseMatch(source: CheckoutReport, cat: CatKey, userId: string | null, t: unknown, buyerKey: string): Promise<PurchaseMatch> {
  if (!products.includes(cat)) return null;
  const owner = !!userId && source.owner === userId;
  const token = !!source.token && source.token !== source.id && source.token === t;
  if (!owner && !token) return null;
  const deviceKey = buyerKeyFromCookie();
  if (!userId && !deviceKey) return null;
  const current = { ...source.input, cat };
  const previous = await purchasedInputs(userId, deviceKey);
  // 정확한 일치는 새 주문 의사를 표시해도 차단한다.
  if (previous.some(prior => alreadyCovered(current, prior))) return 'matching_purchase';

  // 느슨한 비교는 본인 계정의 주문 또는 기존 구매 쿠키와 지금의 구매자가 일치할 때만 한다.
  // 입력한 연락처로 새로 검색하거나, 공용 기기에 남은 다른 구매자의 기록을 안내하지 않는다.
  const account = owner ? userId : null;
  const device = deviceKey === buyerKey ? deviceKey : null;
  if ((!account && !device) || (source.owner && !owner)) return null;
  const candidate = (prior: ReportInput) => mayOverlap(current, prior);
  if (!previous.some(candidate)) return null;
  if (account !== userId || device !== deviceKey) {
    const verified = await purchasedInputs(account, device);
    if (!verified.some(candidate)) return null;
  }
  return 'possible_purchase';
}

// /next는 출생 정보 재사용 권한을 확인한 뒤에만 호출한다. 원래 이름은 비교할 때만 참조하며
// 다음 무료 풀이에 복사하지 않는다. 일치 여부 외에 기존 주문이나 보고서 정보는 반환하지 않는다.
export async function hasOwnedReading(current: ReportInput, userId: string | null, originalName?: string): Promise<boolean> {
  // 주문 폼에서 새로 받은 연락처로는 과거 리포트를 조회하지 않는다.
  const deviceKey = buyerKeyFromCookie();
  if (!userId && !deviceKey) return false;
  const previous = await purchasedInputs(userId, deviceKey);
  const named = originalName && !current.name ? { ...current, name: originalName } : null;
  return previous.some(r => alreadyCovered(current, r) || (!!named && alreadyCovered(named, r)));
}
