import {describe,expect,it,vi,afterEach} from 'vitest';
import {chartFromBirth,sajuYearOf,yearGanji} from '../engine';
import {annualReading} from '../business-annual';
import {partnership} from '../business-partnership';
import {computeReport} from '../report';
import {ownerCycle} from '../owner-cycle';
import {decisionMonths} from '../decision-months';
import {paragraphs} from '../report-pdf';
import {contractCalendar,saveContractCalendar,type Appointment} from '../contract-calendar';
import {calendarDays,contractPairs} from '../business-window';
import {interpretChart} from '../saju-interpretation';
import {stages} from '../annual-cases';
import {josa} from '../josa';
import {GAN_KO,ZHI_KO} from '../siksin';

const sample={birth:'1993-09-24',partner:'1994-11-24'};
const c=chartFromBirth(sample.birth,null);
const from='2026-12-20';
const cycle=ownerCycle(sample,c,from);
const topics=/^(사업운|금전운|계약운|동업운) · /;
const iso=(day:number)=>new Date(Date.UTC(1964,0,day)).toISOString().slice(0,10);

describe('연간 사업운의 별도 사례와 명리 기준',()=>{
  it.each(['2028-02-04','2029-02-03','2032-02-04','2033-02-03'])('오후 입춘 %s도 세운·절기월·동업의 기준일만 맞추며 출생 시각은 보존한다',today=>{
    const [y,m,d]=today.split('-').map(Number);
    expect(sajuYearOf(y,m,d-1)).toBe(y-1);
    expect(sajuYearOf(y,m,d)).toBe(y);
    expect(sajuYearOf(y,m,d+1)).toBe(y);
    const year=ownerCycle(sample,c,today);
    expect(year.years[0].year).toBe(y);
    expect(decisionMonths(c,today)[0]).toMatchObject({year:y,term:'입춘',from:today});
    expect(partnership(c,year,sample.partner,today).years).toContain(y+'년 '+year.years[0].name);
    expect(annualReading(c,year,today).label).toContain(y+'년');
    expect(chartFromBirth(today,null).yGan).toBe(yearGanji(y-1).g);
    expect(chartFromBirth(today,'12:00').yGan).toBe(yearGanji(y-1).g);
    expect(chartFromBirth(today,'23:59').yGan).toBe(yearGanji(y).g);
  });
  it('열 일간과 네 단계에서 고른 160개 질문은 수첩과 구별되고 각각 완결된다',()=>{
    const checks=new Set<string>();
    for(let i=1;i<=10;i++){
      const input={birth:iso(i)};
      const chart=chartFromBirth(input.birth,null);
      const months=decisionMonths(chart,from);
      const report=annualReading(chart,ownerCycle(input,chart,from),from);
      expect(report.periods).toHaveLength(4);
      const questions=report.periods.flatMap(({html})=>paragraphs(html).map(row=>row.text).filter(v=>topics.test(v)));
      expect(questions).toHaveLength(48);
      expect(new Set(questions).size).toBe(48);
      months.forEach((m,j)=>{
        const quarter=Math.floor(j/3);
        const [example,...prompts]=stages[quarter].scenes[m.star];
        const body=report.periods[quarter].html;
        expect(body).toContain(example);
        expect(body).toContain(m.term+' '+m.name+'월');
        expect(body).toContain('월지 본기는 '+m.branch+'입니다.');
        expect(questions.slice(j*4,j*4+4).map(q=>q.replace(topics,''))).toEqual(prompts);
        for(const text of Object.values(m.actions))expect(body).not.toContain(text);
        for(const q of prompts){
          expect(q).toMatch(/^[^?]+\?$/);
          checks.add(q);
        }
      });
    }
    expect(checks.size).toBe(160);
  });
  it.each(['2026-12-31','2027-01-05','2027-02-04','2028-02-29','2028-11-01'])('%s 기준으로 입춘과 절기월, 갱신일까지 계산한다',today=>{
    const months=decisionMonths(c,today);
    const result=annualReading(c,ownerCycle(sample,c,today),today);
    expect(result.label).toContain(months[0].year+'년');
    expect(result.opening).toContain('개인 대운은 계산하지 않았습니다.');
    if(today.startsWith('2027-01'))expect(result.opening).toContain('입춘 전');
    expect(months[0].from<=today&&months[0].to>=today).toBe(true);
    expect(result.periods.map(p=>p.html).join('')).not.toMatch(/undefined|NaN|\?\?|‘신’와/);
    for(const n of [60,30,7]){
      const dt=new Date(Date.parse(months[11].to+'T00:00:00Z')-n*86400000);
      expect(result.closing).toContain(n+'일 전 · '+dt.getUTCFullYear()+'년 '+(dt.getUTCMonth()+1)+'월 '+dt.getUTCDate()+'일');
    }
  });
  it('각 일지에서 육합과 충, 같은 지지를 구분하고 조사와 한글 표기를 지킨다',()=>{
    for(let day=1;day<=12;day++){
      const birth=iso(day);
      const chart=chartFromBirth(birth,null);
      const result=annualReading(chart,ownerCycle({birth},chart,from),from);
      const html=result.periods.map(p=>p.html).join('');
      const z=ZHI_KO[chart.dZhi];
      for (const word of ['육합이 듭니다','충이 듭니다','지지가 모두']) expect(html.split(word)).toHaveLength(2);
      expect(html).toContain('일지 ‘'+z+'’'+josa(z,'와')+' 월지');
    }
  });
  it('일주가 같은 대표도 원국의 분포가 다르면 네 단계에서 서로 다른 실험을 받는다',()=>{
    const trials=new Map<number,string[]>();
    for(let d=1;d<18000&&trials.size<5;d+=60){
      const birth=iso(d);
      const chart=chartFromBirth(birth,null);
      const reading=interpretChart(chart);
      const lead=reading.leaders.includes(reading.monthGroup)?reading.monthGroup:reading.leaders[0];
      if(trials.has(lead))continue;
      const report=annualReading(chart,ownerCycle({birth},chart,from),from);
      trials.set(lead,report.periods.map(p=>p.html));
    }
    expect(trials.size).toBe(5);
    for(let i=0;i<4;i++)expect(new Set([...trials.values()].map(p=>p[i])).size).toBe(5);
  });
  it.each(['M','F'] as const)('생시가 없는 음력 생일의 대운 시점은 추정으로 밝힌다 (%s)',gender=>{
    const input={birth:'1970-08-15',cal:'lunar' as const,gender};
    const chart=chartFromBirth(input.birth,null,input.cal);
    const year=annualReading(chart,ownerCycle(input,chart,from),from);
    expect(year.opening).toContain('대운 전환 시기는 대략');
    expect(year.periods[0].html).toContain('시주를 제외한 원국');
    expect(JSON.stringify(year)).not.toMatch(/undefined|NaN|\?\?/);
  });
});

