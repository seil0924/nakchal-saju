import {describe,it,expect,vi} from 'vitest';
import {bookOrder} from '../book-order';
import {computeReport,type ReportInput,type ReportResult} from '../report';
import {offerFor,paidInput,CALENDAR_KEYS} from '../offers';
import {paragraphs,appendixForPrint,reportPdf} from '../report-pdf';
import {readingPassages} from '../report-pdf-flow';

const input={birth:'1993-09-24',time:'09:20',gender:'M',city:'안양',catalogDate:'2026-12-29',catalogVersion:2} as const;
const partner='1994-11-24';
const cands=['2027-01-12','2027-01-15','2027-01-19'];
const keys=(data:ReportResult)=>data.sections.map(s=>s.mk);
const find=(data:ReportResult,mk:string)=>data.sections.find(s=>s.mk===mk)?.html;
const yearKeys=['年序','年一','年二','年三','年四','年策','丁序','丁命','丁春','丁夏','丁秋','丁冬','丁結'];
const decadeKeys=['財序','財今','財一','財二','財三','財四','財五','財六','財七','財八','財九','財轉','財結'];
const duoKeys=['同點','同','伴序','伴役','伴財','伴決','伴時'];
function paid(params:ReportInput) {
  const data=computeReport(params,2);
  expect(data.productLabel).toBe(offerFor(params)?.name);
  expect(data.purchasePreview).toBeNull();
  expect(data.sections.every(s=>s.html&&!s.teaser&&!/undefined|NaN|\[object Object\]/.test(s.html))).toBe(true);
  expect(new Set(keys(data)).size).toBe(data.sections.length);
  expect(data.meta.chapters).toBe(data.sections.length);
  return data;
}

