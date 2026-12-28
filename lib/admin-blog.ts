import 'server-only';
import { type Visitor, type Session } from './admin-visitors';
import { IDLE, CHANNEL } from './visit';
import { actions, isClick } from './blog-events';
import { posts } from './blog-posts';

export const postIndex = new Map(posts.map(p=>[p.id,p]));
export function allPaths(people:Visitor[], paidReady:boolean, now=Date.now()) {
  return people.flatMap((person, browser)=>person.sessions
    .map(s=>{
      const events = s.flow.flatMap(e=>'screen' in e && e.screen.action ? [e.screen.action] : []);
      const clicks = events.filter(isClick);
      const status = !paidReady ? 'unknown' : s.sales.length ? 'paid' : now-s.last>=IDLE ? 'exit' : 'recent';
      const post = postIndex.get(s.post ?? '') ?? postIndex.get('unknown')!;
      const via = !s.via || s.via==='direct' ? '출처 미전달·직접 열기' : CHANNEL[s.via];
      return {s, browser, events, clicks, status, post, via};
    })).sort((a,b)=>b.s.last-a.s.last);
}
export type Path = ReturnType<typeof allPaths>[number];
export function blogSessions(people:Visitor[],paidReady:boolean,now=Date.now()) {
  return allPaths(people,paidReady,now).filter(p=>p.s.channel==='naver_blog');
}
export function stats(paths:Path[]) {
  const sales=paths.flatMap(p=>p.s.sales);
  const count=(fn:(p:Path)=>boolean)=>paths.filter(fn).length;
  return {
    visits:paths.length, visitors:new Set(paths.map(p=>p.browser)).size,
    clicked:count(p=>!!p.clicks.length), clicks:paths.reduce((n,p)=>n+p.clicks.length,0),
    buyers:new Set(paths.filter(p=>p.status==='paid').map(p=>p.browser)).size,
    ordered:new Set(paths.filter(p=>p.s.orders).map(p=>p.browser)).size,
    orders:count(p=>p.s.orders>0), exits:count(p=>p.status==='exit'), recent:count(p=>p.status==='recent'),
    paid:count(p=>p.status==='paid'), purchases:sales.length, amount:sales.reduce((n,x)=>n+x.amount,0),
  };
}
export function groupPaths(paths:Path[], label:(p:Path)=>string) {
  const rows=new Map<string,Path[]>();
  for (const p of paths) {
    const key=label(p);
    const list=rows.get(key) ?? [];
    list.push(p);
    rows.set(key,list);
  }
  return [...rows].map(([name,list])=>({name,...stats(list)})).sort((a,b)=>b.visits-a.visits);
}
export function byClick(paths:Path[], screenName?:(screen:Session['first'])=>string) {
  const rows=new Map<string,{hits:number;visits:number;paid:number}>();
  for (const p of paths) {
    const seen=new Set<string>();
    let current=p.s.first;
    for(const e of p.s.flow) {
      if(!('screen' in e)) continue;
      const code=e.screen.action;
      if(!code) {current=e.screen;continue;}
      if(!isClick(code)) continue;
      const a=screenName ? screenName(current)+' → '+actions[code] : code;
      const row=rows.get(a) ?? {hits:0,visits:0,paid:0};
      row.hits++;
      if (!seen.has(a)) {
        row.visits++;
        if (p.status==='paid') row.paid++;
        seen.add(a);
      }
      rows.set(a,row);
    }
  }
  return [...rows].sort((a,b)=>b[1].visits-a[1].visits || b[1].hits-a[1].hits);
}
export function lastPage(s:Session) {
  for(let i=s.flow.length-1;i>=0;i--) {
    const e=s.flow[i];
    if ('screen' in e && !e.screen.action) return e.screen;
  }
  return s.first;
}
