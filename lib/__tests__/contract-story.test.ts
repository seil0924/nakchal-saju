import { describe, expect, it } from 'vitest';
import { contractStory } from '../contract-story';
import { ownerCycle } from '../owner-cycle';
import { chartFromBirth } from '../engine';
import { decisionMonths } from '../decision-months';
import { interpretChart } from '../saju-interpretation';
import type { OwnerStage } from '../owner-stage';

const owner={birth:'1993-09-24',time:'09:20',gender:'M',city:'안양'} as const;
const dateText=(iso:string)=>{
  const [y,m,d]=iso.split('-').map(Number);
  return y+'년 '+m+'월 '+d+'일';
};

function read(today:string,input:Parameters<typeof ownerCycle>[0]=owner,stage?:OwnerStage) {
  const c=chartFromBirth(input.birth,input.time??null,input.cal,input.leap,input.city);
  const rhythm=ownerCycle(input,c,today);
  const result=contractStory(c,rhythm,today,stage);
  return {c,rhythm,result};
}

describe('계약이 더딜 때의 사주 상담',()=>{
  it('입력한 명식과 지나온 해를 짚고 다음 절입에 들을 말을 무료로 마무리한다',()=>{
    const {result}=read('2026-12-20');
    const {paid,...free}=result;
    expect(Object.keys(free).sort()).toEqual(['basis','clue','now','opening','paidTitle','past']);
    expect(free.basis).toMatch(/무신.*무토.*유\(酉\).*상관/);
    expect(free.past).toMatch(/2025년\(을사\).*정관.*\?$/);
    expect(free.now).toMatch(/2026년\(병오\).*편인.*새 거래처.*기존 거래처/);
    expect(free.clue).toMatch(/2027년 1월 5일 소한.*신축월.*상관.*언제부터/);
    expect(free.paidTitle).toMatch(/\?$/);
    expect(Object.values(free).join(' ')).not.toMatch(/계묘월|을사월|입하|경칩/);
    expect(paid.length).toBeGreaterThanOrEqual(5);
    expect(paid.length).toBeLessThanOrEqual(8);
    expect(paid[0]).toMatch(/상관.*신축월.*신유월/);
    expect(paid[1]).toMatch(/견적을 보낸 뒤.*처음 부탁하신 일.*재계약을 미루는 분.*그대로 두고 싶은/);
    expect(paid[2]).toMatch(/2025년.*정관.*2026년.*편인.*정인/);
    expect(paid[3]).toMatch(/2019년 3월.*무오 대운.*비견/);
    expect(paid[5]).toMatch(/수금.*2027년 3월 6일 경칩.*계묘월.*정재/);
    expect(paid[6]).toMatch(/서명.*2027년 5월 6일 입하.*을사월.*정관.*육합/);
    expect(paid.at(-1)).toMatch(/2027년 2월 4일 입춘.*정미년.*정인.*새 거래.*재계약.*겁재/);
  });

  it('계약 지연을 물어도 큰 예산이나 소개자가 있다고 전제하지 않는다',()=>{
    const {result}=read('2026-12-20',{birth:'1974-05-16'});
    expect(result.paidTitle).toContain('견적');
    expect(result.paid[0]).toMatch(/최종 결정.*편재/);
    expect(result.paid[1]).toMatch(/직접 보낸 견적.*금액.*내부.*소개받은 일이라면/);
  });

  it('아직 첫 계약을 기다리는 사장님에게는 기존 거래를 가정하지 않는다',()=>{
    const today='2027-01-03';
    const input={birth:'1974-05-16'};
    const {c,rhythm,result}=read(today,input,'starting');
    const running=contractStory(c,rhythm,today,'running');
    expect(contractStory(c,rhythm,today)).toEqual(running);
    expect(result.opening).not.toBe(running.opening);
    expect(result.now).not.toBe(running.now);
    expect(result.paid[1]).toMatch(/첫 손님.*다음 주문/);
    expect(result.paid[1]).not.toContain('재계약');
    expect(result.now).not.toContain('기존 거래처');
    expect(result.basis).toMatch(/태어난 시각.*정사.*정화.*사\(巳\).*겁재/);
    expect(result.clue).toMatch(/2027년 1월 5일 소한.*신축월.*편재/);
    expect(result.paid[5]).toMatch(/서명.*2027년 2월 4일 입춘.*임인월.*정관.*첫 계약/);
    expect(result.paid[6]).toMatch(/수금.*2027년 10월 8일 한로.*경술월.*정재.*첫 주문/);
    expect(result.paid.at(-1)).toMatch(/2028년 2월 4일 입춘.*새 거래.*재계약/);
    expect(result.paid.join(' ')).not.toContain('대운');
  });

  it('월지 본기 열 가지 각각에 맞춰 견적 뒤의 대화와 첫 주문 대화를 따로 쓴다',()=>{
    const today='2026-12-20';
    const scenes=new Set<string>();
    const stars=new Set<string>();
    for(let d=10;d<20;d++){
      const {c,rhythm,result}=read(today,{birth:'1993-09-'+d});
      const starting=contractStory(c,rhythm,today,'starting');
      stars.add(interpretChart(c).monthStar);
      expect(result.paid[1]).toMatch(/견적.*“.*”.*재계약.*“.*”/);
      expect(starting.paid[1]).toMatch(/첫 손님.*다음 주문/);
      expect(starting.paid[1]).not.toMatch(/기존 거래처|재계약/);
      expect(starting.paid.at(-1)).toContain('다음 주문');
      scenes.add(result.paid[1]);
      scenes.add(starting.paid[1]);
    }
    expect(stars.size).toBe(10);
    expect(scenes.size).toBe(20);
  });

  it('연간에 드러난 계수와 시지에 숨은 을목을 구분하며 모르는 시주는 추정하지 않는다',()=>{
    const today='2026-12-20';
    const full=read(today).result;
    const partial=read(today,{...owner,time:null}).result;
    expect(full.paid[5]).toMatch(/태어난 해의 윗글자.*‘계’.*정재/);
    expect(full.paid[6]).toMatch(/태어난 시각의 지지 진\(辰\).*‘을’.*정관/);
    expect(partial.paid.join(' ')).not.toMatch(/태어난 시각|시지|진\(辰\)|대운/);
    expect(partial.paid[6]).toMatch(/을사월.*‘을’.*정관/);
    expect(partial.clue).toEqual(full.clue);
  });

  it('당장 정재나 정관이 든 달이면 이미 열린 달과 그 뒤의 두 시기를 구분한다',()=>{
    const cash=read('2027-03-06').result;
    const sign=read('2027-05-06').result;
    expect(cash.paid[4]).toMatch(/2027년 3월 6일 경칩.*계묘월.*이미.*정재.*정관.*다시 정재/);
    expect(cash.paid[5]).toMatch(/2027년 5월 6일 입하.*을사월/);
    expect(cash.paid[6]).toMatch(/수금.*2028년 1월/);
    expect(sign.paid[4]).toMatch(/2027년 5월 6일 입하.*을사월.*이미.*정관.*정재.*다시 정관/);
    expect(sign.paid[5]).toMatch(/수금.*2028년 1월/);
    expect(sign.paid[6]).toMatch(/서명.*2028년 3월/);
  });

  it('성별을 모를 때, 시각이 추정일 때, 대운 범위 밖일 때는 일지로 설명한다',()=>{
    const samples=[
      {birth:'1972-06-09',gender:'F',time:null},
      {birth:'1972-06-09',time:'09:20'},
      {birth:'1903-05-06',time:'11:40',gender:'M'},
    ] as const;
    for(const input of samples){
      const {rhythm,result}=read('2027-02-03',input);
      expect(!rhythm.cycle||rhythm.cycle.estimated||rhythm.cycle.finished).toBe(true);
      expect(result.paid[3]).toContain('태어난 날');
      expect(result.paid.join(' ')).not.toContain('대운');
    }
  });

  it('연말, 소한과 입춘에는 양력 연도와 입춘 기준 연운을 분리한다',()=>{
    const end=read('2026-12-31').result;
    const before=read('2027-01-04').result;
    const after=read('2027-01-05').result;
    const winter=read('2027-02-03').result;
    const spring=read('2027-02-04').result;
    expect(end.clue).toBe(before.clue);
    expect(end.opening).toBe(winter.opening);
    expect(before.past).toMatch(/2026년\(병오\).*편인/);
    expect(after.clue).toBe(winter.clue);
    expect(after.clue).toMatch(/2027년 2월 4일 입춘.*정미년.*임인월.*편재/);
    expect(winter.now).toMatch(/2027년 입춘 전.*병오년.*편인.*정미년.*정인.*새 거래처.*기존 거래처/);
    expect(winter.paid[2]).toMatch(/2026년.*편인.*2027년 입춘.*정인/);
    expect(winter.paid[3]).toContain('병오년');
    expect(spring.now).toMatch(/2027년\(정미\).*정인/);
    expect(spring.paid[3]).toContain('정미년');
    expect(spring.clue).toMatch(/2027년 3월 6일 경칩.*계묘월.*정재/);
    expect(spring.opening).not.toEqual(winter.opening);
    expect(spring.paid.at(-1)).toContain('2028년 2월 4일 입춘');
    expect(winter.paid.at(-1)).toBe(spring.paid.at(-1));
  });

  it('윤년에도 이미 시작한 달을 다가올 체결·수금 시기로 쓰지 않는다',()=>{
    const {result}=read('2028-02-29');
    expect(result.now).toContain('2028년(무신)');
    expect(result.clue).toMatch(/2028년 3월 .*경칩/);
    expect(result.paid.slice(5,7).join(' ')).not.toContain('2028년 2월');
    expect(result.paid.at(-1)).toMatch(/2029년 2월 .*입춘/);
  });

  it('열 일간과 열두 절기월 모두 미래 첫 정관·정재 월을 시간 순서대로 읽는다',()=>{
    const openings=new Set<string>();
    const questions=new Set<string>();
    const relations=new Set<string>();
    for(let month=1;month<=12;month++){
      const today='2027-'+String(month).padStart(2,'0')+'-15';
      for(let d=1;d<=10;d++){
        const birth='1993-09-'+String(d).padStart(2,'0');
        const {c,result}=read(today,{birth});
        const {paid,opening,basis,past,now,clue,paidTitle}=result;
        const future=decisionMonths(c,today).slice(1);
        const cue=future[0];
        const expected=['정관','정재'].map(star=>future.find(m=>m.star===star)!).sort((a,b)=>a.from.localeCompare(b.from));
        const text=[opening,basis,past,now,clue,paidTitle,...paid];
        expect(text.every(s=>s.trim().length>10)).toBe(true);
        expect(text.join(' ')).not.toMatch(/undefined|NaN|null|[<>]|보장|낙찰|무조건|거래처[은과]|입하을|소서을|한로을|백로을/);
        expect(new Set(paid).size).toBe(paid.length);
        expect(basis).toContain(interpretChart(c).monthStar);
        expect(now).toMatch(/새 거래처.*기존 거래처/);
        expect(clue).toContain(dateText(cue.from)+' '+cue.term);
        expect(clue).toContain(cue.name+'월');
        expect(clue).toContain(cue.star);
        if(cue.relation==='충'||cue.relation==='같은 지지'){
          relations.add(cue.relation);
          expect(paid[0]).toMatch(cue.relation==='충'?/충입니다/:/돌아와요|되풀이/);
        }
        expect(paid[1]).toMatch(/견적.*재계약/);
        expect(paid.at(-1)).toMatch(/2028년.*새 거래.*재계약/);
        for(const [i,m] of expected.entries()){
          const paragraph=paid[5+i];
          expect(paragraph).toContain(m.star==='정관'?'서명':'수금');
          expect(paragraph).toContain(dateText(m.from)+' '+m.term);
          expect(paragraph).toContain(m.name+'월');
          expect(paragraph).toContain(m.star);
          if(m.relation){
            relations.add(m.relation);
            expect(m.relation).toBe('육합');
            expect(paragraph).toContain('육합');
          }
        }
        openings.add(opening);
        questions.add(paidTitle);
      }
    }
    expect(openings.size).toBe(10);
    expect(questions.size).toBe(10);
    expect([...relations].sort()).toEqual(['같은 지지','육합','충']);
  });
});
