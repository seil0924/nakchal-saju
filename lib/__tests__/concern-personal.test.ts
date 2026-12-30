import React,{createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterAll,beforeAll,describe,expect,it,vi} from 'vitest';
import ConcernAnswer from '@/app/_components/ConcernAnswer';
import {POST as card} from '@/app/api/card/route';
import {chartFromBirth} from '../engine';
import {relatedSolarDate} from '../reading-input';
import {judgeSajang} from '../sajang';
import {interpretChart} from '../saju-interpretation';
import {ownerCycle} from '../owner-cycle';
import {freeConcerns,ownerConsult} from '../owner-consult';
import {personalReading} from '../concern-personal';
import {ownerConcerns,concernRecap,type ConcernPreview} from '../owner-concern';
import {computeReport} from '../report';
import {readingPassages} from '../report-pdf-flow';

const day='2026-12-30';
const births=[
  '1976-05-18','1978-06-19','1966-01-04','1967-02-18','1968-03-25',
  '1969-04-01','1970-05-17','1971-06-08','1972-07-20','1973-08-21',
  '1974-09-15','1975-10-11','1976-11-10','1977-12-28','1978-01-03',
  '1979-02-19','1980-03-22','1981-04-06','1982-05-13','1983-06-02',
  '1984-07-22','1985-08-12','1986-09-03','1987-10-16','1988-11-07',
  '1989-12-11','1993-09-24','1993-11-23','1980-08-04','1985-03-01',
];
const fixture=(birth:string)=>{
  const chart=chartFromBirth(birth,null);
  const rhythm=ownerCycle({birth},chart,day);
  const interpretation=interpretChart(chart);
  const current=ownerConsult(chart,rhythm,day,'running','income',false).current;
  return {chart,rhythm,current,name:judgeSajang(chart).type.name,
    month:interpretation.monthStar,seat:interpretation.hidden[2].stems.at(-1)!.star};
};
const markup=(reading:ConcernPreview)=>renderToStaticMarkup(createElement(ConcernAnswer,{reading}));
beforeAll(()=>{
  vi.stubGlobal('React',React);
  vi.useFakeTimers({toFake:['Date']}).setSystemTime(new Date(day+'T03:00:00Z'));
});
afterAll(()=>{
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('생년월일로 읽은 성향부터 실제 사업 점검까지',()=>{
  it('처음 제보된 두 대표는 같은 편재 월이 먼저 와도 상단 질문과 이유, 행동, 상세 사례가 다르다',async()=>{
    const results=await Promise.all(births.slice(0,2).map(async birth=>{
      const response=await card(new Request('http://localhost/api/card',{method:'POST',body:JSON.stringify({
        birth,cal:'solar',ownerStage:'running',
      })}));
      expect(response.status).toBe(200);
      const result=await response.json();
      expect(result.rhythm.cycle).toBeNull();
      return result.concerns.income as ConcernPreview;
    }));
    const [a,b]=results;
    expect(a.bridge!.ask).toBe(b.bridge!.ask);
    expect(a.personal!.trait).toMatch(/경오 일주.*편관/);
    expect(b.personal!.trait).toMatch(/임자 일주.*정재/);
    expect(a.personal!.question).toMatch(/급한.*추가 비용/);
    expect(b.personal!.question).toMatch(/원가.*거래처.*단가/);
    expect(a.personal!.nextQuestion).toMatch(/급한.*추가 비용.*어떤 말/);
    expect(b.personal!.nextQuestion).toMatch(/2027년.*갱신.*단가/);
    // 휴대전화나 결제 정보 없이 실제 구매판의 해당 문단으로 이어지는지 확인한다.
    const paid=births.slice(0,2).map(birth=>computeReport({
      birth,gender:'F',cat:'daepyo',catalogVersion:2,ownerStage:'running',concern:'income',
    },2));
    expect(paid[0].consultation!.reply!.join(' ')).toMatch(/급한 일.*오늘 꼭 필요한 부분/);
    expect(paid[1].book!.chapters.flatMap(c=>c.paragraphs).join(' ')).toMatch(/2027년[^.]*\.[^.]*갱신일과 가격/);
    for(const key of ['question','trait','habit','action','nextQuestion'] as const){
      expect(a.personal![key]).not.toBe(b.personal![key]);
    }
    for(const key of ['now','clue','paidTitle','excerpt'] as const)expect(a[key]).not.toBe(b[key]);
    for(const row of results){
      const html=markup(row);
      const top=html.split('<details')[0];
      expect(top).toContain(row.personal!.question);
      expect(top).toContain(row.personal!.trait);
      expect(top).toContain(row.personal!.habit);
      expect(html.split(row.personal!.habit)).toHaveLength(2);
      const visible=html.replace(/<details[\s\S]*?<\/details>/g,'').replace(/<[^>]*>/g,'');
      const order=[row.personal!.question,row.personal!.trait,row.personal!.habit,row.bridge!.when,
        row.now,row.clue,row.personal!.action,row.bridge!.hint].map(line=>visible.indexOf(line));
      expect(order.every((n,i)=>n>=0 && (!i||n>order[i-1]))).toBe(true);
    }
  });

  it('30명의 매출 고민을 되풀이해 비교하고, 달력과 명리 용어만 다른 문장도 검사한다',()=>{
    const rows=births.map(fixture);
    const count=(select:(row:typeof rows[number])=>string)=>new Set(rows.map(select)).size;
    expect(count(row=>row.name)).toBe(5);
    expect(count(row=>row.month)).toBe(10);
    expect(count(row=>row.seat)).toBe(10);
    expect(count(row=>row.current.personal!.question)).toBe(10);
    expect(count(row=>row.current.personal!.habit)).toBe(10);
    expect(count(row=>row.current.personal!.action)).toBe(10);
    expect(count(row=>row.current.personal!.nextQuestion)).toBeGreaterThanOrEqual(10);
    for(const key of ['past','now','clue','paidTitle','excerpt'] as const){
      expect(count(row=>row.current[key])).toBeGreaterThanOrEqual(5);
    }
    const signatures=new Map<string,string>();
    for(const {current,chart,rhythm,month} of rows){
      const p=current.personal!;
      expect(current).toEqual(ownerConsult(chart,rhythm,day,'running','income',false).current);
      expect(p.cycle).toBeUndefined();
      expect(p.basis).toContain('여섯');
      expect(current.dates[0].from>day && current.dates[1].from>current.dates[0].from).toBe(true);
      expect(current.clue).toContain(current.dates[0].term);
      expect(p.trait).toContain(month);
      expect(current.basis).toContain(p.habit);
      expect(p.question).not.toMatch(/\d|일주|비견|겁재|식신|상관|정재|편재|정관|편관|정인|편인/);
      const signature=[p.question,p.trait,p.habit].join(' ').replace(/[가-힣]{2} 일주|\d+|비견|겁재|식신|상관|정재|편재|정관|편관|정인|편인/g,'');
      // 두 해석 근거가 같을 때의 공통 문장은 허용한다. 다른 근거가 같은 문장으로 뭉개지면 실패한다.
      const key=chart.dGan+'-'+month;
      if(signatures.has(signature))expect(signatures.get(signature)).toBe(key);
      signatures.set(signature,key);
    }
    expect(signatures.size).toBeGreaterThanOrEqual(20);
  });

  it('30명 × 일곱 고민에서 일지와 월지의 용도를 지키고, 예비창업자에게 맞춰 질문한다',()=>{
    for(const birth of births){
      const {chart,rhythm,month,seat}=fixture(birth);
      const running=freeConcerns(chart,rhythm,day,'running');
      const questions=new Set<string>();
      for(const {id} of ownerConcerns){
        const p=running[id].personal!;
        const pre=personalReading(chart,rhythm,id,'starting');
        expect(p.question).not.toBe(pre.question);
        expect(p.nextQuestion).not.toBe(pre.nextQuestion);
        expect(p.trait).toContain(['continue','trust','relief'].includes(id)?seat:month);
        expect(p.trait).toBe(pre.trait);
        expect(p.nextQuestion).not.toBe(p.question);
        expect(p.nextQuestion).toMatch(/\?$/);
        expect(pre.question).toMatch(/\?$/);
        expect(pre.question+pre.nextQuestion).not.toMatch(/단골|기존 거래처|재계약/);
        expect(running[id].basis).toContain(p.habit);
        expect(JSON.stringify([p,pre])).not.toMatch(/undefined|NaN|반드시 성공|낙찰 확률/);
        questions.add(p.question);
        questions.add(pre.question);
      }
      expect(questions.size).toBe(14);
    }
  },15000);

  it.each([false,true])('음력과 그 양력 환산일에서 질문도 일치한다 · 윤달 %s',leap=>{
    const birth='1984-10-15';
    const solar=relatedSolarDate(birth,'lunar',leap);
    const chart=chartFromBirth(birth,null,'lunar',leap);
    const rhythm=ownerCycle({birth,cal:'lunar',leap},chart,day);
    expect(ownerConsult(chart,rhythm,day,'running','income',false).current).toEqual(fixture(solar).current);
  });

  it('성별이 있을 때만 대운을 더하고, 웹과 PDF에서 같은 첫 풀이를 다시 읽는다',()=>{
    const input={cat:'daepyo',catalogVersion:2,ownerStage:'running',concern:'income',birth:births[0],gender:'F'} as const;
    for(const level of [0,2]){
      const report=computeReport(input,level);
      const reading=report.consultation!.current;
      const p=reading.personal!;
      expect(p.cycle).toMatch(/대운.*출생 시각.*대략/);
      expect(p.question).toBe(fixture(input.birth).current.personal!.question);
      const pdf=readingPassages(report,[],[]).map(p=>p.text);
      expect(pdf).toEqual(expect.arrayContaining([p.question,...concernRecap(reading)]));
    }
    const timed=computeReport({...input,time:'14:00'},2).consultation!.current.personal!;
    expect(timed.basis).toContain('여덟');
    expect(timed.cycle).not.toContain('대략');
    const old={...fixture(input.birth).current,personal:undefined};
    for(const text of [old.question,old.opening,old.basis,old.bridge!.hint])expect(markup(old)).toContain(text);
  });
});
