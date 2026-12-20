import { describe, expect, it } from 'vitest';
import { chartFromBirth } from '../engine';
import { concernStory, type ConcernStory } from '../concern-story';
import { contractStory } from '../contract-story';
import { ownerCycle } from '../owner-cycle';
import { decisionMonths } from '../decision-months';
import type { OwnerConcern } from '../owner-concern';
import type { OwnerStage } from '../owner-stage';
import type { Star } from '../siksin';

const markers = {
  income:['편재','정재'], continue:['편관','식신'], trust:['비견','겁재'],
  expand:['식신','편재'], relief:['편관','정인'], start:['정인','상관'],
} as const satisfies Record<Exclude<OwnerConcern,'contracts'>,readonly [Star,Star]>;
const topics=Object.keys(markers) as (keyof typeof markers)[];
const sample={birth:'1993-09-24',time:'09:20',city:'안양',gender:'M'} as const;
function fixture(input:Parameters<typeof ownerCycle>[0],today='2026-12-20') {
  const chart=chartFromBirth(input.birth,input.time??null,'solar',false,input.city);
  const rhythm=ownerCycle(input,chart,today);
  const read=(concern:OwnerConcern,stage?:OwnerStage)=>concernStory(chart,rhythm,today,stage,concern);
  return {chart,rhythm,today,read};
}

