import {describe,expect,it} from 'vitest';
import {computeReport} from '../report';
import {paragraphs} from '../report-pdf';
import {chartFromBirth} from '../engine';
import {dateDepth} from '../date-depth';
import {rankCands} from '../bigyo';
import {BIGYO_PURPOSES,BIGYO_LABEL} from '../bigyo-input';
import {BID_CONDITIONS} from '../reading-input';
import {calendarDays,contractPairs} from '../business-window';
import {yearWindow} from '../business-year-calendar';
import {taekilPaidPreview} from '../report-copy';
import {GAN_KO,ZHI_KO} from '../siksin';
import {completedTrios} from '../newyear-trios';

const profile={birth:'1985-05-04',city:'광주',time:'08:10'};
const cands=['2027-02-05','2027-02-08','2027-03-15'];
const key={sajeong:'擇',calendar:'曆詳',calendar_year:'曆年',bigyo:'較詳'} as const;
const cats=Object.keys(key) as (keyof typeof key)[];
const now='2026-12-21';
const c=chartFromBirth(profile.birth,profile.time,'solar',false,profile.city);
const label=({y,m,d}:{y:number;m:number;d:number})=>y+'년 '+m+'월 '+d+'일';
const day=(s:string)=>{const [y,m,d]=s.split('-').map(Number);return {y,m,d};};
const headers=(html:string)=>Array.from(html.matchAll(/<h3>(.*?)<\/h3>/g),x=>x[1]);
const htmlFor=(cat:typeof cats[number],chart=c,on=now)=>dateDepth({...profile,cat,cands},chart,on,2044)[key[cat]];

describe('명식과 실제 일정을 이어 읽는 네 가지 상세 풀이',()=>{
  it('모든 일주에서 시주를 바꾸면 원국 해석이 달라지고 시각이 없으면 일지를 쓴다',()=>{
    for(let i=1;i<=60;i++){
      const date=new Date(Date.UTC(1972,8,i)).toISOString().slice(0,10);
      const [a,b,u]=['08:10','14:15',null].map(t=>chartFromBirth(date,t,'solar',false,profile.city));
      for(const cat of cats){
        const aa=htmlFor(cat,a),bb=htmlFor(cat,b),uu=htmlFor(cat,u);
        expect(aa).toContain(GAN_KO[a.hGan!]+ZHI_KO[a.hZhi!]+' 시주');
        expect(bb).toContain(GAN_KO[b.hGan!]+ZHI_KO[b.hZhi!]+' 시주');
        expect(uu).not.toMatch(/시지 |시주/);
        expect(uu).toContain('출생 시각이 없어');
        expect(aa).not.toEqual(bb);
        for(const html of [aa,bb,uu])expect(html).not.toMatch(/undefined|NaN|null|무조건|보장|수익률|확률|낙찰됩니다|대박/);
      }
    }
  },30000);
  it('다섯 용도 모두 유료 비교의 기존 순서와 시진을 지키며 후보 외 날짜는 추가하지 않는다',()=>{
    const seen=new Set<string>();
    for(const purpose of BIGYO_PURPOSES){
      const rows=rankCands(c,purpose,cands);
      const input={...profile,cat:'bigyo',cands,purpose};
      const html=dateDepth(input,c,now,2027)['較詳'];
      expect(headers(html).slice(1)).toEqual(rows.map(r=>label(day(r.ymd))+' · '+BIGYO_LABEL[purpose]+' 전에'));
      expect(dateDepth({...input,cands:[...cands].reverse()},c,'2028-02-29',2029)['較詳']).toEqual(html);
      for(const row of rows){
        if(!row.weekend&&!row.holiday&&row.goodHours.length)expect(html).toContain(row.goodHours[0].slice(3)+'시');
      }
      seen.add(html);
    }
    expect(seen.size).toBe(5);
    expect(dateDepth({...profile,cat:'bigyo',cands:[cands[1],cands[1],'2027-02-31']},c,now,2027)).toEqual({});
    expect(dateDepth({...profile,cat:'annual'},c,now,2027)).toEqual({});
  });
  it('입찰 조건은 지정한 문구만 쓰며 자유 입력을 전달하지 않는다',()=>{
    const doc=(situation:string)=>dateDepth({...profile,cat:'sajeong',situation,worry:'<x-test>'},c,now,2027)['擇'];
    const scenes=BID_CONDITIONS.map(v=>doc('공사 · '+v));
    expect(new Set(scenes).size).toBe(BID_CONDITIONS.length);
    expect(doc('<x-test>')).not.toMatch(/x-test/);
    expect(doc('<x-test>')).toBe(doc(''));
  });
  it.each(['2026-12-31','2027-01-01','2028-02-29','2027-10-01'])('%s에도 투찰 길일과 계약 3일, 대체일, 연간 절기월을 따로 지킨다',on=>{
    const start=day(on);
    const days=calendarDays(c,start);
    const bid=htmlFor('sajeong',c,on);
    const cases=headers(bid).slice(1);
    const first=taekilPaidPreview(c,start.y,start.m,start.d)!;
    expect(cases).toHaveLength(3);
    expect(first.excerptTitle).toContain(cases[0].split(' · ')[0]);
    for(const [i,title] of cases.entries()){
      expect(days.slice(i*10,i*10+10).some(d=>d.branch!=='충'&&['편인','정인','비견','겁재'].includes(d.star)&&title.startsWith(label(d)))).toBe(true);
    }
    const month=htmlFor('calendar',c,on);
    for(const [i,{pick,other}] of contractPairs(days).entries()){
      expect(headers(month)[i+1]).toContain(label(pick));
      expect(month).toContain('대체일인 '+label(other));
    }
    const year=htmlFor('calendar_year',c,on);
    for(const {month:m} of yearWindow(c,start).rows){
      expect(year).toContain(label(day(m.from))+' '+m.term+'부터 '+m.name+'월 · '+m.star);
      const z=ZHI_KO.indexOf(m.branchName);
      const trio=completedTrios(c,z)[0];
      if(trio&&![c.yZhi,c.mZhi,c.dZhi,c.hZhi].some(v=>v!==null&&Math.abs(v-z)===6)){
        expect(year).toContain(trio.name+' '+trio.kind);
      }
    }
    for(const cat of cats)expect(dateDepth({...profile,cands,cat},c,on,2000)[key[cat]]).toEqual(htmlFor(cat,c,on));
  });
});

describe('유료 일정 상세의 열람 단계와 PDF 문단',()=>{
  it.each(cats)('%s에서 잠근 본문이 구매한 장과 PDF에만 한 번 들어간다',cat=>{
    const input={...profile,cands,cat};
    const read=computeReport(input,2);
    const html=htmlFor(cat,c,read.asOf);
    const doc=read.sections.find(s=>s.mk===key[cat])!;
    expect(doc.html.split(html)).toHaveLength(2);
    const pdf=paragraphs(doc.html).map(p=>p.text);
    for(const h of headers(html))expect(pdf).toContain(h);
    for(const lv of [0,1]){
      const delivered=computeReport(input,lv);
      const open=cat==='sajeong'&&lv===1;
      expect(delivered.sections.find(s=>s.mk===key[cat])?.html).toBe(open?doc.html:'');
      if(!open)expect(JSON.stringify(delivered)).not.toContain(headers(html)[0]);
    }
  },15000);
});
