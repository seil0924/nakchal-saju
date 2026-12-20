import {describe,it,expect} from 'vitest';
import {chartFromBirth} from '../engine';
import {birthReading,freeFortune} from '../owner-fortune';
import {ownerBook,type OwnerBook} from '../owner-book';
import {ownerCycle} from '../owner-cycle';
import {ownerTopics,topicFocus} from '../owner-topics';
import {stageQuestion,type OwnerStage} from '../owner-stage';
import {ENTRY_QUESTIONS} from '../reading-focus';
import {timingAnchor} from '../timing-preview';
import {cardPaidPreview} from '../interpretation-copy';

const sample={birth:'1993-09-24',time:'09:20',city:'안양',gender:'M'} as const;
const topics=ownerTopics.map(([key,topic])=>({id:topicFocus(key),topic}));
const cases=[
  ['식상',sample],
  ['비겁',{birth:'1994-11-24',gender:'F'}],
  ['인성',{...sample,birth:'1980-05-09'}],
  ['재성',{...sample,birth:'1969-12-05'}],
  ['관성',{...sample,birth:'1970-10-02'}],
] as const;
function fixture(input:Parameters<typeof ownerCycle>[0]) {
  const c=chartFromBirth(input.birth,input.time??null,'solar',false,input.city);
  const rhythm=ownerCycle(input,c,'2026-12-20');
  function purchase(id:keyof typeof ENTRY_QUESTIONS,stage?:OwnerStage){
    const {mk,question}=ENTRY_QUESTIONS[id];
    return ownerBook(c,rhythm,{id,mk,open:true,question:stageQuestion(stage,id,question)},stage);
  }
  return {c,rhythm,purchase};
}

// 웹과 PDF에 들어가는 서술문만 비교한다. 선택한 질문과 사례 제목은 무료에서 그대로 이어 온다.
function sentences(book:OwnerBook){
  return [
    book.answer,...book.advice.steps,
    ...book.chapters.flatMap(c=>[...c.paragraphs,...(c.years??[]).flatMap(y=>y.body)]),
    ...book.extraAnswers.flatMap(a=>[a.answer,...a.steps]),
    book.closing,
  ].flatMap(p=>p.split(/(?<=[.!?])\s+/)).filter(s=>s.length>=18);
}

