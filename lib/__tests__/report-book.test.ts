import {describe,expect,it,vi} from 'vitest';
import {computeReport, type ReportInput} from '../report';
import {bookOrder} from '../book-order';
import {reportDocument} from '../report-document';
import {paragraphs} from '../report-pdf';
import {POST} from '@/app/api/report/pdf/route';
import {entitlement} from '../entitle';
import {getReport} from '../store';
import {ENTRY_QUESTIONS} from '../reading-focus';

vi.mock('../store',()=>({
  getReportAccess:async()=>({owner:null,token:'access'}),
  getReport:vi.fn(async()=>sample),
}));
vi.mock('../supabase/server',()=>({requireUser:async()=>null,authEnabled:()=>true}));
vi.mock('../buyer-report-access',()=>({buyerCanViewReport:async()=>false}));
vi.mock('../entitle',()=>({
  adminBypass:async()=>false,
  entitlement:vi.fn(async()=>({level:2,bpass:false,admin:false})),
}));
const sample:ReportInput={name:'예시',birth:'1993-09-24',time:'09:20',city:'안양',gender:'M',cat:'daepyo',focusId:'card-money'};

describe('구매한 대표 사주',()=>{
  it('돈을 묻는 첫 화면에서 시작한 사례가 견적과 계약까지 이어진다',()=>{
    const paid=computeReport(sample,2);
    const book=paid.book!;
    expect(book.chapters.map(c=>c.label)).toEqual(['타고난 기질','사업운','금전운','계약운','동업운','대운과 앞으로 3년']);
    expect(book.chapters[0].title).toContain('무신');
    expect(book.chapters[2].paragraphs.join(' ')).toMatch(/120,000원.*48,000원.*360,000원/);
    expect(book.chapters[3].paragraphs.join(' ')).toContain('시안');
    const {chapters,more}=bookOrder(paid.sections,2,true);
    expect(chapters).toEqual([]);
    expect(more).toHaveLength(paid.sections.filter(s=>s.html).length);
    expect(computeReport(sample,0).book).toBeUndefined();
  });
  it.each(Object.entries(ENTRY_QUESTIONS))('첫 질문 유지 및 시간 미상 처리 %s',(focusId,entry)=>{
    const {book}=computeReport({...sample,focusId,gender:undefined,time:null,city:undefined},2);
    expect(book?.question).toBe(entry.question);
    expect(book?.answer.length).toBeGreaterThan(25);
    expect(JSON.stringify(book)).not.toMatch(/undefined|NaN|\?\?/);
    expect(book?.chapters[5].paragraphs[0]).toContain('성별');
  });
  it.each(['calendar_year','gunghap','daeun','annual','sajeong'])('결제한 %s 본문에는 미리보기 빈칸이 없다',cat=>{
    const {sections}=computeReport({...sample,cat,partner:'1994-11-24',legal:'2019-06-14'},cat==='sajeong'?1:2);
    const {chapters}=bookOrder(sections,2,false);
    expect(chapters.length).toBeGreaterThan(0);
    expect(chapters.map(s=>s.html).join('')).not.toMatch(/\?\?|나머지 -\d+개월/);
  });
});

const request=(fields:Record<string,string>,headers?:Record<string,string>)=>POST(new Request('https://example.com/api/report/pdf',{method:'POST',headers,body:new URLSearchParams(fields)}));
describe('PDF 파일과 열람 권한',()=>{
  it('다른 사이트와 소유권 없는 요청, 미결제 요청을 거부한다',async()=>{
    const valid={id:'sample',t:'access'};
    expect((await request(valid,{'sec-fetch-site':'cross-site'})).status).toBe(403);
    expect((await request({})).status).toBe(400);
    expect((await request({...valid,t:'other',level:'2'})).status).toBe(403);
    expect(getReport).not.toHaveBeenCalled();
    vi.mocked(entitlement).mockResolvedValueOnce({level:0,bpass:false,admin:false});
    expect((await request(valid)).status).toBe(402);
    const free=await reportDocument(valid.id,valid.t,undefined,'free');
    expect(free.status).toBe(200);
    expect(free.data?.book).toBeUndefined();
    expect(free.data?.level).toBe(0);
  });
  it('구매자에게 실제 한글 PDF를 내려주고 파일을 캐시하지 않는다',async()=>{
    const response=await request({id:'sample',t:'access',edition:'paid'});
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('content-disposition')).toMatch(/^attachment;.*\.pdf/);
    const data=Buffer.from(await response.arrayBuffer());
    expect(data.subarray(0,5).toString()).toBe('%PDF-');
    expect(data.subarray(-15).toString()).toContain('%%EOF');
  },15000);
  it('제목과 문단, 달력의 날짜를 지키고 기능 버튼은 제외한다',()=>{
    expect(paragraphs('<h3>기질</h3><button>결제</button><p>금전운</p><div class="bcd">7<span class="bcm" title="계약"></span></div>')).toEqual([
      {text:'기질',heading:true},{text:'금전운',heading:false},{text:'7일 계약',heading:false},
    ]);
  });
});
