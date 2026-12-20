import { describe, expect, it } from 'vitest';
import { decadeClue, decadeReading } from '../decade-reading';
import { chartFromBirth } from '../engine';
import { GAN_EL, yearGanji } from '../manse-core';
import { ownerCycle } from '../owner-cycle';
import { CAT_INFO } from '../report-categories';
import { HIDDEN_STEMS } from '../saju-interpretation';
import { starOf } from '../siksin';

const sample = { birth:'1993-09-24', time:'09:20', city:'안양', gender:'M' as const };
const today = '2026-12-20';
function read(input: Parameters<typeof ownerCycle>[0], day=today, throughYear?:number) {
  const c = chartFromBirth(input.birth,input.time||null,input.cal,input.leap,input.city);
  const rhythm = ownerCycle(input,c,day,throughYear);
  const paid = decadeReading(c,rhythm,true);
  return { c, rhythm, paid, annual:paid.sections.slice(1,11) };
}
const plain = (html:string) => html.replace(/<[^>]+>/g,'');

describe('10년 재물운과 사업 대운', () => {
  it('무료 두 장을 온전히 열고 다음 아홉 해와 두 비교 장의 본문은 결제 전 전송하지 않는다', () => {
    const {c,rhythm,paid} = read(sample);
    const before = structuredClone({c,rhythm});
    const preview = decadeReading(c,rhythm,false);
    expect(preview.hero.sub).toMatch(/2026년.*2035년.*입춘/);
    expect(preview.sections.map(s=>s.mk)).toEqual(CAT_INFO.decade.mks);
    expect(preview.sections.map(s=>s.t)).toEqual(paid.sections.map(s=>s.t));
    expect(preview.sections.slice(0,2)).toEqual(paid.sections.slice(0,2));
    expect(preview.sections.slice(0,2).every(s=>s.free && s.tier==='free' && s.html)).toBe(true);
    expect(preview.sections.slice(2)).toHaveLength(11);
    for (const s of preview.sections.slice(2)) expect(s).toMatchObject({free:false,tier:'full',html:''});
    expect(JSON.stringify(preview)).not.toMatch(/상관생재|신자진|입금 보장|5,900|09:20|안양|1993-09-24/);
    expect(plain(preview.sections[0].html)).toMatch(/2016년 병신.*기미 대운.*식신.*\?/);
    expect(plain(preview.sections[0].html)).toMatch(/무신.*무토.*임수.*편재.*계수.*정재/);
    expect(plain(preview.sections[1].html)).toMatch(/편인.*정인.*무오.*2029년 3월.*정사.*2032년.*편재/);
    expect(plain(preview.sections[1].html)).toContain(decadeClue(c,rhythm));
    expect(decadeClue(c)).toMatch(/무토.*수\(水\).*연간.*정재/);
    expect(decadeClue(c)).not.toMatch(/\d{4}년|대운/);
    expect({c,rhythm}).toEqual(before);
    expect(rhythm.years).toHaveLength(8);
  });

  it('진시의 무신 일주에 세운, 지지 본기, 대운과 원국을 따로 계산해 연결한다', () => {
    const {paid,annual} = read(sample);
    const text = annual.map(s=>plain(s.html));
    expect(text[0]).toMatch(/병오\(丙午\).*병화.*편인.*정화.*정인.*병신합/);
    expect(text[2]).toMatch(/무신.*일주.*복음/);
    expect(text[3]).toMatch(/2029년 3월.*무오.*비견.*정인.*정사.*정인.*편인/);
    expect(text[5]).toMatch(/신해.*상관.*편재.*상관생재.*사해충/);
    expect(text[6]).toMatch(/임자.*임수.*편재.*계수.*정재.*신자진 삼합.*재성/);
    expect(text[7]).toMatch(/계축.*정재.*겁재.*무계합/);
    expect(text[8]).toMatch(/갑인.*일지.*인신충/);
    expect(text[9]).toMatch(/을묘.*연지.*월지.*묘유충/);
    expect(plain(paid.sections[11].html)).toMatch(/역행.*1993년 9월 8일.*5년 6개월.*1999년 3월.*경신.*2019년 3월.*무오.*2029년 3월.*정사/);
    expect(plain(paid.sections[12].html)).toMatch(/2032년.*2033년.*2031년.*2032년.*식상생재.*시지 진.*월지 유/);
    expect(paid.sections.slice(2).every(s=>s.tier==='full' && !s.free && plain(s.html).length>390)).toBe(true);
  });

  it('같은 날이라도 순행과 역행은 다르며, 생시나 성별이 없으면 없는 정보를 보태지 않는다', () => {
    const a = read(sample);
    const b = read({...sample,gender:'F'});
    expect(a.rhythm.cycle?.forward).toBe(false);
    expect(b.rhythm.cycle?.forward).toBe(true);
    expect(b.paid.sections[11].html).toContain('순행');
    expect(a.annual.map(s=>s.t)).toEqual(b.annual.map(s=>s.t));
    a.annual.forEach((s,i)=>expect(s.html).not.toBe(b.annual[i].html));
    const omitted = read({birth:sample.birth,gender:'M'});
    expect(omitted.paid.sections[0].html).toMatch(/시주.*여섯 글자.*정오.*두 달/);
    expect(omitted.annual[6].html).not.toContain('신자진');
    const unknown = read({birth:sample.birth});
    expect(unknown.paid.hero.label).toContain('세운');
    expect(unknown.paid.sections[0].html).toMatch(/성별.*개인 대운.*계산하지 않았/);
    expect(unknown.paid.sections[11].html).toMatch(/성별.*대운.*계산하지 않았/);
    for (const s of unknown.annual) expect(s.html).not.toMatch(/무오.*대운|정사.*대운|순행|역행|시지|시주|교체/);
  });

  it('입춘 전에는 작년 세운부터 읽고, 교운 월은 양력 1월과 2월을 구별한다', () => {
    expect(read(sample,'2027-01-31').annual.map(s=>s.t)).toEqual(read(sample).annual.map(s=>s.t));
    expect(read(sample,'2027-02-08').annual[0].t).toContain('2027년');
    const jan = read({birth:'1973-01-20',gender:'M'});
    expect(jan.annual[1].t).toContain('2027년');
    expect(jan.annual[1].html).toMatch(/2028년 1월.*무오.*기미/);
    expect(jan.annual[2].html).not.toContain('무오');
    const feb = read({birth:'1973-01-02',gender:'M'});
    expect(feb.annual[8].html).toMatch(/2034년 2월.*입춘.*같은 달/);
    const after = read(sample,'2029-12-20');
    expect(after.paid.sections[11].html).toMatch(/무오.*2029년 3월.*정사/);
    expect(after.paid.sections[11].html).not.toContain('2039년');
  });

  it('표에 없는 대운을 만들지 않고 실제 연장된 대운은 마지막 해에도 반영한다', () => {
    const beforeFirst = read({birth:'2025-01-15',gender:'F'});
    expect(beforeFirst.rhythm.cycle?.index).toBe(-1);
    expect(beforeFirst.paid.sections[1].html).toContain('첫 대운');
    const old = {birth:'1920-02-20',gender:'F' as const};
    const off = read(old);
    expect(off.rhythm.cycle?.finished).toBe(true);
    expect(off.paid.sections[11].html).toContain('마지막 대운');
    const extended = read(old,today,2036);
    expect(extended.rhythm.cycle!.blocks.length).toBeGreaterThan(8);
    for (const s of extended.annual) expect(s.html).toContain('대운');
    expect(extended.paid.sections[11].html).not.toContain('마지막 대운');
  });

  it('재성이 겉글자에 없는 경우 지장간에 있는 경우와 전혀 보이지 않는 경우를 나눈다', () => {
    expect(read({birth:'1973-01-04'}).paid.sections[0].html).toContain('재성이 겉과 지장간에 드러나지 않아요');
    expect(read({birth:'1973-01-06'}).paid.sections[0].html).toMatch(/지장간.*겉글자에 재성이 안 보여도/);
  });

  it('같은 재성이 돌아올 때 서로 다른 대운을 짚고, 위아래 재성이 겹친 때를 빠짐없이 모은다', () => {
    const {paid} = read(sample);
    expect(plain(paid.sections[11].html)).toMatch(/2022년 임인.*2032년 임자.*임수.*편재.*2022년에는 무오.*편관.*2032년에는 정사.*정재/);
    expect(plain(paid.sections[12].html)).toMatch(/내 몫을 남기는 조건.*2033년.*정재.*겁재/);
    const two = read({birth:'1973-01-04',gender:'F'});
    expect(plain(two.paid.sections[12].html)).toMatch(/2034년 갑인.*편재·편재.*2035년 을묘.*정재·정재.*위아래/);
    const none = read(sample,'2033-05-10');
    expect(plain(none.paid.sections[12].html)).toContain('지지의 본기로 재성이 들어오는 해가 없습니다');
  });

  it('열 일간과 육십갑자의 600조합에서 천간과 본기 십성, 입춘 연도, 대운, 문단 완결을 대조한다', () => {
    const stars = new Set<string>();
    const days = new Set<number>();
    for (let day=1;day<=10;day++) {
      const input = {birth:'1973-01-'+String(day).padStart(2,'0'),gender:day%2?'M' as const:'F' as const};
      for (let from=2000;from<2060;from+=10) {
        const {c,annual,paid} = read(input,from+'-09-01',from+10);
        days.add(c.dGan);
        expect(annual).toHaveLength(10);
        const titles = new Set<string>();
        annual.forEach(({t,html},i)=>{
          const {g,z,hanja} = yearGanji(from+i);
          const star = (n:number)=>starOf(GAN_EL[c.dGan],c.dGan%2===0,GAN_EL[n],n%2===0);
          const upper = star(g), lower = star(HIDDEN_STEMS[z].at(-1)!);
          stars.add(upper+'·'+lower);
          expect(t).toContain(String(from+i)+'년');
          titles.add(t.slice(t.indexOf('·')));
          expect(plain(html)).toMatch(new RegExp(hanja+'.*천간.*'+upper+'.*지지.*본기.*'+lower+'.*대운'));
          expect((html.match(/<p>/g)||[]).length).toBeGreaterThanOrEqual(6);
        });
        expect(titles.size).toBe(10);
        const all = paid.sections.map(s=>s.html).join('');
        expect(all).not.toMatch(/undefined|NaN|null|\[object|\$\{|보장|반드시|투자하|부자|고수익|은  *입니다|<p><\/p>/);
        expect(all).not.toMatch(/(?:비견|식신|상관|편관|정관|편인|정인)(?:로 |였습니다)|(?:겁재|정재|편재)으로 /);
        for (const [,p] of all.matchAll(/<p>(.*?)<\/p>/g)) expect(plain(p)).toMatch(/[.?]$/);
      }
    }
    expect(days.size).toBe(10);
    expect(stars.size).toBe(100);
  });
});
