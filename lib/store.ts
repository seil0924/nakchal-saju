// lib/store.ts — 저장소 어댑터
// 환경변수(SUPABASE_URL + SERVICE_ROLE_KEY)가 있으면 Supabase를,
// 없으면 인메모리(데모/로컬)를 자동 선택합니다. 둘 다 같은 async API.
import 'server-only';
import { kstYmd } from './kst';
import { createHash } from 'node:crypto';
import { CAT_INFO, type CatKey, isCatKey } from './report-categories';
import type { ReportInput } from './report';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type Order = { item?: string; paymentId: string; reportId: string; amount: number; level: number; status: 'pending' | 'paid' | 'failed' | 'cancelled'; needsReview?: true };

// 승인 응답 유실, 승인 금액 차이, 승인 후 저장 실패는 관리자 확인 전에 새로 청구하지 않는다.
function needsPaymentReview(reason?: string | null) {
  return /^(confirm:|approve_unknown|amount:)/.test(reason ?? '');
}

// ── Supabase 백엔드 (서버 전용 · SERVICE_ROLE) ───────────
let _sb: SupabaseClient | null | undefined;
function sb(): SupabaseClient | null {
  if (_sb !== undefined) return _sb;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!(url && key) && process.env.NODE_ENV === 'production') {
    // 운영인데 Supabase 미구성 → 인메모리 폴백은 요청 간 데이터/결제 유실을 일으킴. 조용히 넘기지 말고 경고.
    console.error('[store] PRODUCTION without Supabase service role · falling back to in-memory (data will NOT persist across requests).');
  }
  _sb = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return _sb;
}
export const backend = () => (sb() ? 'supabase' : 'memory');

// ── 인메모리 백엔드 (폴백) ───────────────────────────────
const g = globalThis as any;
type MemReport = { input: ReportInput; userId: string | null; label?: string; created: number; token?: string };
type SavedChart = { id: string; kind: string; name?: string; birth_date: string; birth_time?: string | null; calendar?: string; is_leap?: boolean };
const memReports: Map<string, MemReport> = g.__reports ?? (g.__reports = new Map());
const memOrders: Map<string, Order & { userId?: string | null }> = g.__orders ?? (g.__orders = new Map());
const memUnlockLvl: Map<string, number> = g.__unlockLvl ?? (g.__unlockLvl = new Map()); // reportId → 0/1/2
const memPasses: Set<string> = g.__passes ?? (g.__passes = new Set());   // 사용자 권한(패스) 키 집합
const memCharts: Map<string, SavedChart[]> = g.__charts ?? (g.__charts = new Map()); // userId → charts
if (g.__seq === undefined) g.__seq = 1000;
const uid = (u?: string | null) => u || 'demo';
// 전역 유니크 id — 서버리스에서 g.__seq++ 카운터는 인스턴스별로 충돌하므로 UUID 사용
const genId = (p: string) => p + ((globalThis.crypto && 'randomUUID' in globalThis.crypto) ? globalThis.crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));

// ── 공개 API (async) ─────────────────────────────────────
export async function saveReport(input: ReportInput, userId?: string, label?: string): Promise<{ id: string; token: string }> {
  const c = sb();
  // 접근 토큰(비회원 리포트 IDOR 방어). 소유자 아니면 이 토큰(?t=)이 있어야 열람 가능.
  const token = (globalThis.crypto && 'randomUUID' in globalThis.crypto)
    ? globalThis.crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  if (c) {
    // access_token 컬럼 포함 insert를 먼저 시도. 컬럼이 아직 없으면(마이그레이션 전) 실패하므로
    // 컬럼 없이 재시도 → 리포트 생성은 절대 깨지지 않음(순서 안전). 이땐 토큰 미저장(레거시 폴백).
    const withTok = await c.from('reports').insert({ input, user_id: userId ?? null, label, access_token: token }).select('id').single();
    if (!withTok.error) return { id: withTok.data.id as string, token };
    const base = await c.from('reports').insert({ input, user_id: userId ?? null, label }).select('id').single();
    if (base.error) throw base.error;
    // 토큰 칸이 없어 저장하지 못했다. 랜덤 토큰을 돌려주면 브라우저만 그 값을 들고 있다가,
    // 나중에 0007(기존 행 토큰 = id 로 백필)을 적용하는 순간 안 맞아 잠긴다. 그래서 id 를 돌려준다.
    return { id: base.data.id as string, token: base.data.id as string };
  }
  const id = genId('r');
  memReports.set(id, { input, userId: userId ?? null, label, created: g.__seq, token });
  return { id, token };
}

