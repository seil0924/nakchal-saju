import { ownerStageOf, type OwnerStage } from './owner-stage';
import { CAT_INFO, isCatKey } from './report-categories';
export const EXTRA_PRODUCTS = {myeongdangTop:'개운 명당 1위 열람권',baljuPass:'발주처 프리미엄 패스',bokchae:'복채'} as const;
export const PRODUCTS = [...Object.keys(CAT_INFO),...Object.keys(EXTRA_PRODUCTS)];
export function productName(cat:string) {
  return isCatKey(cat) ? CAT_INFO[cat].name : EXTRA_PRODUCTS[cat as keyof typeof EXTRA_PRODUCTS];
}
// 한 번의 풀이 여정만 묶는 무작위 값. 이름·생일·전화번호·접근 토큰은 담지 않는다.
export const FUNNEL_KIND = 'funnel_v1';
// 유료 본문에서 새로 시작한 무료 풀이는 원래 주문과 별도로 집계한다.
export const SOURCES = ['home', 'ceo', 'sajang', 'direct', 'tool', 'followup'] as const;
export const EVENTS = ['birth_start', 'birth_complete', 'trait_open', 'sample_view', 'sample_open', 'offer_jump', 'buyer_start', 'card_window', 'entry_result', 'bridge_click', 'input_view', 'free_result', 'preview_view', 'checkout_open', 'checkout_close', 'buyer_invalid', 'consent_missing', 'order_submit', 'report_error',
  'prepare_error', 'window_error', 'approval_error', 'duplicate', 'covered', 'payment_start', 'payment_cancel', 'payment_pending', 'payment_error', 'paid_open'] as const;
export type FunnelEvent = typeof EVENTS[number];
export type Journey = { id: string; source: typeof SOURCES[number]; cat: string; edition?:2|3|4; ownerStage?:OwnerStage };
export function cleanJourney(v: any): Journey | null {
  if (!v || typeof v.id !== 'string' || !/^[a-f0-9]{32}$/.test(v.id) || !SOURCES.includes(v.source)
    || !PRODUCTS.includes(v.cat)) return null;
  const ownerStage = v.cat==='daepyo' ? ownerStageOf(v.ownerStage) : undefined;
  return { id: v.id, source: v.source, cat: v.cat, ...(v.edition===4 ? {edition:4 as const} : v.edition===3 ? {edition:3 as const} : v.edition===2 && {edition:2 as const}), ...(ownerStage && {ownerStage}) };
}
export function encodeEvent(j: Journey, event: FunnelEvent) { return [j.id, j.source, j.cat, event, ...(j.ownerStage ? [j.ownerStage] : []), ...(j.edition ? ['v'+j.edition] : [])].join('.'); }
export function decodeEvent(slug: unknown) {
  if (typeof slug !== 'string') return null;
  const parts = slug.split('.');
  const edition = parts.at(-1)==='v4' ? 4 : parts.at(-1)==='v3' ? 3 : parts.at(-1)==='v2' ? 2 : undefined;
  if (edition) parts.pop();
  if ((parts.length !== 4 && !(parts.length===5 && parts[2]==='daepyo' && ownerStageOf(parts[4]))) || !EVENTS.includes(parts[3] as FunnelEvent)) return null;
  const journey = cleanJourney({ id: parts[0], source: parts[1], cat: parts[2], edition, ownerStage:parts[4] });
  return journey ? { journey, event: parts[3] as FunnelEvent } : null;
}
export type FunnelRow = { slug: string | null; created_at: string };
// 동일 여정·단계의 재전송은 한 번만 센다. 빠진 단계를 추정해서 채우지 않는다.
function funnelGroups(rows: FunnelRow[], paid: Journey[]) {
  const groups = new Map<string, { journey: Journey; stages: Set<string> }>();
  for (const row of rows) {
    const parsed = decodeEvent(row.slug); if (!parsed) continue;
    const key = `${parsed.journey.id}.${parsed.journey.source}.${parsed.journey.cat}`;
    if (!groups.has(key)) groups.set(key, { journey: parsed.journey, stages: new Set() });
    const group=groups.get(key)!;
    // 상황 선택 전의 입력 화면 기록과 연결하되, 집계 기준은 최초 무료 결과로 고정한다.
    if(parsed.event==='free_result' && !group.stages.has('free_result')) group.journey=parsed.journey;
    group.stages.add(parsed.event);
  }
  for (const j of paid) {
    const group=groups.get(`${j.id}.${j.source}.${j.cat}`);
    if(group && (!group.stages.has('free_result') || group.journey.ownerStage===j.ownerStage)) group.stages.add('paid');
  }
  return groups;
}

export function ownerConversions(rows:FunnelRow[], paid:Journey[]) {
  const free = [...funnelGroups(rows,paid).values()].filter(g=>g.journey.cat==='daepyo' && g.stages.has('free_result'));
  return (['starting','running',undefined] as const).map(stage=>{
    const cohort = free.filter(g=>g.journey.ownerStage===stage);
    const count=(event:string)=>cohort.filter(g=>g.stages.has(event)).length;
    return {stage,free:cohort.length,checkout:count('checkout_open'),attempt:count('payment_start'),paid:count('paid')};
  });
}

export function aggregateFunnel(rows: FunnelRow[], paid: Journey[]) {
  const groups=funnelGroups(rows,paid);
  const observed = [...groups.values()];
  return SOURCES.flatMap(source => PRODUCTS.map(cat => {
    const journeys = observed.filter(g => g.journey.source === source && g.journey.cat === cat);
    const count = (stage: string) => journeys.filter(g => g.stages.has(stage)).length;
    const next = (from: string, to: string) => {
      const reached = journeys.filter(g => g.stages.has(from));
      const advanced = reached.filter(g => g.stages.has(to)).length;
      return { from, to, total: reached.length, advanced, missing: reached.length - advanced };
    };
    const byEdition = (edition:1|2|3|4) => {
      const cohort=journeys.filter(g=>g.stages.has('free_result') && (g.journey.edition??1)===edition);
      return {free:cohort.length, checkout:cohort.filter(g=>g.stages.has('checkout_open')).length,
        paid:cohort.filter(g=>g.stages.has('paid')).length};
    };
    const transitions = [];
    // 홈·CEO·도구는 결과에서 바로 주문한다. 별도 입력 링크를 거치는 대표 유형만 연결한다.
    if(source==='sajang') transitions.push(next('entry_result','bridge_click'),next('bridge_click','input_view'));
    if(count('input_view')) transitions.push(next('input_view','free_result'));
    if(cat!=='bokchae') transitions.push(next('free_result','preview_view'),next('preview_view','checkout_open'));
    transitions.push(next('checkout_open','payment_start'),next('payment_start','paid'));
    if(cat!=='bokchae') transitions.push(next('paid','paid_open'));
    return { source, cat, before:byEdition(1), after:byEdition(2), personal:byEdition(3), connected:byEdition(4), freeToPaid: next('free_result','paid'), freeToCheckout: next('free_result','checkout_open'),
      counts: Object.fromEntries([...EVENTS, 'paid'].map(e => [e, count(e)])), transitions };
  }));
}
