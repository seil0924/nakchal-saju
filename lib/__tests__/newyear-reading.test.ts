import {afterEach,describe,expect,it,vi} from 'vitest';
import {bookOrder} from '../book-order';
import {decisionMonths} from '../decision-months';
import {chartFromBirth,sajuYearOf} from '../engine';
import {ILGAN,stemStar} from '../ilgan';
import {newYearLine,newYearReading} from '../newyear-reading';
import {ownerCycle} from '../owner-cycle';
import {computeReport} from '../report';
import {CAT_INFO} from '../report-categories';
import {paragraphs} from '../report-pdf';
import {HIDDEN_STEMS,interpretChart} from '../saju-interpretation';
import {ZHI_KO} from '../siksin';

const input={birth:'1993-09-24',time:'09:20',gender:'M' as const,city:'안양',cat:'newyear'};
const c=chartFromBirth(input.birth,input.time,'solar',false,input.city);
const rhythm=ownerCycle(input,c,'2026-12-20');
const markers=['丁序','丁命','丁春','丁夏','丁秋','丁冬','丁結'];
const dates=['1월 5일 소한','2월 4일 입춘','3월 6일 경칩','4월 5일 청명','5월 6일 입하','6월 6일 망종',
  '7월 7일 소서','8월 8일 입추','9월 8일 백로','10월 8일 한로','11월 8일 입동','12월 7일 대설'];
const pillars=['신축','임인','계묘','갑진','을사','병오','정미','무신','기유','경술','신해','임자'];
const textOf=(report:ReturnType<typeof newYearReading>)=>report.sections.map(s=>s.html).join('');
const bad=/NaN|undefined|\[object Object\]|\?\?|�|반드시|무조건|매출이 오릅|큰돈을 벌|대박|당첨|100%|확률|망합니다|불길|성공을 보장|투자하세요|내년 1월|2028년|가격표를 보|결제하|펼쳐 보/;

