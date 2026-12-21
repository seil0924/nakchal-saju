import {describe,expect,it} from 'vitest';
import {chartFromBirth} from '../engine';
import {ownerCycle} from '../owner-cycle';
import {ownerBook} from '../owner-book';
import {decadeReading} from '../decade-reading';
import {stemStar} from '../ilgan';
import {HIDDEN_STEMS} from '../saju-interpretation';
import {ownerLedger} from '../owner-ledger';
import {annualLedger} from '../decade-ledger';
import {computeReport} from '../report';
import {shortlist} from '../tycoon';
import {founderChapter} from '../founder-chapter';

const born='1993-07-26';
function reading(birth:string,time:string|null,gender?:'F'|'M'){
  const city='서울';
  const c=chartFromBirth(birth,time,'solar',false,city);
  const r=ownerCycle({birth,city,time,gender},c,'2026-12-21',2036);
  return {c,r,book:ownerBook(c,r,null,'running'),ten:decadeReading(c,r,true)};
}

describe('대표 사주와 재물운에서 같은 생일의 다른 거래를 읽는다',()=>{
  it('시주가 바뀌면 한 거래의 원인, 셈, 협상과 위임이 함께 바뀌고 사업가 비교는 태어난 날까지로 고정된다',()=>{
    const a=reading(born,'08:45','M');
    const b=reading(born,'16:45','M');
    const read=(i:number)=>a.book.chapters[i].paragraphs.join(' ');
    expect(read(0)).toMatch(/연간 계수의 정재.*병화의 편인.*원인/);
    expect(read(1)).toContain('어디가 잘못됐는지만');
    expect(read(2)).toMatch(/14시간에 56만 원.*4만 원/);
    expect(read(3)).toContain('병진 대운의 천간 편인');
    expect(read(4)).toContain('진단료');
    expect(read(5)).toContain('시지 진(辰) 속 지장간');
    expect(read(6)).toContain('월지의 중심 글자를 각자의 일간으로');
    expect(a.book.chapters[6]).toEqual(b.book.chapters[6]);
    expect(a.book.chapters[6]).toEqual(founderChapter(a.c,'running'));
    expect(read(6)).toContain(shortlist(a.c).all[0].name);
    for(const i of [0,1,2,3,4,5,7])expect(a.book.chapters[i]).not.toEqual(b.book.chapters[i]);
    expect(b.book.chapters[2].paragraphs.join(' ')).toContain('180분');
    expect(b.book.chapters[4].paragraphs.join(' ')).not.toContain('진단료');
    expect(a.ten.sections.slice(1,11).every((s,i)=>s.html!==b.ten.sections[i+1].html)).toBe(true);
  });

  it('대운과 시주를 생략한 주문에 월지·일지 근거가 남고, 처음 본 한 해와 결제 후 나머지 해가 이어진다',()=>{
    const {c,r,ten}=reading('1965-04-17',null);
    const before=decadeReading(c,r,false);
    const extra=JSON.stringify(ownerLedger(c,r));
    expect(extra).not.toMatch(/대운|시지|시주|undefined/);
    expect(ownerLedger(c,r)).toMatchObject({mind:expect.stringContaining('월주'),partner:expect.stringContaining('일지'),timing:expect.stringContaining('세운')});
    const hint='성별을 입력하면 대운이 바뀌는 시점도 함께 살필 수 있어요.';
    const years=ten.sections.slice(1,11).map(s=>s.html).join('');
    expect(years).toContain(hint);
    expect(years.replace(hint,'')).not.toMatch(/대운|시지|시주/);
    expect(before.sections.slice(0,2)).toEqual(ten.sections.slice(0,2));
    expect(JSON.stringify(before)).not.toMatch(/685만|2027년의 셈법/);
    expect(ten.sections[12].html).toMatch(/1,045만 원.*360만 원.*685만 원/);
    expect(ten.sections[12].html).toContain('월간');
  });

  it('연간 삼합·방합은 실제 지지로 연결하고 두 해의 계약금을 합쳐 셈한다',()=>{
    const a=reading(born,'08:45','M');
    const unknown=reading(born,null,'M');
    expect(a.ten.sections[5].html).toMatch(/신유술 방합.*시지.*진술충/);
    expect(a.ten.sections[7].html).toMatch(/일지 신.*시지 진.*신자진 삼합.*360만 원/);
    expect(unknown.ten.sections[7].html).not.toContain('신자진');
    expect(a.ten.sections[12].html).toMatch(/2032년의 주문.*2033년의 계약.*685만 원.*병화의 편인/);
  });

  it('열 일간, 모든 일주와 시지에서 거래 손익, 협상과 연도별 점검 문장을 개인화한다',()=>{
    const days=new Set<number>(),hours=new Set<number>(),stars=new Set<string>(),choices=new Set<string>();
    const costs=new Set<string>(),terms=new Set<string>();
    for(let i=0;i<60;i++){
      const birth=new Date(Date.UTC(1978,8,i+1)).toISOString().slice(0,10);
      for(let h=0;h<12;h++){
        const time=String(h*2).padStart(2,'0')+':45';
        const c=chartFromBirth(birth,time,'solar',false,'제주');
        days.add(c.dGan*12+c.dZhi); hours.add(c.hZhi!);
        const r=ownerCycle({birth,time,city:'제주',gender:i%2?'M':'F'},c,'2026-12-21');
        const sample=ownerLedger(c,r);
        expect(sample.partner).toContain(stemStar(c.dGan,HIDDEN_STEMS[c.hZhi!].at(-1)!));
        expect(sample.money).toMatch(/[0-9]/);
        costs.add(sample.money); terms.add(sample.bill);
        for(const y of r.years){
          stars.add(y.star);
          const answer=annualLedger(c,y.year,y.star);
          const test=String(answer[2]);
          choices.add(test.slice(test.indexOf('. ')+2));
        }
      }
    }
    expect([days.size,hours.size,stars.size,costs.size,terms.size,choices.size]).toEqual([60,12,10,10,10,50]);
  },30000);

  it.each(['daepyo','strategy'])('기존 %s 구매자도 열람할 수 있고 유료 사례가 미리보기로 넘어가지 않는다',cat=>{
    const input={birth:born,cat,partner:'1983-03-12',time:'08:45',city:'서울',gender:'M' as const};
    expect(JSON.stringify(computeReport(input,0))).not.toContain('14시간에 56만 원');
    expect(computeReport(input,2).book?.chapters[2].paragraphs.join(' ')).toContain('14시간에 56만 원');
  });
});