// 보관함: 내 리포트 목록
type MyReport = { id:string; label?:string; unlocked:boolean; solo?:boolean;catalogVersion?:2;cat?:CatKey };
export async function listReports(userId?: string): Promise<MyReport[]> {
  if (!userId) return [];
  const c = sb();
  if (c) {
    // 카테고리만 꺼낸다. 입력한 생일과 상대방 정보는 목록에 포함하지 않는다.
    const { data,error } = await c.from('reports').select('id,label,unlock_level,cat:input->>cat,solo:input->>solo,version:input->>catalogVersion')
      .eq('user_id',userId).order('unlock_level',{ascending:false,nullsFirst:false})
      .order('created_at',{ascending:false}).limit(250);
    if (error) throw error;
    return (data ?? []).map(r => ({ id:r.id, label:r.label, unlocked:(r.unlock_level ?? 0)>=1,
      ...(r.solo==='true'&&{solo:true}),...(r.version==='2'&&{catalogVersion:2 as const}),...(isCatKey(r.cat) && {cat:r.cat}) }));
  }
  const out: MyReport[] = [];
  for (const [id, r] of memReports) if (r.userId===userId) {
    out.push({ id, label:r.label, unlocked:(memUnlockLvl.get(id) ?? 0)>=1,
      ...(r.input.solo&&{solo:true}),...(r.input.catalogVersion===2&&{catalogVersion:2 as const}),...(isCatKey(r.input.cat) && {cat:r.input.cat}) });
  }
  return out.reverse();
}

// 저장된 사주/대상
export async function saveChart(userId: string | null, ch: Omit<SavedChart, 'id'>): Promise<void> {
  if (!userId) return;
  const c = sb();
  if (c) { const { error } = await c.from('saved_charts').insert({ user_id: userId, kind: ch.kind, name: ch.name, birth_date: ch.birth_date, birth_time: ch.birth_time, calendar: ch.calendar, is_leap: ch.is_leap }); if (error) throw error; return; }
  const list = memCharts.get(uid(userId)) ?? [];
  const rec = { ...ch, id: genId('c') };
  memCharts.set(uid(userId), [rec, ...list.filter(x => !(x.kind === ch.kind && x.name === ch.name && x.birth_date === ch.birth_date))].slice(0, 24));
}
export async function listCharts(userId?: string): Promise<SavedChart[]> {
  if (!userId) return [];
  const c = sb();
  if (c) { const { data } = await c.from('saved_charts').select('*').eq('user_id', userId ?? '').order('created_at', { ascending: false }).limit(24); return (data as SavedChart[]) ?? []; }
  return memCharts.get(uid(userId)) ?? [];
}

export async function getReport(id: string): Promise<ReportInput | null> {
  const c = sb();
  if (c) {
    const { data, error } = await c.from('reports').select('input,created_at').eq('id', id).maybeSingle();
    if (error) throw error;
    const input=data?.input as ReportInput | undefined;
    if(input && !input.catalogDate && data?.created_at && ['annual','newyear','strategy'].includes(input.cat??'')){
      return {...input,catalogDate:kstYmd(new Date(data.created_at))};
    }
    return input ?? null;
  }
  return memReports.get(id)?.input ?? null;
}

export type CheckoutReport = {
  id: string; input: ReportInput; owner: string | null; token: string | null; level: number;
};

