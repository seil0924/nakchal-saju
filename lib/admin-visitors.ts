import 'server-only';
import { adminEnabled, supabaseAdmin } from './supabase/admin';
import { kstDayStartIso } from './admin-format';
import { isTestName, testIdsOf } from './admin-test';
import { fetchAll } from './sb-page';
import { VISIT_KIND, type BlogOrigin, type Channel, type Screen } from './visit';
import { fingerprint, stepOf, type Step } from './visit-server';

type Row = { slug:string|null; created_at:string };
type Payment = { payment_id:string; status:string; paid_at:string; amount:number; item:string|null;
  buyer_name?:string|null; user_id?:string|null; report_id?:string|null };
type Sale = { at:string; amount:number; item:string };
export type Activity = {at:string} & ({screen:Screen} | {order:true} | {sale:Sale});
export type Session = BlogOrigin & {channel:Channel; flow:Activity[]; first:Screen; start:number; last:number; orders:number; sales:Sale[]};
export type Visitor = { sessions:Session[]; first:Screen; channel:Channel; last:number; orders:number; sales:Sale[] };
const day = 86400000;

export function summarize(people: Visitor[]) {
  const sales = people.flatMap(p => p.sales);
  return { visitors:people.length, sessions:people.reduce((n,p) => n+p.sessions.length,0),
    ordered:people.filter(p => p.orders).length, buyers:people.filter(p => p.sales.length).length,
    purchases:sales.length, amount:sales.reduce((n,s) => n+s.amount,0) };
}
export function breakdown(people: Visitor[], key: (p: Visitor) => string) {
  const groups = new Map<string,Visitor[]>();
  for (const person of people) {
    const label = key(person);
    const list = groups.get(label) ?? [];
    list.push(person);
    groups.set(label,list);
  }
  return [...groups].map(([label, group]) => ({label, ...summarize(group)}))
    .sort((a,b) => b.visitors-a.visitors || b.buyers-a.buyers);
}

// 한 브라우저의 여러 방문은 합산한다. 주문은 서버에서 만든 연결값과 승인 원장 양쪽이 있어야 인정한다.
export function aggregateVisitors(rows:Row[], payments:Payment[], since:number) {
  const paid = new Map<string,Sale>();
  for (const p of payments) {
    if (p.status !== 'paid' || !(p.amount > 0) || !(Date.parse(p.paid_at) >= since) || isTestName(p.buyer_name)) continue;
    paid.set(fingerprint(p.payment_id), {at:p.paid_at,amount:p.amount,item:p.item || '유료 상품'});
  }
  const groups = new Map<string,Step[]>();
  for (const row of rows) {
    const step = stepOf(row);
    if (!step) continue;
    const key = step.visitor + ':' + step.session;
    const list = groups.get(key) ?? [];
    list.push(step);
    groups.set(key,list);
  }
  const byVisitor = new Map<string,Session[]>();
  const seen = new Set<string>();
  for (const steps of groups.values()) {
    // 빠른 화면 이동으로 DB 도착 순서가 뒤바뀌어도 브라우저 순서를 우선한다.
    steps.sort((a,b) => a.seq-b.seq || Number('order' in a)-Number('order' in b) || Date.parse(a.at)-Date.parse(b.at));
    const entry = steps.find(s => 'screen' in s && !s.screen.action) ?? steps.find(s => 'screen' in s);
    if (!entry || !('screen' in entry)) continue;
    const flow: Activity[] = [];
    const sales: Sale[] = [];
    let orders = 0, last = 0, entryReceived = false;
    for (const s of steps) {
      if ('screen' in s && s.seq===1 && s.screen.first) {
        if (entryReceived) continue;
        entryReceived = true;
      }
      last = Math.max(last,Date.parse(s.at));
      if ('screen' in s) {
        flow.push({at:s.at,screen:s.screen});
        continue;
      }
      if (seen.has(s.order)) continue;
      seen.add(s.order);
      const sale = paid.get(s.order);
      if (Date.parse(s.at) < since && !sale) continue;
      flow.push({at:s.at,order:true});
      orders++;
      if (sale) {
        paid.delete(s.order);
        sales.push(sale);
        last = Math.max(last,Date.parse(sale.at));
      }
    }
    if (last < since) continue;
    for (const sale of sales) {
      const i = flow.findIndex(e => Date.parse(e.at) > Date.parse(sale.at));
      flow.splice(i === -1 ? flow.length : i, 0, {at:sale.at,sale});
    }
    const sessions = byVisitor.get(entry.visitor) ?? [];
    sessions.push({channel:entry.channel,post:entry.post,via:entry.via,first:entry.screen,start:Date.parse(entry.at),last,flow,orders,sales});
    byVisitor.set(entry.visitor,sessions);
  }
  const people: Visitor[] = [];
  for (const sessions of byVisitor.values()) {
    sessions.sort((a,b) => a.start-b.start);
    people.push({sessions,first:sessions[0].first,channel:sessions[0].channel,
      last:Math.max(...sessions.map(s => s.last)), orders:sessions.reduce((sum,s) => sum+s.orders,0),
      sales:sessions.flatMap(s => s.sales)});
  }
  people.sort((a,b) => b.last-a.last);
  return {people, unlinked:paid.size};
}

type DB = ReturnType<typeof supabaseAdmin>;
async function readSales(db:DB, since:string) {
  const payments = await fetchAll<Payment>((a,b) => db.from('payments')
    .select('payment_id,status,paid_at,amount,item,buyer_name,user_id,report_id')
    .eq('status','paid').gt('amount',0).gte('paid_at',since).order('payment_id').range(a,b));
  if (!payments.length) return [];
  const ids = [...new Set(payments.flatMap(p => p.report_id ? [p.report_id] : []))];
  const owners = new Map<string,string>();
  const tests = new Set<string>();
  for (let i=0; i<ids.length; i+=100) {
    const {data,error} = await db.from('reports').select('id,user_id,subject:input->>name').in('id',ids.slice(i,i+100));
    if (error) throw error;
    for (const r of data ?? []) {
      if (isTestName(r.subject)) tests.add(r.id);
      if (r.user_id) owners.set(r.id,r.user_id);
    }
  }
  const staff = testIdsOf(await fetchAll<{id:string;name:string;email:string;role:string}>((a,b) =>
    db.from('profiles').select('id,name,email,role').order('id').range(a,b)));
  return payments.filter(p => !staff.has(p.user_id ?? '') && !staff.has(owners.get(p.report_id ?? '') ?? '') && !tests.has(p.report_id ?? ''));
}

async function readSteps(db:DB, from:string) {
  const rows = await fetchAll<Row>((a,b) => db.from('page_views').select('slug,created_at')
    .eq('kind',VISIT_KIND).gte('created_at',from).order('id').range(a,b));
  if (rows.length >= 200000) throw new Error('visit range exceeded');
  return rows;
}
export async function getVisitors(days:1|7|28) {
  if (!adminEnabled()) return null;
  const since = kstDayStartIso(new Date(Date.now() - (days-1)*day));
  try {
    const db = supabaseAdmin();
    // 자정 이전에 시작된 방문도 주문과 연결할 수 있도록 하루 더 읽는다.
    const [rows, payments] = await Promise.all([
      readSteps(db,new Date(Date.parse(since)-day).toISOString()), readSales(db,since).catch(() => null),
    ]);
    return { ...aggregateVisitors(rows,payments ?? [],Date.parse(since)), since, paidReady: payments !== null };
  } catch { return null; }
}
