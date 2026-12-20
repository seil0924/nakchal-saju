import { describe, expect, it } from 'vitest';
import { chartFromBirth } from '../engine';
import { decisionMonths } from '../decision-months';
import { ILGAN, stemStar } from '../ilgan';
import { businessDecisions } from '../newyear-business';
import { ownerCycle } from '../owner-cycle';
import { storyBlock } from '../owner-story';
import { paragraphs } from '../report-pdf';
import { HIDDEN_STEMS } from '../saju-interpretation';
import { ZHI_KO } from '../siksin';

function sample(birth:string,time:string|null=null,gender?:'M'|'F',today='2026-12-21',through?:number) {
  const person={birth,time,gender,city:'서울'};
  const c=chartFromBirth(birth,time,'solar',false,person.city);
  const rhythm=ownerCycle(person,c,today,through);
  const months=decisionMonths(c,'2027-01-15');
  const blocks=businessDecisions(c,rhythm,months);
  const text=blocks.map(b=>[b.title,...b.lines].join('\n'));
  return {c,rhythm,months,blocks,text};
}

describe('정미년 대표의 실제 판단 네 가지',()=>{
  it('원국에서 읽은 대화·금액·역할·채용 근거를 PDF와 화면이 함께 읽는다',()=>{
    const {text,blocks}=sample('1993-09-24','08:45','M');
    expect(text[0]).toMatch(/3월 6일 경칩.*계묘월.*계수.*정재/);
    expect(text[0]).toMatch(/월주는 신유.*상관/);
    expect(text[0]).toContain('진행을 망설이시는 조건');
    expect(text[1]).toMatch(/식상은 4자리.*재성은 1자리/);
    expect(text[1]).toMatch(/무토에게 병화는 편인입니다/);
    expect(text[1]).toContain('70만 원 중 남는 몫은 20만 원');
    expect(text[2]).toMatch(/7월 7일 소서.*기토는 겁재/);
    expect(text[2]).toMatch(/지지 진의 본기는 비견/);
    expect(text[3]).toMatch(/8월 8일 입추.*무신월.*일주 무신.*경금은 식신/);
    expect(text[3]).toMatch(/무오 대운에서는 비견/);
    const html=blocks.map(b=>storyBlock(b.title,...b.lines)).join('');
    expect(paragraphs(html).map(x=>x.text)).toEqual(blocks.flatMap(b=>[b.title,...b.lines]));
  });
  it('같은 일간이라도 태어난 시각을 바꾸면 비용 예시와 동업자에게 할 질문이 바뀐다',()=>{
    const nine=sample('1993-09-24','08:45','M');
    const five=sample('1993-09-24','16:45','M');
    expect(five.c.dGan).toBe(nine.c.dGan);
    expect(five.text[1]).toMatch(/경금은 식신/);
    expect(five.text[1]).not.toContain('70만 원');
    expect(five.blocks[2].lines.at(-1)).not.toBe(nine.blocks[2].lines.at(-1));
    const unknown=sample('1993-09-24');
    expect(unknown.text[1]).toMatch(/월주의 첫 글자.*신금은 상관/);
    expect(unknown.text[2]).toContain('태어난 날의 지지 신');
    expect(unknown.text.join('')).not.toMatch(/태어난 시각의 지지|시주|대운/);
    const hours=Array.from({length:12},(_,i)=>sample('1993-09-24',String(i*2).padStart(2,'0')+':55','M'));
    expect(new Set(hours.map(x=>x.text[1]+x.text[2])).size).toBe(12);
    expect(new Set(hours.map(x=>x.blocks[1].lines[2])).size).toBe(10);
  });
  it('60일주 모두 출생년 천간의 입춘 뒤 첫 재등장과 출생일 지지의 월운을 구별한다',()=>{
    const days=new Set<string>();
    const readings=new Set<string>();
    for(let d=0;d<60;d++) {
      const birth=new Date(Date.UTC(1972,1,d+1)).toISOString().slice(0,10);
      const {c,months,blocks,text}=sample(birth);
      days.add(c.dGan+'-'+c.dZhi);
      readings.add(text.join(''));
      const first=months.find(m=>m.year===2027&&m.name[0]===ILGAN[c.yGan].ko)!;
      const later=months.find(m=>m.branchName===ZHI_KO[c.dZhi])!;
      expect(text[0]).toContain(first.term+'에 시작하는 '+first.name+'월');
      expect(text[0]).toContain(stemStar(c.dGan,c.yGan));
      expect(text[2]).toContain('기토는 '+stemStar(c.dGan,5));
      expect(text[3]).toContain(later.term);
      expect(text[3]).toContain(later.name+'월');
      expect(text[3]).toContain(stemStar(c.dGan,HIDDEN_STEMS[c.dZhi].at(-1)!));
      expect(text[3]).toContain('이달의 천간에서 보는 '+later.star);
      expect(text.join('')).not.toMatch(/undefined|NaN|null|\?\?|<|대운|사람을 뽑으세요|매출이 오릅|보장|반드시|무조건/);
      const lines=blocks.flatMap(b=>b.lines);
      expect(new Set(lines).size).toBe(lines.length);
    }
    expect(days.size).toBe(60);
    expect(readings.size).toBe(60);
  });
  it.each([['1970-02-25','F'],['1972-03-21','M'],['1971-02-15','F'],['1970-06-15','M']] as const)(
    '%s %s 대운 전환 해는 해당 절입월에 걸친 기둥만 적용하고 조회일을 따르지 않는다',(birth,gender)=>{
      const r=sample(birth,'08:45',gender);
      const month=Number(r.months.find(m=>m.branchName===ZHI_KO[r.c.dZhi])!.from.slice(5,7));
      const cycle=r.rhythm.cycle!.blocks.filter(b=>b.from.y<2027||(b.from.y===2027&&b.from.m<=month)).at(-1)!;
      expect(r.text[3]).toContain(cycle.ganjiKo+' 대운에서는 '+cycle.star);
      expect(r.blocks).toEqual(sample(birth,'08:45',gender,'2039-11-11').blocks);
    });
  it('알려진 대운 구간이 아니면 월운을 쓰고 시간 미상인 대운은 근삿값임을 알린다',()=>{
    expect(sample('2026-06-15',null,'F').text[3]).not.toContain('대운');
    expect(sample('1930-07-11',null,'F').text[3]).not.toContain('대운');
    const extended=sample('1930-07-11',null,'F','2026-12-21',2027);
    expect(extended.text[3]).toMatch(/대운.*추정치/);
    const snapshot=JSON.stringify(extended);
    expect(businessDecisions(extended.c,extended.rhythm,extended.months)).toEqual(extended.blocks);
    expect(JSON.stringify(extended)).toBe(snapshot);
  });
});