describe('대표 사주 한 권에 담긴 네 가지 고민',()=>{
  it.each(cases)('%s · 어떤 입구에서 사도 나머지 답변과 사례를 한 번씩 모두 읽는다',(group,input)=>{
    const {c,rhythm,purchase}=fixture(input);
    expect(birthReading(c).group).toBe(group);
    for(const stage of ['running','starting'] as const){
      const free=JSON.stringify([freeFortune(c),...topics.map(({id})=>cardPaidPreview(c,id,stage))]);
      const books=topics.map(({id})=>purchase(id,stage));
      const included=books.map((book,i)=>({
        topic:topics[i].topic,question:book.question,answer:book.answer,
        caseQuestion:book.advice.preview.question,steps:book.advice.steps,
      }));
      const openings=new Set<string>();
      books.forEach((book,i)=>{
        const id=topics[i].id;
        const {year,month,star}=timingAnchor(rhythm,id);
        expect(book.answer).toContain(year+'년');
        expect(book.answer).toContain(star);
        if(month)expect(book.answer).toContain(month+'월');
        expect(book.advice.preview.question).not.toBe(book.question);
        expect(book.extraAnswers).toEqual(included.filter((_,j)=>j!==i));
        openings.add(book.chapters[0].paragraphs[0]);
        const lines=sentences(book);
        expect(lines.filter(line=>free.includes(line))).toEqual([]);
        expect(lines.filter((line,j)=>lines.indexOf(line)!==j)).toEqual([]);
      });
      expect(openings.size).toBe(4);
      for(const id of ['ceo-role','card-growth'] as const){
        const book=purchase(id,stage);
        expect(book.extraAnswers).toEqual(included);
        const lines=sentences(book);
        expect(lines.filter((line,j)=>lines.indexOf(line)!==j)).toEqual([]);
      }
    }
  });

  it('상관과 식신, 정재와 편재를 위치로 구별하고 숫자로 답한다',()=>{
    const {purchase}=fixture(sample);
    const book=purchase('card-money','running');
    const [mind,work,money]=book.chapters.map(ch=>ch.paragraphs.join(' '));
    expect(book.answer).toMatch(/2032년.*편재.*정재/);
    expect(book.advice.preview.question).toMatch(/두 시간.*세 번.*견적/);
    expect(book.advice.steps.join(' ')).toMatch(/30만 원.*다섯 시간.*기본 수정 1회/);
    expect(mind).toMatch(/무토.*유\(酉\).*상관.*신\(辛\).*신\(申\).*식신/);
    expect(work).toMatch(/식상 4자리.*실무 교육/);
    expect(money).toMatch(/수\(水\).*정재.*일지.*편재.*식상생재.*월간의 상관.*연간의 정재/);
    const startup=purchase('card-money','starting');
    expect(startup.advice.steps.join(' ')).toMatch(/130만 원.*210만 원/);
    expect(startup.chapters[2].paragraphs).not.toEqual(book.chapters[2].paragraphs);
  });

  it('생시·성별·재성이 없는 세운, 표면 동률과 지지 안의 재성을 구별한다',()=>{
    const {purchase,c,rhythm}=fixture({birth:'1972-06-09'});
    const {r,hidden}=birthReading(c);
    expect(r.hourKnown).toBe(false);
    expect(r.leaders).toHaveLength(2);
    expect(r.counts[2]).toBe(0);
    expect(hidden.length).toBeGreaterThan(0);
    const book=purchase('card-money','starting');
    const [work,money,years]=book.chapters.slice(1,4).map(ch=>ch.paragraphs.join(' '));
    expect(work).toMatch(/다섯 자리.*식상 2자리.*관성 2자리/);
    expect(money).toMatch(/일지.*편재/);
    expect(money).not.toMatch(/시지|식상생재/);
    expect(years).toMatch(/성별.*8년.*재성이 보이지/);
    expect(years).not.toContain('재성이 보이는 해에 맞춰');
    const {star,year}=timingAnchor(rhythm,'card-money');
    expect(book.answer).toContain(year+'년');
    expect(book.answer).toContain(star);
    expect(star).not.toMatch(/정재|편재/);
  });

  it('정사 일주 · 한 상담 사례가 재주와 대가, 원국과 세운으로 이어진다',()=>{
    const {purchase}=fixture({...sample,birth:'1974-05-16'});
    const book=purchase('card-money','running');
    const [mind,work,money]=book.chapters.map(ch=>ch.paragraphs.join(' '));
    expect(book.answer).toMatch(/상담.*인성.*2028년.*정재/);
    expect(book.advice.steps.join(' ')).toContain('장비');
    expect(mind).toMatch(/월지와 일지.*사\(巳\).*병화는 양이고 정화는 음.*겁재/);
    expect(work).toMatch(/인성 3자리.*갑\(甲\) 두 자리.*인\(寅\) 한 자리.*목\(木\).*장비.*점검/);
    expect(work).not.toMatch(/옷 가게|공동 판매|행사 기획/);
    expect(money).toMatch(/금\(金\).*없지만.*월지 사.*일지 사.*경금\(정재\).*식상.*점검료.*4만 원.*네 시간.*1만 원꼴.*2028년\(무신\).*신\(申\).*정재/);
    expect(money).not.toContain('위에서 센 자리 수');
  });

  it('무신 일주 · 앞선 재성 연도를 건너뛰어 첫해라고 하지 않고 두 재성이 겹치는 근거를 밝힌다',()=>{
    const {purchase}=fixture(sample);
    const book=purchase('card-money','starting');
    const [, ,money,years]=book.chapters.map(ch=>ch.paragraphs.join(' '));
    expect(money).toMatch(/임수.*2032년\(임자\).*편재와 정재/);
    expect(years).toMatch(/2031년.*2032년/);
  });

  it('태어난 시각에 따른 관성 근거만 읽고 지장간과 표면을 합산하지 않는다',()=>{
    const known=fixture(sample).purchase('card-contract').chapters[4];
    const missing=fixture({birth:sample.birth,gender:'M'}).purchase('card-contract').chapters[4];
    expect(known.paragraphs[0]).toMatch(/목\(木\).*지장간.*시지 진\(辰\).*을\(정관\)/);
    expect(missing.paragraphs[0]).toContain('관성이 뚜렷하지');
    expect(missing.paragraphs[0]).not.toMatch(/시지|정관/);
  });

  it.each([
    ['1972-06-09','육합'],['1993-09-19','충입니다'],['1993-09-25','같은 글자'],
  ])('%s의 월지와 일지 관계를 첫 장에 구별한다',(birth,relation)=>{
    expect(fixture({birth}).purchase('card-business').chapters[0].paragraphs.join(' ')).toContain(relation);
  });

  it('저장된 예전 질문을 보존하고 이미 읽은 사례는 다시 내지 않는다',()=>{
    const {c,rhythm}=fixture(sample);
    const saved={id:'ceo',mk:'方',open:true,question:'사업을 꾸려 온 나의 방식은 무엇일까요?'};
    const legacy=ownerBook(c,rhythm,saved);
    expect(legacy.question).toBe(saved.question);
    expect(legacy.extraAnswers.map(a=>a.topic)).toEqual(['금전운','계약운','동업운']);
    expect(legacy.extraAnswers.flatMap(a=>a.steps)).not.toContain(legacy.advice.steps[0]);
    expect(legacy.chapters).toHaveLength(8);
  });
});