describe('동업자 한 쌍의 역할과 정산',()=>{
  it('임의의 궁합 점수를 제시하지 않고 실제 두 일주로 일지의 관계와 질문을 바꾼다',()=>{
    const cases=new Set<string>();
    const angles=new Set<string>();
    for(let d=1;d<=60;d++){
      const partner=iso(d);
      const peer=chartFromBirth(partner,null);
      const reading=partnership(c,cycle,partner,from);
      expect(reading.label).toContain(GAN_KO[peer.dGan]+ZHI_KO[peer.dZhi]);
      const kind=(peer.dZhi+c.dZhi)%12===1?'육합':Math.abs(peer.dZhi-c.dZhi)===6?'충':peer.dZhi===c.dZhi?'같은 일지':'일하는 순서';
      expect(paragraphs(reading.conflict)[0].text).toContain(kind);
      expect(reading.money).toMatch(/120만 원.*20만 원.*10만 원/);
      expect(JSON.stringify(reading)).not.toMatch(/undefined|NaN|\d+점|\?\?/);
      const years=paragraphs(reading.years);
      expect(years.filter(r=>r.heading)).toHaveLength(3);
      expect(new Set(years.map(r=>r.text)).size).toBe(years.length);
      cases.add(kind);
      angles.add(reading.jobs);
    }
    expect(cases.size).toBe(4);
    expect(angles.size).toBeGreaterThan(10);
  });
  it.each(['','2027-02-29','2026-12-21','가나다','2001-11-31',undefined])('누락·오류·미래 날짜는 해석하지 않는다 (%s)',birth=>{
    expect(()=>partnership(c,cycle,birth,from)).toThrow(/동업자의 양력 생년월일/);
  });
  it('종합 풀이와 개별 상품에서 같은 연간 및 동업 본문을 유지한다',()=>{
    const all=computeReport({...sample,cat:'strategy'},2);
    for(const cat of ['duo','annual']){
      const direct=computeReport({...sample,cat},2);
      const texts=direct.sections.filter(s=>!s.free).map(s=>s.html);
      for(const part of direct.sections)expect(all.sections.find(s=>s.mk===part.mk)?.html).toBe(part.html);
      const locked=JSON.stringify(computeReport({...sample,cat},0));
      for(const text of texts)for(const p of paragraphs(text))if(p.text.length>32)expect(locked).not.toContain(p.text);
    }
  });
});

