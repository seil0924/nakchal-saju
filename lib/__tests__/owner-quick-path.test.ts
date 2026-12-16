import { describe, it, expect } from 'vitest';
import { POST as card } from '@/app/api/card/route';
import { POST as twin } from '@/app/api/twin/route';
import { POST as compare } from '@/app/api/biz-check/route';
import { computeReport } from '../report';
import { businessExamples } from '../owner-advice';
import { birthReading } from '../owner-fortune';
import { chartFromBirth } from '../engine';
import { purchasedSection } from '../reading-focus';
import { ownerTopics, topicFocus } from '../owner-topics';

const samples = [
  { birth:'1974-04-16', cal:'solar', leap:false, time:'09:20', city:'안양' },
  { birth:'1969-12-05', cal:'lunar', leap:false },
  { birth:'1972-03-01', cal:'solar', leap:false },
] as const;
const request=(body:unknown)=>new Request('http://localhost/',{method:'POST',body:JSON.stringify(body)});

describe('50대 사업자 · 첫 결과에서 바로 여는 대표 사주',()=>{
  it('사업운은 다섯 기질별로 운영 중인 대표와 예비 창업자의 사례를 구분하고 구매 후에만 보인다',()=>{
    const seen = new Set<string>();
    for (let d=1;d<=28;d++) {
      const birth='1980-05-'+String(d).padStart(2,'0');
      const group=birthReading(chartFromBirth(birth,null)).group;
      if(seen.has(group)) continue;
      seen.add(group);
      const data={birth,cat:'daepyo',focusId:'card-business'};
      const free=computeReport(data,0);
      const paid=computeReport({...data,focus:free.focus},2);
      const chapter=paid.book!.chapters.find(c=>c.label==='사업운')!.paragraphs;
      const {running,starting}=businessExamples[group];
      expect(chapter).toContain('이미 사업을 운영 중이라면 · '+running);
      expect(chapter).toContain('창업을 준비 중이라면 · '+starting);
      expect(JSON.stringify(free)).not.toContain(running);
      expect(JSON.stringify(free)).not.toContain(starting);
      expect(paid.book?.question).toBe(free.focus?.question);
    }
    expect(seen.size).toBe(5);
  });
  it('같은 생일이라도 사업 상황별로 네 가지 질문과 조언, 유료 여덟 장을 분리한다',async()=>{
    const input=samples[0];
    const reports=[];
    for(const ownerStage of ['starting','running'] as const){
      const result=await (await card(request({...input,ownerStage}))).json();
      const ceo=await (await twin(request({...input,ownerStage}))).json();
      for(const focusId of [...ownerTopics.map(([topic])=>topicFocus(topic)),'ceo-role']){
        const data={...input,cat:'daepyo',ownerStage,focusId};
        const free=computeReport(data,0);
        const paid=computeReport({...data,focus:free.focus},2);
        const preview=focusId==='ceo-role'?ceo.leadership.examples[focusId]:result.examples[focusId];
        expect(free.purchasePreview).toEqual(preview);
        expect(paid.book?.question).toEqual(free.focus?.question);
        expect(paid.book?.advice.preview).toEqual(preview.advice);
        expect(free.book).toBeUndefined();
        for(const step of paid.book!.advice.steps){
          expect(JSON.stringify(free)).not.toContain(step);
          expect(JSON.stringify(result)).not.toContain(step);
        }
        expect(JSON.stringify(paid.book)).not.toContain(ownerStage==='starting'?'이미 사업을 운영 중이라면':'창업을 준비 중이라면');
      }
      reports.push({result,book:computeReport({...input,cat:'daepyo',ownerStage},2).book!});
    }
    const [a,b]=reports;
    expect(a.result.insights.pillars).toEqual(b.result.insights.pillars);
    for(const [topic] of ownerTopics){
      const key=topicFocus(topic);
      expect(a.result.examples[key].advice.first).not.toEqual(b.result.examples[key].advice.first);
      expect(a.result.examples[key].fortune.question).not.toEqual(b.result.examples[key].fortune.question);
    }
    expect(a.book.chapters).toHaveLength(8);
    a.book.chapters.forEach((ch,i)=>expect(ch.paragraphs).not.toEqual(b.book.chapters[i].paragraphs));
  });
  for (const input of samples) {
    it(input.birth+' · 주제별 발췌와 구매 첫 장이 실제 사주 풀이와 일치한다',async()=>{
      const result=await (await card(request(input))).json();
      expect(result.brief[0].actions).toHaveLength(4);
      expect(result).not.toHaveProperty('reportId');
      expect(result).not.toHaveProperty('sections');
      for(const [topic] of ownerTopics){
        const focusId=topicFocus(topic);
        const data={...input,cat:'daepyo',focusId};
        const before=computeReport(data,0);
        const after=computeReport(data,2);
        const preview=result.examples[focusId];
        expect(preview).toEqual(before.purchasePreview);
        expect(preview.advice.first.length).toBeGreaterThan(20);
        expect(preview.advice.question).toMatch(/\?$/);
        expect(after.book?.advice?.preview).toEqual(preview.advice);
        expect(after.book?.advice?.steps).toHaveLength(2);
        for (const step of after.book!.advice!.steps) {
          expect(JSON.stringify(result)).not.toContain(step);
          expect(JSON.stringify(before)).not.toContain(step);
        }
        expect(before.sections.filter(s=>!s.free).every(s=>!s.html)).toBe(true);
        expect(after.sections[purchasedSection(after.sections,after.focus)].mk).toBe(preview.sectionMk);
        expect(after.focus?.question).toBe(before.focus?.question);
        expect(after.sections.filter(s=>!s.free && s.html)).toHaveLength(6);
        expect(after.months).toBeTruthy();
        expect(after.quote).toBeTruthy();
      }
    });
    it(input.birth+' · 사업가 비교의 무료 발췌는 선택한 사주와 일치한다',async()=>{
      const data=await (await twin(request(input))).json();
      const examples=data.leadership.examples;
      expect(Object.keys(examples).sort()).toEqual(['card-business','card-contract','card-money','ceo-role']);
      for(const focusId of Object.keys(examples)){
        const free=computeReport({...input,cat:'daepyo',focusId},0);
        expect(examples[focusId]).toEqual(free.purchasePreview);
        const paid = computeReport({...input,cat:'daepyo',focus:free.focus},2);
        expect(paid.book?.advice?.preview).toEqual(examples[focusId].advice);
        expect(examples[focusId]).not.toHaveProperty('html');
      }
      const other=await (await compare(request({birth:input.birth,tycoon:'엔초 페라리'}))).json();
      expect(other.example).toEqual(computeReport({birth:input.birth,cat:'daepyo',focusId:'ceo-role'},0).purchasePreview);
    });
  }
});