describe('2027년 정미년 신년 사업운',()=>{
  afterEach(()=>vi.useRealTimers());
  it('무료로 병오년과 정미년의 차이, 1~2월과 입춘 전후를 직접 읽는다',()=>{
    const free=newYearReading(c,rhythm,false);
    const paid=newYearReading(c,rhythm,true);
    expect(free.hero.headline).toBe(newYearLine(c));
    expect(free.hero.sub).toMatch(/2026년 병오년.*편인.*2027년 정미년.*정인/);
    expect(free.sections.map(s=>s.mk)).toEqual(markers);
    expect(free.sections[0]).toEqual(paid.sections[0]);
    expect(free.sections[0].tier).toBe('free');
    expect(free.sections[0].free).toBe(true);
    expect(free.sections.slice(1).every(s=>s.html===''&&!s.free&&s.tier==='full'&&s.teaser)).toBe(true);
    const opening=textOf(free);
    for(const date of dates.slice(0,2))expect(opening).toContain(date);
    for(const token of ['무토','1월 1일부터 4일까지','경자월','신축월','상관','겁재','임인월','편재','편관','2월 3일까지','정미년','입춘'])expect(opening).toContain(token);
    expect(opening).not.toMatch(/경칩|갑진월|7월 7일|재계약|무오 대운|<details|<a /);
    for(const s of paid.sections.slice(1)){
      expect(s.html.length).toBeGreaterThan(400);
      for(const row of paragraphs(s.html).filter(p=>!p.heading&&p.text.length>20)){
        expect(JSON.stringify(free)).not.toContain(row.text);
      }
    }
    expect(sajuYearOf(2027,2,3)).toBe(2026);
    expect(sajuYearOf(2027,2,4)).toBe(2027);
  });

  it('구매 후 PDF와 웹 모두 무료 첫 장부터 본문을 이어 읽고 12월에서 맺는다',()=>{
    const report=newYearReading(c,rhythm,true);
    const {chapters,more}=bookOrder(report.sections,2,false);
    expect(chapters.map(s=>s.mk)).toEqual(markers);
    expect(more).toEqual([]);
    const rows=chapters.flatMap(s=>paragraphs(s.html));
    const headings=rows.filter(r=>r.heading).map(r=>r.text);
    expect(headings.filter(h=>/^\d+월 · /.test(h)).map(h=>parseInt(h))).toEqual(Array.from({length:12},(_,i)=>i+1));
    expect(headings.filter(h=>/^\d분기 · /.test(h)).map(h=>parseInt(h))).toEqual([1,2,3,4]);
    const text=rows.map(r=>r.text).join('\n');
    expect(text).not.toMatch(bad);
    expect(text).toMatch(/태어난 시각을 포함한 여덟 글자.*식상/);
    expect(text).toContain('무오 대운');
    expect(text).toMatch(/새 거래 · 2월 4일 입춘 · 12월 7일 대설/);
    expect(text).toContain('기존 거래와 재계약 · 10월 8일 한로');
    expect(text).toContain('계약서에 서명하기 전 · 5월 6일 입하');
    expect(text).toContain('수금과 잔금 · 3월 6일 경칩');
    expect(text).toContain('정재가 정관보다 먼저');
    expect(report.hero.sub).toMatch(/2월 4일과 12월 7일.*3월 6일/);
    expect(text).not.toMatch(/재계약 60일|90일 실행|질문 48개|2028|<svg|<form|<button/);
  });

  it('열 일간마다 열두 달의 장면이 다르고 두 별은 해당 월주와 본기에 맞는다',()=>{
    const scenes=new Set<string>();
    const lines=new Set<string>();
    for(let d=15;d<=24;d++){
      const birth='1993-09-'+d;
      const chart=chartFromBirth(birth,null);
      const r=ownerCycle({birth},chart,'2029-08-25');
      const snapshots=JSON.stringify([chart,r]);
      const report=newYearReading(chart,r,true);
      expect(JSON.stringify([chart,r])).toBe(snapshots);
      const text=textOf(report);
      expect(text).not.toMatch(bad);
      expect(text).toContain('성별을 선택하지 않아');
      expect(text).toContain('태어난 시각을 빼고 본 여섯 글자');
      expect(text).not.toMatch(/시지 |[가-힣]{2} 대운의/);
      expect(report.hero.label).toContain(ILGAN[chart.dGan].slug);
      lines.add(report.hero.headline);
      const natal=report.sections.find(s=>s.mk==='丁命')!.html;
      expect(natal).toContain(interpretChart(chart).monthStar);
      expect(natal).toContain(stemStar(chart.dGan,5));
      const rows=paragraphs(text);
      const paragraphsOnly=rows.filter(r=>!r.heading&&r.text.length>24).map(r=>r.text);
      expect(new Set(paragraphsOnly).size).toBe(paragraphsOnly.length);
      const ms=decisionMonths(chart,'2027-01-15');
      for(const [index,m] of ms.entries()){
        const pos=rows.findIndex(x=>x.heading&&x.text.startsWith((index+1)+'월 · '));
        expect(pos).toBeGreaterThan(-1);
        expect(rows[pos+1].text).toContain(dates[index]);
        expect(rows[pos+1].text).toContain(pillars[index]+'월');
        const scene=rows[pos+2].text;
        expect(scene).toContain(m.star);
        expect(scene).toContain(m.branch);
        scenes.add(scene);
        const hidden=HIDDEN_STEMS[ZHI_KO.indexOf(m.branchName)].at(-1)!;
        const next=rows.findIndex((row,i)=>i>pos&&row.heading);
        const evidence=rows.slice(pos+3,next).find(row=>row.text.startsWith(m.name+'월 · 천간 '));
        expect(evidence?.text).toContain(ILGAN[(index+7)%10].slug+'('+m.star+')');
        expect(evidence?.text).toContain('본기 '+ILGAN[hidden].slug+'('+m.branch+')');
      }
      const costDates=ms.filter(m=>m.star==='겁재').map(m=>Number(m.from.slice(5,7))+'월 '+Number(m.from.slice(8))+'일');
      expect(text).toContain(costDates.join('과 ')+'에 시작하는 겁재의 달');
      for(const [star,phrase] of [['편재','새 거래 ·'],['식신','기존 거래와 재계약 ·'],['정관','계약서에 서명하기 전 ·'],['정재','수금과 잔금 ·']] as const){
        const title=rows.find(row=>row.heading&&row.text.startsWith(phrase))?.text;
        ms.forEach((m,i)=>{if(m.star===star)expect(title).toContain(dates[i]);});
      }
    }
    expect(lines.size).toBe(10);
    expect(scenes.size).toBe(120);
  });

  it('같은 일주라도 태어난 달의 글자가 다시 오는 시점과 월령 풀이가 다르다',()=>{
    const monthOf=(birth:string)=>{
      const chart=chartFromBirth(birth,null);
      const result=newYearReading(chart,ownerCycle({birth},chart,'2027-03-01'),true);
      const months=textOf(result).split(/<h3>\d+월 · /).slice(1).map(t=>t.split('</div>')[0]);
      const hits=months.filter(html=>html.includes('태어난 달의 아래 글자')||html.includes('태어난 달의 두 글자'));
      expect(hits).toHaveLength(1);
      return {chart,hit:hits[0]};
    };
    const one=monthOf('1993-09-24'),two=monthOf('1993-11-23');
    expect([one.chart.dGan,one.chart.dZhi]).toEqual([two.chart.dGan,two.chart.dZhi]);
    expect(one.hit).toContain('9월 8일 백로');
    expect(two.hit).toContain('11월 8일 입동');
    expect(monthOf('1967-09-17').hit).toContain('태어난 달의 두 글자 기유가 그대로 돌아옵니다');
  });
  it('음력 윤달과 그에 대응하는 양력 생일은 같은 신년운을 낸다',()=>{
    const lunar=computeReport({...input,birth:'2023-02-01',cal:'lunar',leap:true},2);
    const solar=computeReport({...input,birth:'2023-03-22',cal:'solar'},2);
    expect(lunar.hero).toEqual(solar.hero);
    expect(lunar.sections).toEqual(solar.sections);
    expect(textOf(lunar)).not.toContain('2023-02-01');
  });
  it('같은 생일에서 시각을 모르면 시주의 뿌리를 넣지 않는다',()=>{
    const known=textOf(newYearReading(c,rhythm,true));
    const six=chartFromBirth(input.birth,null);
    const unknown=textOf(newYearReading(six,ownerCycle({birth:input.birth,gender:input.gender},six,'2027-12-01',2027),true));
    expect(known).toContain('시지 진');
    expect(unknown).not.toContain('시지 진');
    expect(unknown).toContain('시주가 더해지면');
    expect(unknown).toContain('두 달가량');
  });
  it('60개 일주에서 충·육합·일지 반복은 해당 월지에서 한 번씩만 설명한다',()=>{
    const days=new Set<string>();
    for(let d=0;d<60;d++){
      const birth=new Date(Date.UTC(1972,1,d+1)).toISOString().slice(0,10);
      const chart=chartFromBirth(birth,null);
      const r=ownerCycle({birth},chart,'2026-12-20');
      const body=textOf(newYearReading(chart,r,true));
      days.add(chart.dGan+'-'+chart.dZhi);
      const lines=body.split(/<h3>\d+월 · /).slice(1).map(t=>t.split('</div>')[0]);
      expect(lines).toHaveLength(12);
      expect(body).not.toMatch(bad);
      expect(lines.filter(v=>v.includes('마주 보는 충'))).toHaveLength(1);
      expect(lines.filter(v=>v.includes('육합을 이룹니다'))).toHaveLength(1);
      expect(lines.filter(v=>v.includes('일지와 이달의 지지가 모두'))).toHaveLength(1);
      for(const [j,s] of lines.entries()){
        const branch=(j+1)%12;
        expect(s.includes('마주 보는 충')).toBe(Math.abs(chart.dZhi-branch)===6);
        expect(s.includes('육합을 이룹니다')).toBe((chart.dZhi+branch)%12===1);
      }
    }
    expect(days.size).toBe(60);
  });

  it.each([
    ['1970-02-25','F',1],['1972-03-21','M',2],['1971-02-15','F',7],['1970-06-15','M',12],
  ] as const)('%s 출생 %s의 대운 전환월이 %s월이면 그 해에 걸치는 대운만 보인다',(birth,gender,month)=>{
    const person={birth,gender,time:'09:20'};
    const chart=chartFromBirth(birth,person.time);
    const r=ownerCycle(person,chart,'2026-12-20');
    const list=r.cycle!.blocks;
    const n=list.findIndex(b=>b.from.y===2027);
    expect(n).toBeGreaterThan(0);
    expect(list[n].from.m).toBe(month);
    const result=newYearReading(chart,r,true);
    const body=textOf(result);
    expect(body).toContain(list[n].ganjiKo+' 대운의 '+list[n].star);
    if(month===1)expect(body).not.toContain(list[n-1].ganjiKo+' 대운');
    else expect(body).toContain(list[n-1].ganjiKo+' 대운');
    if(month===2)expect(body).toContain('아직 입춘이 오기 전');
    expect(result).toEqual(newYearReading(chart,ownerCycle(person,chart,'2038-03-20'),true));
  });
  it('생시 미상이면 대운의 오차를 말하고 산출 구간 밖 대운은 추정하지 않는다',()=>{
    const make=(birth:string,throughYear?:number)=>{
      const chart=chartFromBirth(birth,null);
      return textOf(newYearReading(chart,ownerCycle({birth,gender:'F'},chart,'2027-04-26',throughYear),true));
    };
    expect(make('1978-08-28')).toContain('두 달가량 달라질 수 있습니다');
    expect(make('1930-07-11')).toContain('계산한 대운의 범위를 벗어납니다');
    expect(make('1930-07-11',2027)).toContain('대운의 ');
    expect(make('2026-06-15',2027)).toContain('첫 대운이 시작되기 전');
  });

  it('신년판은 연말·연초·입춘·윤일에 동일하며 기존 연간 분석만 조회 절기월을 따른다',()=>{
    vi.useFakeTimers({toFake:['Date']});
    const expected=newYearReading(c,rhythm,true);
    expect(CAT_INFO.newyear.price).toBe(9900);
    expect(CAT_INFO.newyear.mks).toEqual(markers);
    for(const day of ['2026-12-20','2027-01-01','2027-02-04','2027-12-31','2028-02-29']){
      vi.setSystemTime(new Date(day+'T08:00:00Z'));
      const fixed=computeReport(input,2);
      expect(fixed.hero).toEqual(expected.hero);
      expect(fixed.sections).toEqual(expected.sections);
      expect(fixed.months).toBeUndefined();
      const rolling=computeReport({...input,cat:'annual'},2);
      const [y,m,d]=decisionMonths(c,day)[0].from.split('-').map(Number);
      expect(textOf(rolling)).toContain(y+'년 '+m+'월 '+d+'일부터');
      expect(rolling.sections.some(s=>markers.includes(s.mk))).toBe(false);
    }
  });

  it.each([0,1])('서버 레벨 %i에는 유료 장과 거래일 요약이 들어가지 않는다',level=>{
    const free=computeReport(input,level);
    expect(free.sections).toEqual(newYearReading(c,rhythm,false).sections);
    expect(free.hero).toEqual(newYearReading(c,rhythm,false).hero);
    expect(JSON.stringify(free)).not.toMatch(/3월 6일 경칩|계약서에 서명하기 전 ·|7월 7일 소서|일을 넓힐 때와 지출|정미년을 품은 열 해/);
  });
});