const free=(x:ConcernStory)=>[x.opening,x.basis,x.past,x.now,x.clue];
const date=(from:string)=>{
  const [y,m,d]=from.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`;
};

describe('대표의 고민을 원국과 두 절기월로 이어 읽기',()=>{
  it('생활비나 지급이 급하면 운세를 기다리지 않도록 첫 무료 문장에서 안내한다',()=>{
    const {read}=fixture(sample);
    expect(read('relief','running').opening).toMatch(/생활비.*기다리지.*지급일/);
    expect(read('relief','starting').opening).toMatch(/생활비.*서두르지.*첫 대금/);
  });

  it('무신 일주는 상관의 추가 작업을 짚고 편재와 정재가 달라지는 근거를 밝힌다',()=>{
    const {read}=fixture(sample);
    const x=read('income','running');
    expect(x.basis).toMatch(/무토.*유\(酉\).*신금.*상관/);
    expect(x.past).toMatch(/2025년.*정관.*\?/);
    expect(x.now).toMatch(/2026년.*편인/);
    expect(x.clue).toMatch(/2027년 2월 4일 입춘.*임인월.*편재/);
    expect(x.paidTitle).toMatch(/고쳐.*대금/);
    expect(x.paid[0]).toMatch(/처음 약속.*손질/);
    const text=x.paid.join(' ');
    expect(text).toMatch(/무토.*수\(水\).*계수.*정재/);
    expect(text).toMatch(/2019년 3월.*무오 대운.*비견.*2027년 입춘.*정미년.*정인/);
    expect(text).toMatch(/임인월.*임수는 무토.*모두 양.*편재.*3월 6일 경칩.*계묘월.*계수는 무토.*음양이 달라.*정재/);
    expect(text).toMatch(/사흘.*닷새.*30만 원.*10만 원.*6만 원/);
    expect(read('income','starting').paidTitle).toContain('견본');
    expect(read('income')).toEqual(x);
  });

  it('정사 일주의 지장간 재성과 소한 다음에 오는 입춘을 구분한다',()=>{
    const {read}=fixture({...sample,birth:'1974-05-16'});
    const x=read('income','running');
    expect(x.basis).toMatch(/정화.*사\(巳\).*병화.*겁재/);
    expect(x.paidTitle).toMatch(/몫.*품값/);
    expect(x.paid[0]).toContain('품삯');
    expect(x.clue).toMatch(/2027년 1월 5일 소한.*신축월.*편재/);
    const text=x.paid.join(' ');
    expect(text).toMatch(/금\(金\).*월지 사\(巳\).*정재.*경금/);
    expect(text).toMatch(/소한.*신금.*편재.*2027년 입춘.*정미년.*한로.*경금.*정재/);
    expect(text).toMatch(/100만 원.*70만 원.*30만 원.*사흘.*10만 원/);
    const trust=read('trust','running');
    expect(trust.paid.join(' ')).toMatch(/월지.*일지.*사\(巳\).*겁재.*비견/);
  });

  it('부담 기운을 먼저 만나더라도 도움을 받을 때까지 무료로 짚고 재물월은 현재와 다가올 달을 구분한다',()=>{
    const {read}=fixture({...sample,birth:'1974-05-16'});
    const x=read('relief','running');
    expect(x.clue).toMatch(/3월 6일 경칩.*편관.*4월 5일 청명.*정인.*도움/);
    expect(x.paid.join(' ')).toMatch(/계묘월.*정화.*계수.*편관.*갑진월.*갑목.*정인/);
    expect(read('income').clue).toMatch(/경자월.*정재.*소한.*신축월.*편재/);
    expect(read('trust').now).toMatch(/2026년.*2025년.*겁재/);
    expect(read('income','starting').clue).not.toBe(read('income','running').clue);
  });

  it('양력 새해부터 입춘 전날까지는 전년의 연운을 현재로 읽는다',()=>{
    for(const today of ['2027-01-01','2027-02-03','2027-02-04']) {
      const {read}=fixture(sample,today);
      for(const key of topics) {
        const x=read(key);
        if(today<'2027-02-04') {
          expect(x.past).toContain('2025년');
          expect(x.past).not.toMatch(/작년|지난해/);
          expect(x.now).toMatch(/입춘 전.*2026년.*편인/);
          expect(x.paid.join(' ')).toMatch(/2027년 입춘.*정미년/);
        } else {
          expect(x.now).toMatch(/2027년.*정인/);
          expect(x.now).not.toContain('입춘 전');
          expect(x.paid.join(' ')).toMatch(/2028년 입춘.*무신년/);
        }
      }
    }
  });

  it.each([
    {birth:'1974-05-16'}, {birth:'1974-05-16',gender:'M' as const},
    {birth:'1920-02-08',time:'09:20',gender:'F' as const},
    {birth:'2026-12-01',time:'14:00',gender:'M' as const},
  ])('성별이나 생시가 없거나 대운표 바깥이면 해의 두 글자와 절기를 비교한다 · $birth',input=>{
    const {read}=fixture(input);
    for(const id of topics) {
      const x=read(id,'starting');
      const text=x.paid.join(' ');
      expect(text).toMatch(/2026년\(병오\).*지지.*2027년 입춘.*정미년/);
      expect(text).not.toContain('대운');
      if(!('time' in input)) expect(text).not.toMatch(/시주|시지|일곱 자리/);
    }
  });

  it('기질과 사업 단계마다 질문, 첫 답, 그 답을 적용해 보는 장면이 달라진다',()=>{
    const allTitles=new Set<string>(), allAnswers=new Set<string>(), allScenes=new Set<string>();
    const masters=new Set<number>();
    // 서로 다른 일간이 같은 달과 같은 단계에 고정되지 않도록 37일 간격으로 48개 생일을 살핀다.
    for(let i=0;i<48;i++){
      const birth=new Date(Date.UTC(1972,0,1+i*37)).toISOString().slice(0,10);
      const {chart,rhythm,today,read}=fixture({...sample,birth,time:i%3===0?null:'09:20'});
      masters.add(chart.dGan);
      const future=decisionMonths(chart,today).slice(1);
      for(const stage of ['starting','running'] as const){
        const sentences:string[]=[];
        for(const id of topics){
          const x=read(id,stage);
          allTitles.add(x.paidTitle);
          allAnswers.add(x.paid[0]);
          allScenes.add(x.paid.at(-2)!);
          const visible=free(x);
          expect(visible.every(s=>s.trim()&&s.split(/(?<=[.?!])\s+/).length<=2)).toBe(true);
          expect(x.past).toMatch(/\?$/);
          expect(x.paidTitle).toMatch(/\?$/);
          expect(x.paid.length).toBeGreaterThanOrEqual(4);
          expect(x.paid.length).toBeLessThanOrEqual(7);
          expect(x.now).toContain(rhythm.years[0].star);
          const dates=markers[id].map(star=>future.find(m=>m.star===star)!).sort((a,b)=>a.from.localeCompare(b.from));
          const [a,b]=dates;
          expect(x.clue).toContain(date(a.from)+' '+a.term);
          expect(x.clue).toContain(a.star);
          const body=x.paid.join(' ');
          const order=dates.map(m=>x.paid.findIndex(p=>p.includes(date(m.from)+' '+m.term)&&p.includes(m.name+'월')&&p.includes(m.star)));
          expect(order[0]).toBeGreaterThan(0);
          expect(order[1]).toBeGreaterThan(order[0]);
          const shift=x.paid.findIndex(p=>p.includes(rhythm.years[1].year+'년 입춘'));
          expect(shift<order[0]).toBe(a.year>rhythm.years[0].year);
          expect(shift<order[1]).toBe(b.year>rhythm.years[0].year);
          expect(body).not.toMatch(/undefined|NaN|\s{2}|무조건|폐업하세요|반드시 성공|결제|구매|펼쳐/);
          sentences.push(...[...visible,...x.paid].flatMap(p=>p.split(/(?<=[.?!])\s+/)).filter(s=>s.length>=15));
        }
        expect(sentences.length).toEqual(new Set(sentences).size);
      }
    }
    expect(masters.size).toBe(10);
    expect(allTitles.size).toBe(60);
    expect(allAnswers.size).toBe(60);
    expect(allScenes.size).toBe(60);
  },20000);

  it('계약은 절기월과 계약 사례를 함께 다루는 전용 풀이 그대로 쓴다',()=>{
    const {chart,rhythm,today,read}=fixture(sample);
    for(const stage of ['starting','running'] as const)expect(read('contracts',stage)).toEqual(contractStory(chart,rhythm,today,stage));
  });
});