// 결제 준비용 서버 내부 조회. 입력·소유자·레벨을 한 번에 읽으며, 이 객체를 브라우저에 보내지 않는다.
export async function checkoutReport(id: string): Promise<CheckoutReport | null> {
  const c = sb();
  if (!c) {
    const r = memReports.get(id);
    return r ? { id, input: r.input, owner: r.userId, token: r.token ?? null, level: memUnlockLvl.get(id) ?? 0 } : null;
  }
  const row = await c.from('reports').select('input,user_id,access_token,unlock_level').eq('id', id).maybeSingle();
  if (row.error && !['42703', 'PGRST204'].includes(row.error.code)) throw row.error;
  // 토큰 도입 이전 스키마에서는 계정 소유권만 신뢰한다.
  const result = row.error ? await c.from('reports').select('input,user_id,unlock_level').eq('id', id).maybeSingle() : row;
  if (result.error) throw result.error;
  const r = result.data;
  return r ? { id, input: r.input, owner: r.user_id, token: row.data?.access_token ?? null, level: r.unlock_level ?? 0 } : null;
}

// 리포트 소유자 — 실서비스에서 유료 라우트가 본인 확인에 사용
export async function getReportOwner(id: string): Promise<string | null> {
  const c = sb();
  if (c) {
    const { data } = await c.from('reports').select('user_id').eq('id', id).maybeSingle();
    return (data?.user_id as string) ?? null;
  }
  return memReports.get(id)?.userId ?? null;
}

// 소유자 + 접근토큰 조회. access_token 컬럼이 없으면(마이그레이션 전) token=null → 라우트가 기존 동작으로 폴백.
export async function getReportAccess(id: string): Promise<{ owner: string | null; token: string | null }> {
  const c = sb();
  if (c) {
    const { data, error } = await c.from('reports').select('user_id,access_token').eq('id', id).maybeSingle();
    if (!error) return { owner: data?.user_id ?? null, token: data?.access_token ?? null };
    // 구버전의 토큰 열이 실제로 없을 때만 예전 방식으로 조회한다. 일시적인 장애는 별도로 안내한다.
    if (!['42703', 'PGRST204'].includes(error.code)) throw error;
    const legacy = await c.from('reports').select('user_id').eq('id', id).maybeSingle();
    if (legacy.error) throw legacy.error;
    return { owner: legacy.data?.user_id ?? null, token: null };
  }
  const r = memReports.get(id);
  return { owner: r?.userId ?? null, token: r?.token ?? null };
}

// userId — 결제한 회원. 2026-09-17 전에는 넣지 않아서 관리자 화면의 유료 회원·전환율이 늘 0이었다.
export type Buyer = { name: string; phone: string; key: string };
export async function createOrder(reportId: string, amount: number, level: number = 2, userId?: string | null, item?: string | null, buyer?: Buyer | null): Promise<Order> {
  const c = sb();
  // 결제ID는 전역 유니크해야 함(payments.payment_id UNIQUE). 서버리스에서 performance.now()는
  // 워커 시작후 경과시간이라 호출간 충돌 → 중복키(23505). crypto.randomUUID로 항상 유니크 생성.
  const rid = (globalThis.crypto && 'randomUUID' in globalThis.crypto)
    ? globalThis.crypto.randomUUID()
    : Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 12);
  const paymentId = 'pay_' + rid;
  if (c) {
    const isPass = reportId.startsWith('pass:');
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reportId);
    // report_id는 uuid(reports FK)만 허용 — 복채('bokchae') 등 비-uuid는 null 처리(invalid uuid 500 방지)
    const row = { payment_id: paymentId, report_id: (isPass || !isUuid) ? null : reportId, pass_key: isPass ? reportId : null, amount, level, status: 'pending' };
    // item(상품 이름) 컬럼은 0009 마이그레이션 뒤에 생긴다. 없는 환경이면 빼고 다시 넣는다. 기록 때문에 결제가 막히면 안 된다.
    const extra = { ...(item ? { item } : {}), ...(buyer ? { buyer_name: buyer.name, buyer_phone: buyer.phone, buyer_key: buyer.key } : {}) };
    let { error } = await c.from('payments').insert({ ...row, ...extra, ...(userId ? { user_id: userId } : {}) });
    // 구매자 칸(0011)이 없는 환경이면 그것만 빼고 다시(상품 이름은 살린다)
    if (error && buyer) ({ error } = await c.from('payments').insert({ ...row, ...(item ? { item } : {}), ...(userId ? { user_id: userId } : {}) }));
    if (error && item) ({ error } = await c.from('payments').insert(userId ? { ...row, user_id: userId } : row));
    // 회원 프로필이 없는 등으로 user_id 가 걸리면 회원 없이라도 주문은 만든다 — 계측 때문에 결제가 막히면 안 된다.
    if (error && userId) ({ error } = await c.from('payments').insert(row));
    if (error) throw error;
    return { paymentId, reportId, amount, level, status: 'pending' };
  }
  const o: Order = { paymentId, reportId, amount, level, status: 'pending', ...(item && { item }) };
  memOrders.set(paymentId, { ...o, userId });
  if (buyer) memBuyer.set(paymentId, buyer);
  return o;
}

