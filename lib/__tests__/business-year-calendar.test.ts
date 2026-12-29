import {afterEach,describe,expect,it,vi} from 'vitest';
import {POST as business} from '@/app/api/business/route';
import {bookOrder} from '../book-order';
import {bizYearHtml,bizYearIntro,yearWindow} from '../business-year-calendar';
import {decisionMonths} from '../decision-months';
import {chartFromBirth} from '../engine';
import {computeReport} from '../report';
import {CAT_INFO} from '../report-categories';
import {paragraphs} from '../report-pdf';
import {PRODUCT_GUIDES} from '../product-guide';
import {purchaseGuide} from '../purchase-guide';

const sample={cat:'calendar_year',birth:'1993-09-24'};
const chart=chartFromBirth(sample.birth,null);
const at=(iso:string)=>vi.setSystemTime(new Date(iso+'T04:00:00Z'));
const dateParts=(iso:string)=>{
  const [y,m,d]=iso.split('-').map(Number);
  return {y,m,d};
};
const dateLabel=(iso:string)=>{
  const {y,m,d}=dateParts(iso);
  return y+'년 '+m+'월 '+d+'일';
};
const headings=(html:string)=>paragraphs(html).filter(p=>p.heading&&/^\d{4}년 \d+월 · /.test(p.text)).map(p=>p.text.split(' · ')[0]);

