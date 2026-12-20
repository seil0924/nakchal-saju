import { describe, expect, it } from 'vitest';
import { months2027 } from '../new-year-2027';
import { newYearPreview } from '../newyear-preview';
import { completedTrios } from '../newyear-trios';
import { chartFromInput, type PChart } from '../preview';
import { ZHI_KO } from '../siksin';

const read = (c:PChart) => newYearPreview(c, months2027(c.dGan));

describe('신년운세에서 한 달을 무료로 더 읽는 기준', () => {
  it('서울의 진시에는 12월 자가 신자진 삼합을 이루고, 시각이 없으면 진을 채워 넣지 않는다', () => {
    const withClock = chartFromInput('1993-09-24','08:45','solar',false,'서울')!;
    const withoutClock = chartFromInput('1993-09-24',null)!;
    const a=read(withClock), b=read(withoutClock);
    expect(a).toMatchObject({month:12,from:'12월 7일',ganji:'임자',kind:'삼합'});
    expect(a.basis).toMatch(/태어난 날의 신\(申\)과 태어난 시각의 진\(辰\).*자\(子\)가.*신자진 삼합/);
    expect(a.reading).toMatch(/수 기운은 무토에게.*재성/);
    expect(b).toMatchObject({month:10,from:'10월 8일',kind:'방합'});
    expect(b.basis).toContain('신유술 방합');
    expect(b.basis).not.toMatch(/시각|진\(辰\)|신자진/);
  });

  it('삼합과 방합에 필요한 세 글자 중 하나만 비어 있어야 그 달에 새로 모인다', () => {
    const groups = [
      ['신자진','삼합',4],['해묘미','삼합',0],['인오술','삼합',1],['사유축','삼합',3],
      ['인묘진','방합',0],['사오미','방합',1],['신유술','방합',3],['해자축','방합',4],
    ] as const;
    for (const [name,kind,el] of groups) {
      const all=Array.from(name, ch=>ZHI_KO.findIndex(v=>v===ch));
      for (const z of all) {
        const [a,b]=all.filter(x=>x!==z);
        const c={yZhi:a,mZhi:b,dZhi:b,hZhi:null};
        expect(completedTrios(c,z)).toContainEqual({name,kind,el,branches:all});
        expect(completedTrios({...c,hZhi:z},z)).toHaveLength(0);
        expect(completedTrios({...c,yZhi:b},z)).toHaveLength(0);
      }
    }
    const both=completedTrios({yZhi:8,mZhi:4,dZhi:11,hZhi:1},0);
    expect(both.map(g=>g.name)).toEqual(['신자진','해자축']);
  });

  it('일간 열 가지와 모든 일지에 대해 실제 절기월과 월간 십성을 쓰고, 시각이 없는 경우도 한 달을 찾는다', () => {
    const seen=new Set<string>(), encounters=new Set<string>(), days=new Set<number>();
    const calendars=Array.from({length:10},(_,i)=>months2027(i));
    for (let i=0;i<365;i++) {
      const birth=new Date(Date.UTC(1982,0,1+i)).toISOString().slice(0,10);
      for (const time of [null,'00:00','15:15','23:45']) {
        const c=chartFromInput(birth,time,'solar',false,'울산')!;
        const p=newYearPreview(c,calendars[c.dGan]);
        const m=calendars[c.dGan][p.month-1];
        const z=ZHI_KO.findIndex(b=>m.ganjiKo.endsWith(b));
        seen.add(p.kind);
        days.add(c.dGan);
        if (p.kind==='충'||p.kind==='육합') {
          encounters.add(p.star);
          if (p.kind==='충') expect(Math.abs(c.dZhi-z)).toBe(6);
          else expect((c.dZhi+z)%12).toBe(1);
          expect(p.reading).toContain(m.star);
        } else {
          expect(completedTrios(c,z)[0].kind).toBe(p.kind);
        }
        expect([p.ganji,p.from,p.star]).toEqual([m.ganjiKo,m.from,m.star]);
        expect(JSON.stringify(p)).not.toMatch(/undefined|null|NaN|무조건|보장|대박|결제/);
        if (!time) expect(p.basis).not.toContain('시각');
      }
    }
    expect(days.size).toBe(10);
    expect(seen.size).toBe(4);
    expect(encounters.size).toBe(10);
  },20000);
});