// 통합 무료 리포트에서 뒤늦게 상품을 선택하는 경우에만 적용한다.
// 승인된 주문의 서버 상품명을 쓴다. 취소한 주문이나 다른 탭의 선택은 반영하지 않는다.
function purchasedInput(input: ReportInput | undefined, item: string | undefined, level: number) {
  if(!input||level!==2||!item)return;
  const original=isCatKey(input.cat)?input.cat:undefined;
  const cat=original??(Object.keys(CAT_INFO) as CatKey[]).find(k=>CAT_INFO[k].name===item);
  if(cat&&item===CAT_INFO[cat].name)return {...input,cat,catalogVersion:2 as const,catalogDate:input.catalogDate??kstYmd()};
  if(cat==='strategy'&&input.solo&&item==='대표 세트 1인')return {...input,catalogDate:input.catalogDate??kstYmd()};
  // 개편 전 결제창에서 돌아온 주문의 이름도 인식한다.
  if(!original){
    const legacy:Record<string,CatKey>={'대표 사주':'daepyo','투찰 택일 사주':'sajeong','후보 날짜 비교':'bigyo','발주처 사주':'balju','협정·궁합 사주':'gunghap','자리 사주':'ijeon','사업운 캘린더 · 30일':'calendar','사업운 캘린더 · 연간':'calendar_year'};
    if(Object.prototype.hasOwnProperty.call(legacy,item))return {...input,cat:legacy[item]};
  }
}

// 성별이 비어 있던 무료 보고서에만 구매자가 직접 고른 대운 계산 조건을 기록한다.
export async function setCheckoutGender(report:CheckoutReport,gender:'M'|'F'){
  if(report.level!==0 || report.input.gender)return false;
  const c=sb();
  if(!c){
    const row=memReports.get(report.id);
    if(!row || row.input.gender || memUnlockLvl.get(report.id))return false;
    row.input={...row.input,gender};
    return true;
  }
  const result=await c.from('reports').update({input:{...report.input,gender}})
    .eq('id',report.id).eq('unlock_level',0).is('input->>gender',null).select('id').maybeSingle();
  if(result.error)throw result.error;
  return !!result.data;
}