describe('이달을 포함한 양력 12개월 사업 일정',()=>{
  afterEach(()=>vi.useRealTimers());
  it.each(['2026-12-20','2026-12-31','2027-01-01','2027-01-15','2028-02-29'])('%s에 열어도 무료 두 달과 구매 열 달이 순서대로 이어진다',today=>{
    vi.useFakeTimers({toFake:['Date']});at(today);
    const {y,m}=dateParts(today);
    const all=Array.from({length:12},(_,i)=>{
      const date=new Date(Date.UTC(y,m-1+i,1));
      return date.getUTCFullYear()+'년 '+(date.getUTCMonth()+1)+'월';
    });
    const expected=yearWindow(chart,dateParts(today));
    const paid=computeReport(sample,2,y-1);
    expect(paid.hero.big).toBe('12');
    expect(paid.hero.sub).toContain(all[0]+' ~ '+all[11]);
    const {chapters}=bookOrder(paid.sections,2,false);
    expect(chapters.map(c=>c.mk)).toEqual(['曆年要','曆年']);
    expect(chapters.flatMap(s=>headings(s.html))).toEqual(all);
    expect(headings(chapters[0].html)).toEqual(all.slice(0,2));
    expect(headings(chapters[1].html)).toEqual(all.slice(2));
    const highlighted=expected.rows.slice(2).filter(row=>['상관','정재','편관'].includes(row.month.star));
    expect(highlighted).toHaveLength(3);
    for(const row of highlighted){
      expect(paid.hero.headline).toContain(Number(row.month.from.slice(5,7))+'월 '+row.title);
      expect(chapters[1].html).toContain(row.title);
    }
    const segments=paragraphs(chapters[1].html).filter(p=>p.text.includes('월 ~ '));
    expect(segments).toHaveLength(4);
    segments.forEach((p,i)=>expect(p.text).toContain(all[i*3]+' ~ '+all[i*3+2]));
    expect(JSON.stringify(paid)).not.toMatch(/큰 판|승부처|조여지는 달|밀어주는 달|남은 \d+개월|\?\?|NaN|undefined/);
    for(const level of [0,1]){
      const free=computeReport(sample,level);
      expect(free.sections[0].html).toBe(chapters[0].html);
      expect(free.sections[1].html).toBe('');
      expect(free.sections[1].teaser).toContain('10개월');
      expect(free.months).toBeUndefined();
      expect(free.appointments).toBeUndefined();
      const body=JSON.stringify(free);
      expect(free.hero.headline).toBe(expected.hero.headline);
      expect(body).not.toContain(paid.hero.headline);
      for(const row of expected.rows.slice(2))expect(body).not.toContain(row.action);
      for(const row of segments)expect(body).not.toContain(row.text);
    }
  });
  it('한국 자정에 양력 달만 이동하고 직전 화면에서 요청한 파일 기간은 보존한다',()=>{
    vi.useFakeTimers({toFake:['Date']});
    vi.setSystemTime(new Date('2026-12-31T14:59:59Z'));
    const dec=computeReport(sample,2);
    vi.setSystemTime(new Date('2026-12-31T15:00:00Z'));
    const jan=computeReport(sample,2);
    expect(dec.hero.sub).toContain('2026년 12월 ~ 2027년 11월');
    expect(jan.hero.sub).toContain('2027년 1월 ~ 2027년 12월');
    expect(dec.asOf).toBe('2026-12-31');
    expect(jan.asOf).toBe('2027-01-01');
    expect(computeReport(sample,2,undefined,false,dec.asOf).sections).toEqual(dec.sections);
  });
  it('열 일간과 모든 시작 월에서 12개 월주와 십성이 수첩의 해당 절기와 같다',()=>{
    for(let d=1;d<=10;d++){
      const c=chartFromBirth('1961-09-'+String(d).padStart(2,'0'),null);
      const reference=[...decisionMonths(c,'2027-01-15'),...decisionMonths(c,'2028-01-15')];
      for(let m=1;m<=12;m++){
        const date={y:2027,m,d:1};
        const result=yearWindow(c,date);
        expect(result.rows).toHaveLength(12);
        expect(result.active).toEqual(decisionMonths(c,'2027-'+String(m).padStart(2,'0')+'-01')[0]);
        expect(new Set(result.rows.map(v=>v.action)).size).toBe(12);
        expect(new Set(result.rows.map(v=>v.title)).size).toBe(12);
        const html=bizYearIntro(result)+bizYearHtml(result);
        expect(html).not.toMatch(/\?\?|undefined|NaN|\[object Object\]/);
        for(const {month} of result.rows){
          expect(month).toEqual(reference.find(entry=>entry.from===month.from));
          expect(html).toContain(Number(month.from.slice(8))+'일 '+month.term+'부터 '+month.name+'월 · '+month.star+'('+month.title+')');
        }
      }
    }
  });
  it.each(['2026-12-20','2027-01-01','2027-01-05','2028-02-03','2028-02-04'])('연간 사업운 한 장은 %s의 실제 월운으로 답하고 입춘 전후를 구별한다',async today=>{
    vi.useFakeTimers({toFake:['Date']});at(today);
    const response=await business(new Request('https://example.com/api/business',{method:'POST',
      body:JSON.stringify({birth:sample.birth,cal:'solar',leap:false,topic:'annual'})}));
    const sheet=await response.json();
    expect(response.status).toBe(200);
    const active=decisionMonths(chart,today)[0];
    const plan=yearWindow(chart,dateParts(today));
    expect(sheet.asOf).toBe(today);
    expect(sheet.annual).toContain(active.annual);
    expect(sheet.answer).toContain(active.name+'월');
    expect(sheet.answer).toContain(active.star);
    expect(sheet.answer).toContain(plan.rows[0].action);
    if(plan.before)expect(sheet.answer).toContain(plan.before);
    expect(sheet.annual.includes('입춘 전')).toBe(active.year<Number(today.slice(0,4)));
    for(const row of plan.rows.slice(2))expect(sheet.answer).not.toContain(row.action);
  });
  it.each(['2026-12-20','2027-01-01','2027-01-10'])('%s의 990원 달력과 6,900원 한 해 사업운은 범위와 질문이 구분된다',today=>{
    vi.useFakeTimers({toFake:['Date']});at(today);
    const months=decisionMonths(chart,today);
    const calendar=computeReport(sample,2).sections.map(s=>s.html).join('');
    const annual=computeReport({...sample,cat:'annual'},2).sections.map(s=>s.html).join('');
    expect(CAT_INFO.calendar_year.price).toBe(990);
    expect(CAT_INFO.annual.price).toBe(6900);
    expect(annual).toContain(dateLabel(months[0].from)+'부터 '+dateLabel(months[11].to)+'까지');
    expect(annual.match(/(사업운|계약운|금전운|동업운) · /g)).toHaveLength(48);
    expect(calendar).not.toMatch(/(사업운|계약운|금전운|동업운) · |재계약 60일|장비를 들이면/);
    expect(PRODUCT_GUIDES.calendar_year.scope).toContain('양력 12개월');
    expect(PRODUCT_GUIDES.annual.scope).toContain('절기월');
    expect(purchaseGuide.calendar_year.limit).toMatch(/후보 날짜 비교.*30일.*질문 48개.*한 해 사업운/);
  });
});
