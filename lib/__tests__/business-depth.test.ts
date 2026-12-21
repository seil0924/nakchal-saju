import { purchasedSection } from '../reading-focus';
import { purchaseGuide } from '../purchase-guide';
import {expect,it} from 'vitest';
import {chartFromBirth} from '../engine';
import {ownerCycle} from '../owner-cycle';
import {ownerStory,storyBlock} from '../owner-story';
import {shortlist,TYCOONS} from '../tycoon';
import {founderLens,meetings,meetingPrompts} from '../founder-lens';
import {computeReport} from '../report';
import {weekBrief} from '../weekly-brief';
import {weekSignals} from '../today-ilgan';
import {cashRunway} from '../cash-runway';
import {CAT_INFO} from '../report-categories';
import {timingCheck} from '../business-timing';

const input={birth:'1993-09-24',gender:'M' as const,time:'09:20',city:'안양',partner:'1994-11-24'};
const chart=chartFromBirth(input.birth,input.time,'solar',false,input.city);
const cycle=ownerCycle(input,chart,'2026-12-13');
it('생시 보정, 십성과 실제 대운·세운을 연결한다',()=>{
  const s=ownerStory(chart,cycle);
  expect(s.title).toContain('무신');
  expect(s.basis).toContain('상관');
  expect(s.timing).toContain('무오');
  expect(s.timing).toContain('병오');
  expect(s.transition).toContain('대운과 올해');
  expect(timingCheck('정재','정관')).not.toEqual(timingCheck('정관','정재'));
  expect(storyBlock('<b>','<img>')).not.toContain('<img>');
});
it.each([['duo',3900,4],['annual',9900,5],['strategy',14900,16]] as const)('%s의 미결제 응답과 전체 본문을 구분한다',(cat,amount,count)=>{
  expect(CAT_INFO[cat].price).toBe(amount);
  const paid=computeReport({...input,cat},2);
  const full=paid.sections.filter(s=>!s.free);
  expect(full).toHaveLength(count);
  expect(full.every(s=>s.html && !/undefined|NaN|\[object Object\]/.test(s.html))).toBe(true);
  expect(paid.months?.length).toBe(cat==='strategy'?12:undefined);
  for(const level of [0,1]){
    const preview=computeReport({...input,cat},level);
    expect(preview.sections.filter(s=>!s.free).every(s=>!s.html)).toBe(true);
    expect(JSON.stringify(preview)).not.toMatch(/반품 대비 60만|매출이 큰 거래부터|30일 · 첫 유료 실험/);
    expect(preview.months).toBeUndefined();
  }
  if(cat!=='duo'){
    const rows=full.filter(s=>/^年[一二三四]$/.test(s.mk));
    expect(rows).toHaveLength(4);
    for(const r of rows) for(const topic of ['사업운','금전운','계약운','동업운'])expect(r.html.split(topic+' · ')).toHaveLength(4);
  }
});
it('동업 비교는 출생 시간을 양쪽 모두 제외한다',()=>{
  const read=(time:string)=>computeReport({...input,time,cat:'duo'},2).sections.map(s=>s.html);
  expect(read('01:03')).toEqual(read('13:27'));
  for(const cat of ['duo','strategy'])expect(()=>computeReport({...input,cat,partner:''},0)).toThrow();
});
it('공개 인물 전원과의 지정 비교가 동률과 실제 일치 항목을 보존한다',()=>{
  for(const t of TYCOONS){
    const pick=shortlist(chart,t.name).challenge!;
    const lens=founderLens(pick);
    expect(pick.name).toBe(t.name);
    expect(lens.common.length).toBe(pick.count);
    expect(lens.peer.split(' · ').length).toBe(lens.peerBasis.split('·').length);
    for(const m of meetings){
      const prompts=meetingPrompts(lens.peerBasis,m);
      expect(prompts.length).toBeGreaterThan(0);
      expect(prompts.every(q=>q.title && q.text)).toBe(true);
    }
  }
});
it('열 일간의 주간 브리핑은 연도를 넘어 7일 4개 질문씩 보여준다',()=>{
  for(let i=0;i<10;i++){
    const week=weekBrief(weekSignals(i,'2026-12-29'));
    expect(week[6].ymd).toBe('2027-01-04');
    for(const d of week)expect(new Set(d.actions).size).toBe(4);
  }
});
it('지연이 누적되어도 이전 달 입금만 반영한다',()=>{
  const c=cashRunway(['30','60','45','25','30','50','40'])!;
  expect(c.rows.map(r=>r.late)).toEqual([-15,15,0]);
  expect(c.rows.map(r=>r.planned)).toEqual([45,40,50]);
  expect(c.shortage).toBe(15);
  expect(c.first).toBe(30);
  for(const v of ['-1','1e2','1.5','','999999999999'])expect(cashRunway(Array(7).fill(v))).toBeNull();
});

it('구매 직후 무료 소개를 건너뛰고 질문과 관련된 유료 본문으로 이동한다',()=>{
  expect(Object.keys(purchaseGuide).sort()).toEqual(Object.keys(CAT_INFO).sort());
  for(const cat of ['duo','annual','strategy','daepyo']){
    const r=computeReport({...input,cat},2);
    const first=r.sections[purchasedSection(r.sections)];
    expect(first.free).toBe(false);
    expect(first.html.length).toBeGreaterThan(0);
  }
  const r=computeReport({...input,cat:'daepyo',focusId:'card-money'},2);
  expect(r.sections[purchasedSection(r.sections,r.focus)].mk).toBe('財');
});