// 실서비스: KCP 승인응답으로 검증한 실제 금액을 paidAmount로 넘김
export async function confirmOrder(paymentId: string, paidAmount: number): Promise<Order | null> {
  const c = sb();
  if (c) {
    const { data: o, error } = await c.from('payments').select('*').eq('payment_id', paymentId).maybeSingle();
    if (error) throw error;
    if (!o || o.status === 'cancelled' || paidAmount !== o.amount) return null;      // 환불 건과 금액 차이는 승인하지 않는다.
    if (o.status === 'paid') {                            // ★멱등: 이미 처리된 주문은 재처리 없이 반환(재생 방어)
      return { paymentId, reportId: o.report_id ?? o.pass_key, amount: o.amount, level: o.level ?? 1, status: 'paid' };
    }
    // ★언락/이용권 부여를 '먼저', payments=paid 표시는 '마지막'에.
    // 언락 쓰기가 실패하면 status는 'pending'으로 남아 재시도가 전부 재실행된다(Math.max·upsert 멱등).
    // 최악의 경우도 '언락됐지만 paid 미표시'(안전, 재시도로 수렴)이지 '결제됐는데 영구 미언락'(위험)이 아니다.
    const markPaid = async () => { const { error: ep } = await c.from('payments').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('payment_id', paymentId); if (ep) throw ep; };
    const key = o.report_id ?? o.pass_key;
    if (key && String(key).startsWith('pass:')) {
      const { error: e3 } = await c.from('entitlements').upsert({ key }); if (e3) throw e3;   // ★에러 확인(조용한 실패 차단)
      await markPaid();
      return { paymentId, reportId: key, amount: o.amount, level: o.level ?? 1, status: 'paid' };
    }
    if (!o.report_id) {   // 복채 등 언락 대상 없음: 확정만
      await markPaid();
      return { paymentId, reportId: null, amount: o.amount, level: o.level ?? 0, status: 'paid' };
    }
    const lvl = o.level ?? 2;
    const { data: cur, error: readError } = await c.from('reports').select('unlock_level,input').eq('id', o.report_id).single();
    if (readError || !cur) throw readError ?? new Error('report_missing');
    const scoped = purchasedInput(cur.input, o.item, lvl);
    const next = Math.max(cur?.unlock_level ?? 0, lvl);   // 상위 레벨은 유지 (다운그레이드 방지)
    { const { error: e2 } = await c.from('reports').update({ unlock_level: next, ...(scoped && { input: scoped }) }).eq('id', o.report_id); if (e2) throw e2; }
    await markPaid();
    return { paymentId, reportId: o.report_id, amount: o.amount, level: lvl, status: 'paid' };
  }
  const o = memOrders.get(paymentId);
  if (!o || o.status === 'cancelled' || paidAmount !== o.amount) return null;
  if (o.status === 'paid') return o;                     // ★멱등: 재생/중복 승인 방어
  o.status = 'paid';
  delete o.needsReview;
  if (o.reportId.startsWith('pass:')) memPasses.add(o.reportId);
  else {
    const report = memReports.get(o.reportId);
    const scoped = purchasedInput(report?.input, o.item, o.level);
    if (report && scoped) report.input = scoped;
    memUnlockLvl.set(o.reportId, Math.max(memUnlockLvl.get(o.reportId) ?? 0, o.level));
  }
  return o;
}

// 승인까지 못 간 이유를 행에 적어 둔다.
//
// 지금까지 실패 경로가 상태를 안 바꿔서, 결제창을 닫은 것과 손님 돈이 빠져나갔는데
// 우리가 저장에 실패한 것이 관리자 화면에서 똑같이 'pending' 으로 보였다.
// 마지막 경우(why 가 confirm:*)는 상태를 pending 으로 남겨 둔다 — 승인은 났고
// 재시도로 수렴해야 하는 건이라 'failed' 로 덮으면 안 된다.
export async function failOrder(paymentId: string, why: string): Promise<void> {
  const review = needsPaymentReview(why);
  const status = review ? 'pending' : 'failed';
  const c = sb();
  if (c) {
    // fail_reason 컬럼이 아직 없으면(마이그레이션 전) 상태만 남기고 넘어간다.
    // 진단을 붙이려다 결제 흐름을 깨는 것이 제일 나쁘다.
    // 이미 paid 인 주문은 건드리지 않는다. 같은 인증결과가 두 번 들어오면 두 번째의 '중복 거절'이 paid 를 failed 로 덮었다.
    const update = c.from('payments')
      .update({ status, fail_reason: why.slice(0, 200) }).eq('payment_id', paymentId).in('status', ['pending', 'failed']);
    // 늦게 도착한 취소·거절 응답으로 앞서 기록한 승인 보류 사유를 지우지 않는다.
    const withReason = await (review ? update : update.is('fail_reason', null));
    if (!withReason.error) return;
    if (['42703', 'PGRST204'].includes(withReason.error.code)) {
      await c.from('payments').update({ status }).eq('payment_id', paymentId).in('status', ['pending', 'failed']);
    }
    return;
  }
  const o = memOrders.get(paymentId);
  if (!o || o.status === 'paid' || o.status === 'cancelled' || o.needsReview) return;
  o.status = status;
  if (review) o.needsReview = true;
}

export async function getOrder(paymentId: string): Promise<Order | null> {
  const c = sb();
  if (c) {
    const { data } = await c.from('payments').select('*').eq('payment_id', paymentId).maybeSingle();
    return data ? { paymentId, reportId: data.report_id ?? data.pass_key, amount: data.amount, level: data.level ?? 2, status: data.status,
      ...(data.status !== 'paid' && data.status !== 'cancelled' && needsPaymentReview(data.fail_reason) && { needsReview: true as const }) } : null;
  }
  return memOrders.get(paymentId) ?? null;
}