describe('계약 달력 파일',()=>{
  afterEach(()=>vi.useRealTimers());
  it('무료·택일·연간 결과에는 계약 일정을 보내지 않으며 유료 3일은 본문과 같다',()=>{
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T15:00:00Z'));
    for(const cat of ['calendar','sajeong','calendar_year','annual','duo','strategy','daepyo']){
      const data=computeReport({...sample,cat},cat==='calendar'?0:2);
      expect(data.appointments).toBeUndefined();
    }
    expect(computeReport({...sample,cat:'calendar'},1).appointments).toBeUndefined();
    const full=computeReport({...sample,cat:'calendar',name:'가상대표'},2);
    const rendered=full.sections.find(s=>s.mk==='曆詳')!.html;
    const dates=full.appointments!;
    expect(dates.map(d=>d.purpose)).toEqual(['견적','서명','수금']);
    const picks=contractPairs(calendarDays(c,{y:2026,m:12,d:20}));
    dates.forEach(({ymd,purpose},i)=>{
      const day=picks[i].pick;
      const [y,m,d]=ymd.split('-').map(Number);
      expect(day).toMatchObject({y,m,d});
      expect(full.hero.headline).toContain(purpose+' '+(y===2026?'':y+'년 ')+m+'월 '+d+'일');
      expect(rendered).toContain(m+'월 '+d+'일(');
    });
    const file=contractCalendar(dates);
    expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(file).not.toMatch(/1993|가상대표|VALARM|투찰|사주/);
    expect(file).toContain('DTSTAMP:20261219T150000Z');
    expect(file.endsWith('END:VCALENDAR\r\n')).toBe(true);
    for(const line of file.split('\r\n'))expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });
  it('연말, 윤일, 월말 자정은 종일 일정 하나를 유지하며 다시 저장해도 UID가 같다',()=>{
    const dates:Appointment[]=[
      {ymd:'2027-12-31',purpose:'견적',off:false},
      {ymd:'2028-02-28',purpose:'서명',off:true},
      {ymd:'2028-02-29',purpose:'수금',off:false},
    ];
    const file=contractCalendar(dates,new Date(0)),again=contractCalendar(dates);
    expect(file.match(/UID:.*\r\n/g)).toEqual(again.match(/UID:.*\r\n/g));
    expect(file.match(/DTEND;VALUE=DATE:\d+/g)).toEqual(['DTEND;VALUE=DATE:20280101','DTEND;VALUE=DATE:20280229','DTEND;VALUE=DATE:20280301']);
    expect(()=>contractCalendar([{...dates[0],ymd:'2027-02-29'}])).toThrow();
    expect(()=>contractCalendar([{...dates[0],ymd:'2027-02-20\r\nEND:VEVENT'}])).toThrow();
  });
  it('달력 파일의 내려받기가 시작된 뒤에만 링크를 해제한다',async()=>{
    vi.useFakeTimers();
    const dates=computeReport({...sample,cat:'calendar'},2).appointments!;
    const link={href:'',download:'',click:vi.fn(),remove:vi.fn()};
    vi.stubGlobal('document',{createElement:()=>link,body:{appendChild:vi.fn()}});
    const create=vi.spyOn(URL,'createObjectURL').mockReturnValue('blob:dates');
    const revoke=vi.spyOn(URL,'revokeObjectURL').mockImplementation(()=>{});
    try{
      saveContractCalendar(dates);
      expect(link.download).toBe('contract-'+dates[0].ymd+'.ics');
      expect(link.click).toHaveBeenCalledOnce();
      expect(link.remove).toHaveBeenCalledOnce();
      expect(revoke).not.toHaveBeenCalled();
      const file=create.mock.calls[0][0] as Blob;
      expect(file.type).toContain('text/calendar');
      expect(await file.text()).toBe(contractCalendar(dates));
      vi.runOnlyPendingTimers();
      expect(revoke).toHaveBeenCalledWith(link.href);
    }finally{vi.unstubAllGlobals();vi.restoreAllMocks();}
  });
});

describe('유료 첫 문장과 무료 소개의 구분',()=>{
  it.each(['duo','annual'])('%s는 결제하면 첫 화면부터 새로운 판단 근거를 읽는다',cat=>{
    for(const birth of ['1960-01-15','1974-02-03','1987-08-16','1993-09-24']){
      const input={...sample,birth,cat,partner:cat==='duo'?'1994-11-24':undefined};
      const free=computeReport(input,0);
      const paid=computeReport(input,2);
      expect(paid.hero.headline).not.toBe(free.hero.headline);
      expect(paid.hero.sub).not.toBe(free.hero.sub);
      expect(paid.hero.sub).not.toMatch(/undefined|NaN|\?\?/);
      if(cat==='duo')expect(paid.hero.headline).toMatch(/금요일 납기 요청은 (대표가|동업자가|처음 전화를 받은 사람이)/);
      else expect(paid.hero.sub).toMatch(/년.*월.*일.*(정재|편재)/);
    }
  });
});