describe('개편판 구매 범위',()=>{
  it.each(['daepyo','decade'])('%s에서 대표 사주와 10년을 함께 읽고 첫 3년은 해마다 한 번씩 다룬다',cat=>{
    const r=paid({...input,cat,ownerStage:'starting',concern:'start'});
    expect(keys(r)).toEqual(expect.arrayContaining(decadeKeys));
    expect(r.book?.chapters.some(ch=>ch.years)).toBe(false);
    expect(r.consultation?.others).toHaveLength(6);
    expect(r.title).toContain('예비창업자');
    const before=computeReport({...input,catalogVersion:undefined,cat:'daepyo',ownerStage:'starting',concern:'start'},2);
    const years=before.book!.chapters.find(ch=>ch.years)!.years!;
    years.forEach((year,i)=>expect(find(r,decadeKeys[i+1])).toContain(year.body.at(-1)!));
    expect(keys(r)).not.toContain('年一');
  });
  it('기존 대표 단독판과 신규 10년판을 구분하고 옛 대운 구매자는 통합판도 읽는다',()=>{
    const before={...input,catalogVersion:undefined,cat:'daepyo'};
    const r=computeReport(paidInput(before),2);
    expect(r.productLabel).toBe('대표 사주');
    expect(r.book?.chapters.at(-1)?.years).toHaveLength(3);
    expect(keys(r)).not.toContain('財轉');
    expect(paid(paidInput({...before,cat:'decade'})).book).toBeDefined();
  });
  it.each(['annual','newyear'])('%s에는 2027년과 처음 읽은 절기월부터 12개월이 모두 남는다',cat=>{
    vi.useFakeTimers();
    try{
      vi.setSystemTime(new Date('2026-12-29T01:00:00Z'));
      const r=paid({...input,cat});
      expect(keys(r).sort()).toEqual([...yearKeys].sort());
      expect(find(r,'年序')).toContain('2026년 12월 29일');
      expect(find(r,'年序')).not.toContain('한 달씩 이동');
      expect(find(r,'丁序')).toContain('2027년 1월 1일');
      vi.setSystemTime(new Date('2027-05-25T01:00:00Z'));
      const reopened=paid({...input,cat});
      expect(reopened.sections).toEqual(r.sections);
    }finally{vi.useRealTimers();}
  });
  it.each(CALENDAR_KEYS)('%s에서 투찰, 월간, 연간, 입력한 후보일을 모두 비교한다',cat=>{
    const r=paid({...input,cat,cands});
    expect(keys(r)).toEqual(expect.arrayContaining(['率','擇','曆','曆詳','曆年要','曆年','較','較詳']));
    expect(r.appointments).toHaveLength(3);
    for(const [source,key] of [['sajeong','擇'],['calendar','曆詳'],['calendar_year','曆年'],['bigyo','較詳']]){
      const before=computeReport({...input,catalogVersion:undefined,cat:source,cands},2);
      expect(find(r,key)).toEqual(find(before,key));
    }
    if(cat!=='bigyo')expect(keys(paid({...input,cat}))).not.toContain('較詳');
  });
  it('동업 심층은 입력한 사람과의 기본 궁합까지만 추가한다',()=>{
    const r=paid({...input,cat:'duo',partner,ally:'2017-03-05'});
    expect(keys(r).sort()).toEqual([...duoKeys].sort());
    expect(find(r,'同')).toEqual(find(computeReport({...input,cat:'gunghap',partner},2),'同'));
  });
  it.each([true,false])('대표 세트 1인 여부 %s에 따라 본문과 인쇄용 목차가 일치한다',solo=>{
    const r=paid({...input,cat:'strategy',partner,solo});
    const expected=[...yearKeys,...decadeKeys,'策',...(solo?[]:duoKeys)];
    expect(keys(r)).toEqual(expect.arrayContaining(expected));
    expect(find(r,'策')).toContain('90일째');
    const {chapters,more}=bookOrder(r.sections,2,true);
    expect(chapters.map(ch=>ch.mk).sort()).toEqual([...expected].sort());
    const parts=chapters.map(s=>({mk:s.mk,title:s.t,rows:paragraphs(s.html)}));
    const passages=readingPassages(r,parts,appendixForPrint(r.book!,more));
    const names=passages.filter(p=>p.kind==='chapter').map(p=>p.text);
    for(const chapter of chapters)expect(names).toContain(chapter.t);
    if(solo){
      expect(r.solo).toBe(true);
      expect(find(r,'策')).not.toMatch(/두 사람|동업자/);
      expect(r.sections).toEqual(paid({...input,cat:'strategy',solo}).sections);
    }
  });
  it.each(['strategy','duo','daepyo','decade','annual','newyear',...CALENDAR_KEYS])('%s의 공유·미결제 화면에는 추가 권한이 없다',cat=>{
    const params={...input,cat,partner,cands};
    for(const level of [0,1]){
      const free=computeReport(params,level);
      expect(keys(free)).toEqual(keys(computeReport({...params,catalogVersion:undefined},level)));
      expect(free.sections.filter(s=>!s.free&&!(level===1&&s.tier==='taekil')).every(s=>!s.html)).toBe(true);
      expect(free.book).toBeUndefined();
      expect(free.appointments).toBeUndefined();
    }
  });
  it('1인 세트는 상대를 입력하지 않고도 시작되며 미리보기에는 자금 사례가 없다',()=>{
    const r=computeReport({...input,cat:'strategy',solo:true,gender:undefined},0);
    expect(r.hasGender).toBe(false);
    expect(r.solo).toBe(true);
    expect(keys(r).some(mk=>mk.startsWith('伴'))).toBe(false);
    expect(find(r,'策')).toBe('');
    expect(r.hero.headline).toContain('혼자');
    expect(()=>computeReport({...input,catalogVersion:undefined,cat:'strategy',solo:true},0)).toThrow();
  });
  it.each(['strategy','newyear'])('%s의 통합 목차와 마지막 장까지 PDF 파일을 만든다',async cat=>{
    const r=paid({...input,cat,...(cat==='strategy'&&{partner})});
    const file=await reportPdf({...r,cat,level:2});
    expect(file.subarray(0,5).toString()).toEqual('%PDF-');
    expect(file.subarray(-16).toString()).toContain('%%EOF');
  },20000);
});