// 이용권 종류('pass:balju:' 등). 보류 주문은 같은 종류 안에서만 찾는다. 다른 이용권의 보류가 이 결제를 막으면 안 된다.
const passKind = (key: string) => key.split(':').slice(0, 2).join(':') + ':';

// 패스의 만료·환불 여부는 활성 이용권으로 판단한다. 과거 완료 주문만으로 새 패스를 막지 않는다.
export async function paymentBlock(target: { reportId: string } | { passKey: string; buyerKey: string }): Promise<'already_paid' | 'payment_pending' | null> {
  const c = sb();
  let orders: Pick<Order, 'status' | 'needsReview'>[];
  if (c) {
    const query = c.from('payments').select('status, fail_reason');
    // 패스 구매 사이에 로그인 상태가 바뀌어도 이전 보류 주문을 찾는다. 두 키 모두 서버가 만든다.
    const { data, error } = await ('passKey' in target
      ? query.like('pass_key', passKind(target.passKey) + '%').or(`pass_key.eq.${target.passKey},buyer_key.eq.${target.buyerKey}`)
      : query.eq('report_id', target.reportId));
    if (error) throw error; // 조회 장애를 미결제로 간주하면 재청구될 수 있다.
    orders = (data ?? []).map(r => ({ status: r.status, ...(needsPaymentReview(r.fail_reason) && { needsReview: true as const }) }));
  } else {
    orders = [...memOrders.values()].filter(o => 'passKey' in target
      ? o.reportId.startsWith(passKind(target.passKey)) && (o.reportId === target.passKey || memBuyer.get(o.paymentId)?.key === target.buyerKey)
      : o.reportId === target.reportId);
  }
  if ('reportId' in target && orders.some(o => o.status === 'paid')) return 'already_paid';
  return orders.some(o => o.status !== 'cancelled' && o.status !== 'paid' && o.needsReview) ? 'payment_pending' : null;
}

export async function reportHasPayment(reportId: string): Promise<boolean> {
  return (await paymentBlock({ reportId })) !== null;
}

// 알림용 결제 요약(lib/notify). 손님 개인정보는 담지 않는다.
export async function paymentSummary(paymentId: string): Promise<{ item: string; amount: number; member: boolean } | null> {
  const c = sb();
  if (!c) { const o = memOrders.get(paymentId); return o ? { item: o.item ?? '리포트', amount: o.amount, member: false } : null; }
  const { data } = await c.from('payments').select('*').eq('payment_id', paymentId).maybeSingle();
  if (!data) return null;
  return { item: String(data.item ?? (data.pass_key ? '발주처 프리미엄 패스' : data.report_id ? '리포트' : '복채')), amount: Number(data.amount ?? 0), member: !!data.user_id };
}

// KCP 거래번호를 남긴다(환불·대사용). tno 칸(0010)이 없으면 조용히 넘어간다 — 기록 때문에 결제가 막히면 안 된다.
export async function recordTno(paymentId: string, tno?: string | null): Promise<void> {
  const c = sb(); if (!c || !tno) return;
  try { await c.from('payments').update({ tno: String(tno).slice(0, 40) }).eq('payment_id', paymentId); } catch { /* noop */ }
}

// ── 구매자(휴대폰 번호) ─────────────────────────────── lib/buyer 참고
const memBuyer: Map<string, Buyer> = g.__nkBuyer ?? (g.__nkBuyer = new Map());

// 결제 계정 또는 기기의 기존 구매자 쿠키로 확인한 최근 완료 건만 비교한다.
// 이름·전화번호·생년월일은 DB 검색 조건으로 사용하지 않는다.
export async function purchasedInputs(userId: string | null, deviceKey: string | null): Promise<ReportInput[]> {
  return (await purchasedReceipts(userId,deviceKey)).map(r=>r.input);
}

