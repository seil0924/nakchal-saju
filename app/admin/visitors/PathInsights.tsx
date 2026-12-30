import React from 'react';
import type { Activity } from '@/lib/admin-visitors';
import { actions, isClick } from '@/lib/blog-events';
import { type Screen } from '@/lib/visit';
import { byClick, groupPaths, lastPage, stats, type Path } from '@/lib/admin-blog';
import { pageOf } from '../views/page-name';

const n=(v:number)=>v.toLocaleString('ko-KR');
const pct=(a:number,b:number)=>b?Number((100*a/b).toFixed(1))+'%':'—';
export const screen=(s:Screen)=>pageOf(s.kind,s.slug??null).name;

export function describe(e:Activity) {
  if('sale' in e) return '결제 완료 · '+e.sale.item+' '+n(e.sale.amount)+'원';
  if('order' in e) return '서버 주문 생성';
  const a=e.screen.action;
  return a ? (isClick(a)?'클릭 · ':'진행 · ')+actions[a] : '화면 · '+screen(e.screen);
}
function end(p:Path) {
  const final=p.s.flow.at(-1);
  const page=screen(lastPage(p.s));
  return final && !('screen' in final && !final.screen.action) ? page+' → '+describe(final) : page;
}
function List({title,rows,empty}:{title:string;rows:[string,string][];empty:string}) {
  return <section className="acard"><div className="h"><h2>{title}</h2></div>
    {!rows.length?<div className="empty">{empty}</div>:<ul className="blog-list">
      {rows.map(([label,value])=><li key={label}><span>{label}</span><strong>{value}</strong></li>)}
    </ul>}
  </section>;
}

export function PathInsights({paths,ready,blog=false}:{paths:Path[];ready:boolean;blog?:boolean}) {
  const total=stats(paths);
  const exits=groupPaths(paths.filter(p=>p.status==='exit'),end);
  const steps:[string,number][]=[
    ['방문',total.visits],['주요 버튼 클릭',total.clicked],
    ['무료 결과',paths.filter(p=>p.events.includes('free_result') || p.events.includes('entry_result')).length],
    ['유료 안내 노출',paths.filter(p=>p.events.includes('preview_view')).length],
    ['리포트 예시 노출',paths.filter(p=>p.events.includes('sample_view')).length],
    ['주문창 열림',paths.filter(p=>p.events.includes('checkout_open')).length],
    ['주문 생성',total.orders],...(ready?[['결제 완료',total.paid] as [string,number]]:[]),
  ];
  const visits=(v:number)=>n(v)+'회';
  const detail=(r:ReturnType<typeof stats>)=>visits(r.visits)+(ready?' · 결제 '+r.paid+'회':'');

  return <>
      <section className="acard"><div className="h"><h2>어디까지 진행했나요?</h2><span>전체 방문 중 각 단계에 도달한 비율</span></div>
        <div className="blog-steps">{steps.map(([label,value])=><div key={label}><span>{label}</span>
          <div><i style={{width:total.visits?pct(value,total.visits):'0%'}}/></div>
          <b>{visits(value)} · {pct(value,total.visits)}</b></div>)}</div>
      </section>
      <div className="blog-grid">
        {blog && <List title="어디서 링크를 열었나요?" empty="기록된 유입이 없습니다." rows={groupPaths(paths,p=>p.via).map(r=>[r.name,detail(r)])}/>}
        {blog && <List title="첫 화면" empty="기록된 화면이 없습니다." rows={groupPaths(paths,p=>screen(p.s.first)).map(r=>[r.name,detail(r)])}/>}
        <List title="어떤 버튼과 링크를 눌렀나요?" empty="기록된 클릭이 없습니다." rows={byClick(paths,screen).map(([name,r])=>[name,n(r.hits)+'회 · 방문 '+r.visits+(ready?' · 결제 '+r.paid:'')])}/>
        <List title="이탈 직전 화면과 행동" empty={ready?'이탈로 추정할 방문이 없습니다.':'결제 원장 확인 불가'} rows={exits.map(r=>[r.name,visits(r.visits)+' · '+pct(r.visits,total.exits)])}/>
      </div>

  </>;
}
