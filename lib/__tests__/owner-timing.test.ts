import {describe,expect,it} from 'vitest';
import {chartFromBirth} from '../engine';
import {ownerCycle} from '../owner-cycle';
import {readTiming} from '../owner-timing';
import {timingAnchor,timingPreview} from '../timing-preview';

const sample={birth:'1993-09-24',time:'09:20',city:'안양',gender:'M'} as const;
const focuses=['card-business','card-money','card-contract','card-partner','ceo-role','card-growth'];
function fixture(input:Parameters<typeof ownerCycle>[0]=sample,today='2026-12-20') {
  const c=chartFromBirth(input.birth,input.time??null,'solar',false,input.city);
  const rhythm=ownerCycle(input,c,today);
  return {c,rhythm,paid:readTiming(c,rhythm,'running')};
}

describe('무료 단서와 구매한 대표 사주의 시기',()=>{
  it('대운 전환월, 8년 중 재물의 해, 3개년의 결정과 과거 대조를 구분한다',()=>{
    const {rhythm,paid}=fixture();
    expect(timingAnchor(rhythm,'card-business')).toEqual({year:2029,month:3,star:'정인'});
    expect(timingPreview(rhythm,'card-business').detail).toContain('정사 대운');
    expect(paid.past[0]).toMatch(/5년 6개월.*1999년 3월.*경신 대운/);
    expect(paid.past.join(' ')).toMatch(/기미 대운.*2019년 3월.*무오 대운.*2029년 3월.*정사 대운/);
    expect(paid.now?.ganjiKo).toBe('무오');
    expect(paid.next?.ganjiKo).toBe('정사');
    const money=timingPreview(rhythm,'card-money');
    expect(money.headline).toMatch(/2032년.*재물운/);
    expect(money.detail).toMatch(/임자년.*편재.*정재/);
    expect(paid.point?.year).toBe(2032);
    expect(paid.turning).toMatch(/2026년.*2033년.*8년/);
    expect(paid.when).toBe('2031년·2032년·2033년');
    expect(paid.windows.join(' ')).toMatch(/2031년\(신해\).*2032년\(임자\).*2022년\(임인\).*편관.*2033년\(계축\)/);
    const [first,second,third]=paid.three;
    expect(first.body.join(' ')).toMatch(/편인.*정인.*상담/);
    expect(second.title).toContain('2027년(정미)');
    expect(second.body.join(' ')).toMatch(/정인.*겁재.*계약/);
    expect(third.body.join(' ')).toMatch(/비견.*식신.*채용.*무신/);
  });

  it('무료 화면에는 한 시기와 하나의 질문만 주고, 주제별로 책과 같은 해의 십성을 연결한다',()=>{
    const {rhythm,paid}=fixture();
    const details=new Set<string>();
    for(const id of focuses) {
      const {year,month,star}=timingAnchor(rhythm,id);
      const free=timingPreview(rhythm,id,'running');
      const starting=timingPreview(rhythm,id,'starting');
      expect(Object.keys(free).sort()).toEqual(['detail','headline','question']);
      expect(free.headline).toContain(year+'년');
      expect(free.headline).not.toMatch(/정재|편재|비견|겁재|식신|상관|정인|편인|정관|편관/);
      expect(free.headline+free.detail).toContain(star);
      expect(free.question).toMatch(/\?$/);
      expect(free.question).not.toBe(starting.question);
      expect(free.headline).toBe(starting.headline);
      expect(free.detail.length).toBeLessThan(65);
      expect(Object.values(free).join(' ').match(/\d{4}년/g)).toHaveLength(1);
      details.add(free.detail);
      if(month || id==='card-money')continue;
      const chapter=paid.three.find(x=>x.title.includes(year+'년'));
      expect(chapter?.body.join(' ')).toContain(star);
    }
    expect(details.size).toBe(focuses.length);
    expect(timingPreview(rhythm,'ceo')).toEqual(timingPreview(rhythm,'ceo-role'));
    expect(timingPreview(rhythm,'jae')).toEqual(timingPreview(rhythm,'card-money'));
    expect(timingPreview(rhythm,'constructor')).toEqual(timingPreview(rhythm));
  });

  it('창업 준비와 운영 중의 판단은 달라도 원국과 연도는 바뀌지 않는다',()=>{
    const {c,rhythm,paid}=fixture();
    const starting=readTiming(c,rhythm,'starting');
    expect(starting.point).toEqual(paid.point);
    expect(starting.windows).not.toEqual(paid.windows);
    paid.three.forEach((y,i)=>{
      expect(starting.three[i].title).toBe(y.title);
      expect(starting.three[i].body[1]).not.toEqual(y.body[1]);
    });
    expect(starting.three[0].body[1]).toContain('첫 손님');
  });

  it('성별·시각이 없으면 무료 단서에 교운월을 노출하지 않는다',()=>{
    const unknown=fixture({birth:sample.birth});
    expect(unknown.paid.past[0]).toContain('성별');
    expect(unknown.paid.now).toBeUndefined();
    expect(unknown.paid.next).toBeUndefined();
    const estimated=fixture({...sample,time:null});
    expect(estimated.paid.past[0]).toMatch(/정오.*추정.*절기/);
    for(const {rhythm} of [unknown,estimated]) {
      const free=timingPreview(rhythm,'card-business');
      expect(free.headline).toMatch(/^202[678]년/);
      expect(free.headline+free.detail).not.toMatch(/대운|\d월/);
      expect(timingAnchor(rhythm,'card-business')).not.toHaveProperty('month');
    }
  });

  it('첫 대운 전과 80년 표가 끝난 뒤에 과거 대운을 다음 기회로 잘못 소개하지 않는다',()=>{
    const before=fixture({...sample,birth:'2026-09-24'});
    expect(before.paid.now).toBeUndefined();
    expect(before.paid.next).toEqual(before.rhythm.cycle!.blocks[0]);
    expect(before.paid.past.join('')).toContain('첫 10년 대운');
    const after=fixture({...sample,birth:'1903-05-06'});
    expect(after.rhythm.cycle?.finished).toBe(true);
    expect(after.paid.now).toBeUndefined();
    expect(after.paid.next).toBeUndefined();
    expect(after.paid.past.join('')).toContain('모두 지난');
    expect(after.paid.past.join('')).not.toMatch(/\d{4}년/);
    for(const {rhythm,paid} of [before,after]) {
      expect(timingAnchor(rhythm)).not.toHaveProperty('month');
      expect(paid.windows.join('')).not.toContain('10년 앞선');
    }
  });

  it('입춘 이전 1월은 이전 세운, 2월은 입춘 전후로만 설명한다',()=>{
    const jan=fixture({...sample,birth:'1989-10-30'});
    expect(jan.paid.three[0].title).toContain('2026년');
    expect(jan.paid.three[0].body.join('')).toMatch(/양력 2027년 1월.*경오 대운/);
    expect(jan.paid.three[1].body.join('')).not.toContain('2027년 1월');
    const feb=fixture({...sample,birth:'1989-11-29'});
    expect(feb.paid.three[1].body.join('')).toMatch(/2027년 2월.*입춘/);
    const changed=fixture({...sample,birth:'1989-10-30'},'2027-01-10');
    expect(changed.paid.now?.ganjiKo).toBe('경오');
    expect(changed.paid.three[0].title).toContain('2026년');
    expect(changed.paid.three[0].body.join('')).not.toContain('넘어가는 시점');
  });

  it('8년 안에 재성이 없을 때는 실제 식상이 보이는 해로 무료와 유료를 연결한다',()=>{
    const {rhythm,paid}=fixture({birth:'1972-06-09',gender:'F'});
    expect(paid.point).toBeUndefined();
    expect(paid.turning).toContain('재성이 보이지');
    expect(paid.windows[0]).toContain('2032년(임자)의 상관');
    expect(timingAnchor(rhythm,'card-money')).toEqual({year:2032,star:'상관'});
    expect(timingPreview(rhythm,'card-money').detail).not.toMatch(/편재|정재/);
  });

  it('10일간과 60갑자 600개 조합에서 세운·재성 판단과 문장 중복을 확인한다',()=>{
    const stems=new Set<number>();
    for(let day=1;day<=10;day++) {
      const birth='1993-09-'+String(day).padStart(2,'0');
      for(let year=2026;year<2086;year++) {
        const {rhythm,paid,c}=fixture({birth},year+'-06-01');
        stems.add(c.dGan);
        const money=(s:string)=>s==='편재'||s==='정재';
        const hits=rhythm.years.filter(y=>money(y.star)||money(y.branchStar));
        const point=hits.find(y=>money(y.star)&&money(y.branchStar))??hits[0];
        expect(paid.point).toEqual(point);
        const anchor=timingAnchor(rhythm,'card-money');
        expect(paid.windows.join(' ')).toContain(anchor.year+'년(');
        expect(paid.three).toHaveLength(3);
        const text=[...paid.three.flatMap(y=>y.body),...paid.windows];
        const sentences=text.flatMap(p=>p.split(/(?<=[.?]) /));
        expect(new Set(sentences).size,birth+' / '+year).toBe(sentences.length);
        expect(text.join(' ')).not.toMatch(/undefined|NaN|\?\?|무조건|수익 보장/);
      }
    }
    expect(stems.size).toBe(10);
  });
});