export type Receipt = {input:ReportInput; amount:number};
export async function purchasedReceipts(userId:string|null,deviceKey:string|null):Promise<Receipt[]> {
  if (!userId && !deviceKey) return [];
  const c = sb();
  if (!c) {
    return [...memOrders.values()].reverse().filter(o => o.status === 'paid' &&
      ((userId && o.userId === userId) || (deviceKey && memBuyer.get(o.paymentId)?.key === deviceKey)))
      .flatMap(o => {
        const r = memReports.get(o.reportId);
        if (!r || o.level < 2 || (memUnlockLvl.get(o.reportId) ?? 0) < 2) return [];
        return (userId && r.userId === userId && o.userId === userId) ||
          (deviceKey && memBuyer.get(o.paymentId)?.key === deviceKey) ? [{input:r.input,amount:o.amount}] : [];
      });
  }
  // 저장한 보고서의 결제만 읽는다. 100번째 이후의 구매액도 빠지지 않게 페이지를 나눈다.
  const data:unknown[]=[];
  for(let from=0;;from+=100){
    const query = c.from('payments').select('user_id,buyer_key,level,amount,report:reports(input,user_id,unlock_level)')
      .eq('status','paid').eq('level',2).not('report_id','is',null)
      .order('paid_at',{ascending:false}).order('payment_id').range(from,from+99);
    const result=await (userId&&deviceKey?query.or(`user_id.eq.${userId},buyer_key.eq.${deviceKey}`)
      :userId?query.eq('user_id',userId):query.eq('buyer_key',deviceKey));
    if(result.error)throw result.error;
    data.push(...(result.data??[]));
    if((result.data?.length??0)<100)break;
  }
  type Completed = { amount:number; user_id: string | null; buyer_key: string | null; level: number;
    report: { input: ReportInput; user_id: string | null; unlock_level: number } | null };
  return ((data ?? []) as unknown as Completed[]).flatMap(o => {
    const r = o.report;
    if (!r?.input || !(o.level >= 2 && r.unlock_level >= 2)) return [];
    const account = userId && o.user_id === userId && r.user_id === userId;
    const device = deviceKey && o.buyer_key === deviceKey;
    return account || device ? [{input:r.input,amount:o.amount}] : [];
  });
}
// 이 결제의 구매자 열쇠(결제 뒤 쿠키에 둔다)
export async function buyerKeyOfPayment(paymentId: string): Promise<string | null> {
  const c = sb();
  if (!c) return memBuyer.get(paymentId)?.key ?? null;
  const { data, error } = await c.from('payments').select('buyer_key').eq('payment_id', paymentId).maybeSingle();
  return error ? null : ((data as any)?.buyer_key ?? null);
}
// 이 열쇠로 산 것(완료만). '구매한 리포트 찾기'가 쓴다.
export async function purchasesOf(key: string): Promise<{ reportId: string | null; passKey: string | null; item: string; amount: number; paidAt: string | null }[]> {
  const c = sb();
  if (!c) {
    return [...memOrders.values()].filter(o => o.status === 'paid' && memBuyer.get(o.paymentId)?.key === key)
      .map(o => ({ reportId: o.reportId.startsWith('pass:') ? null : o.reportId, passKey: o.reportId.startsWith('pass:') ? o.reportId : null, item: o.item ?? '리포트', amount: o.amount, paidAt: null }));
  }
  const { data, error } = await c.from('payments').select('report_id,pass_key,item,amount,paid_at,status').eq('buyer_key', key).eq('status', 'paid').order('paid_at', { ascending: false }).limit(100);
  if (error) throw error;
  return (data ?? []).map((r: any) => ({ reportId: r.report_id ?? null, passKey: r.pass_key ?? null, item: r.item ?? '리포트', amount: r.amount ?? 0, paidAt: r.paid_at ?? null }));
}
// '구매한 리포트 찾기' 남용 막기: 같은 곳에서 한 시간 limit 번. 넘으면 true. 기록은 한 시간 뒤 지운다.
export async function findTooMany(ipH: string, limit = 10): Promise<boolean> {
  const c = sb(); if (!c || !ipH) return false;
  const since = new Date(Date.now() - 3600_000).toISOString();
  try {
    await c.from('report_find_log').delete().lt('created_at', since);
    const { count } = await c.from('report_find_log').select('ip_hash', { count: 'exact', head: true }).eq('ip_hash', ipH).gte('created_at', since);
    await c.from('report_find_log').insert({ ip_hash: ipH });
    return (count ?? 0) >= limit;
  } catch { return false; }
}
// 보관 기간이 지난 구매자 정보(이름·번호·열쇠)를 지운다. 거래 기록(금액·상태·일시)은 남긴다.
export async function purgeOldBuyers(years = 5): Promise<void> {
  const c = sb(); if (!c) return;
  const before = new Date(Date.now() - years * 365.25 * 86400_000).toISOString();
  try { await c.from('payments').update({ buyer_name: null, buyer_phone: null, buyer_key: null }).lt('created_at', before).not('buyer_key', 'is', null); } catch { /* 칸이 없으면 지울 것도 없다 */ }
}

