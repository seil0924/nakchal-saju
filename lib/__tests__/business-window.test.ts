import {afterEach,describe,expect,it,vi} from 'vitest';
import {calendarDays,calendarOverview,contractPairs,calendarDetail} from '../business-window';
import {paragraphs} from '../report-pdf';
import {compute,chartFromBirth,todayPillar} from '../engine';
import {stemStar} from '../ilgan';
import {computeReport} from '../report';

const profile={birth:'1993-09-24',cat:'calendar'};
const chart=chartFromBirth(profile.birth,null);

describe('30일 사업운 달력',()=>{
  afterEach(()=>vi.useRealTimers());
  it('한국 자정에 기준일이 바뀌며 연도는 무료·상세·인쇄 문단에 모두 남는다',()=>{
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T14:59:59Z'));
    const free=computeReport(profile,0),paid=computeReport(profile,2);
    const [overview,detail]=paid.sections;
    expect(overview.html).toBe(free.sections[0].html);
    expect(overview.html).toContain('2026년 12월 31일 ~ 2027년 1월 29일');
    expect(detail.html).toContain('2027년 1월 29일');
    expect(detail.html).toContain('1월 1일(금) 신정');
    expect(detail.html).not.toMatch(/\?\?|undefined|NaN|진태양시/);
    const rows=paragraphs(overview.html).filter(p=>p.text.includes('   /   ')).map(p=>p.text);
    expect(rows).toHaveLength(10);
    expect(rows[0]).toMatch(/^12월 31일 .*1월 1일 .*1월 2일 /);
    expect(rows.at(-1)).toContain('1월 29일 ');
    expect(rows.join('')).not.toMatch(/일계약일|일주의일/);
    vi.setSystemTime(new Date('2026-12-31T15:00:00Z'));
    expect(computeReport(profile,2).sections[0].html).toContain('2027년 1월 1일 ~ 1월 30일');
  });
  it('윤년과 평년 모두 빠짐없이 30일을 표시하고 주말을 올바르게 읽는다',()=>{
    for(const y of [2027,2028,2100]){
      const days=calendarDays(chart,{y,m:2,d:1});
      const overview=calendarOverview(chart,days);
      const detail=calendarDetail(chart,days);
      expect(overview.match(/role="img"/g)).toHaveLength(30);
      expect(overview.includes('2월 29일')).toBe(y===2028);
      expect(detail.includes('2월 29일')).toBe(y===2028);
      expect(days.at(-1)).toMatchObject({y,m:3,d:y===2028?1:2});
      if(y===2028)expect(detail).toContain('2월 29일(화)');
    }
  });
  it('달력 첫날이 같은 일간이라도 일지가 다르면 맞춰 볼 조건과 날짜가 달라진다',()=>{
    const groups=new Set<string>();
    for(const d of [1,11,21,31,41,51]){
      const birth=new Date(Date.UTC(1967,0,d));
      const chart=compute(1967,birth.getUTCMonth()+1,birth.getUTCDate(),null);
      const days=calendarDays(chart,{y:2026,m:12,d:20});
      const detail=calendarDetail(chart,days);
      expect(detail).toContain('2주 · 12월 27일 ~ 1월 2일');
      const rows=paragraphs(detail).filter(row=>/^(육합|충) · /.test(row.text));
      expect(rows).toHaveLength(2);
      for(const row of rows){
        const signal=row.text.startsWith('육합')?'육합':'충';
        for(const day of days.filter(v=>v.branch===signal))expect(row.text).toContain(day.m+'월 '+day.d+'일(');
      }
      groups.add(rows[0].text);
    }
    expect(groups.size).toBe(6);
  });
  it('60개 일주와 10개 시작 천간에서 매 열흘마다 정재와 편재를 한 번씩 비교한다',()=>{
    const priorities=new Set<string>();
    for(let b=1;b<=60;b++)for(let d=1;d<=10;d++){
      const date=new Date(Date.UTC(1957,0,b));
      const c=compute(1957,date.getUTCMonth()+1,date.getUTCDate(),null);
      const days=calendarDays(c,{y:2027,m:1,d});
      const pairs=contractPairs(days);
      expect(days).toHaveLength(30);
      expect(new Set(days.map(v=>v.topic)).size).toBe(6);
      expect(pairs).toHaveLength(3);
      pairs.forEach(({pick,other,reason},i)=>{
        priorities.add(reason);
        for(const v of [pick,other]){
          expect(days.slice(i*10,i*10+10)).toContain(v);
          expect(v.star).toBe(stemStar(c.dGan,todayPillar(v.y,v.m,v.d).gan));
        }
        expect([pick.star,other.star].sort()).toEqual(['정재','편재']);
        if(!other.off)expect(pick.off).toBe(false);
        if(pick.off===other.off){
          expect(pick.branch).not.toBe('충');
          if(other.branch==='육합')expect(pick.branch).toBe('육합');
        }
      });
    }
    expect(priorities.size).toBe(4);
  });
  it('무료·택일팩에서 거래처 대사와 대체일 비교는 열리지 않는다',()=>{
    for(const level of [0,1]){
      const data=computeReport(profile,level);
      expect(data.sections.map(s=>s.mk)).toEqual(['曆','曆詳']);
      expect(data.sections[0].html).toContain('오늘부터 7일');
      expect(data.sections[1].html).toBe('');
      expect(JSON.stringify(data)).not.toMatch(/따로 견적을 드릴까요|다른 후보는|네 번째 주/);
    }
    const paid=computeReport(profile,2).sections[1].html;
    expect(paid).toContain('따로 견적을 드릴까요');
    expect(paid.match(/다른 후보는 \d+월/g)).toHaveLength(3);
    expect(paid.match(/<b>\d주 · /g)).toHaveLength(4);
  });
});

it('두 날이 모두 휴일인 서명은 첫 화면과 달력 파일에도 준비일로 적는다',async()=>{
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date('2026-12-20T12:00:00+09:00'));
    const {contractCalendar}=await import('../contract-calendar');
    const input={cat:'calendar' as const,birth:'1974-05-16',time:'09:20',city:'안양',gender:'M' as const};
    const free=computeReport(input,0);
    const paid=computeReport(input,2);
    expect(free.calendarQuestion).toContain('12월 22일과 12월 23일');
    expect(free.appointments).toBeUndefined();
    expect(paid.appointments?.[1]).toMatchObject({purpose:'서명',off:true});
    expect(paid.hero.headline).toContain('서명 준비');
    expect(paid.hero.headline).toContain('휴일');
    expect(contractCalendar(paid.appointments!)).toContain('SUMMARY:서명 준비 (휴일)');
  } finally {vi.useRealTimers();}
});