// 리포트 언락 레벨 (0 무료 · 1 택일팩 · 2 전체)
export async function unlockLevel(reportId: string): Promise<number> {
  const c = sb();
  if (c) {
    const { data, error } = await c.from('reports').select('unlock_level').eq('id', reportId).maybeSingle();
    if (error) throw error;
    return data?.unlock_level ?? 0;
  }
  return memUnlockLvl.get(reportId) ?? 0;
}
export async function isUnlocked(reportId: string): Promise<boolean> {
  return (await unlockLevel(reportId)) >= 1;
}

// ── 사용자 단위 권한(패스) ────────────────────────────────
export const BALJU_PASS_KEY = (userId?: string | null) => 'pass:balju:' + uid(userId);
// 로그인 없이 산 패스는 구매자 열쇠에 붙는다(lib/buyer).
export const BALJU_PASS_BUYER_KEY = (buyerKey: string) => 'pass:balju:b:' + buyerKey;
export async function hasEntitlement(key: string): Promise<boolean> {
  const c = sb();
  if (c) {
    const { data, error } = await c.from('entitlements').select('key').eq('key', key).maybeSingle();
    if (error) throw error;
    return !!data;
  }
  return memPasses.has(key);
}
// 개운 명당 1위 열람권. 발주처 패스와 같은 방식으로 회원이면 계정에, 아니면 구매자 열쇠에 붙는다.
// 열람권은 사주 한 명분이다. 생년월일이 바뀌면 다른 열람권이라, 키 끝에 생년월일 표식을 붙인다.
// 표식은 생년월일을 되돌릴 수 없게 바꾼 값이고 생년월일 자체는 저장하지 않는다.
export const top1BirthTag = (birth: string, cal: string, leap: boolean) =>
  createHash('sha256').update(['top1', birth, cal === 'lunar' ? 'lunar' : 'solar', cal === 'lunar' && leap ? 1 : 0].join('|')).digest('hex').slice(0, 16);
export const TOP1_PASS_KEY = (userId: string | null | undefined, tag: string) => 'pass:top1:' + uid(userId) + ':' + tag;
export const TOP1_PASS_BUYER_KEY = (buyerKey: string, tag: string) => 'pass:top1:b:' + buyerKey + ':' + tag;
export async function hasTop1Pass(userId: string | null | undefined, buyerKey: string | null | undefined, tag: string): Promise<boolean> {
  // 표식 없는 키는 생년월일로 나누기 전(2026-12-24 첫 배포 직후)에 팔린 열람권이다. 그대로 열어 준다.
  if (buyerKey && ((await hasEntitlement(TOP1_PASS_BUYER_KEY(buyerKey, tag))) || (await hasEntitlement('pass:top1:b:' + buyerKey)))) return true;
  if (!userId && sb()) return false;
  return (await hasEntitlement(TOP1_PASS_KEY(userId, tag))) || (!!userId && (await hasEntitlement('pass:top1:' + userId)));
}
export async function hasBaljuPass(userId?: string | null, buyerKey?: string | null): Promise<boolean> {
  if (buyerKey && (await hasEntitlement(BALJU_PASS_BUYER_KEY(buyerKey)))) return true;
  // 운영(DB 연결)에서 비회원은 회원 패스가 없다. 예전엔 'pass:balju:demo' 를 조회해, 데모로 산 패스가 있으면 비회원 전원이 열렸다.
  if (!userId && sb()) return false;
  return hasEntitlement(BALJU_PASS_KEY(userId));
}
