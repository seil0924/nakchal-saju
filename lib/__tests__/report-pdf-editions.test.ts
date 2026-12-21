import {describe,it,expect,vi,afterEach} from 'vitest';
import PDFDocument from 'pdfkit';
import {computeReport} from '../report';
import {bookOrder} from '../book-order';
import {appendixForPrint,paragraphs,reportPdf} from '../report-pdf';
import {readingPassages} from '../report-pdf-flow';
import {CAT_INFO} from '../report-categories';

const cases=Object.keys(CAT_INFO).filter(cat=>cat!=='newyear');
const sample=(cat:string,time:string|null)=>computeReport({
  cat,time,gender:'F',birth:'1976-12-16',city:'부산',
  partner:'1971-06-23',ally:'2004-10-21',legal:'2011-04-10',client:'1993-05-17',clientCore:true,
  jari:{deg:145,km:12,door:2,desk:6},cands:['2028-01-04','2028-01-06','2028-01-13'],
},2);
const normalize=(s:string)=>s.replace(/⚠️?/g,'주의').replace(/\s/g,'');
afterEach(()=>vi.restoreAllMocks());

describe('구매한 상품의 인쇄 원문',()=>{
  it.each(cases)('%s의 표와 본문, 기본 사례를 인쇄 순서에 빠짐없이 포함한다',cat=>{
    const r=sample(cat,'11:08');
    const {chapters,more}=bookOrder(r.sections,2,!!r.book);
    const parts=chapters.map(s=>({mk:s.mk,title:s.t,rows:paragraphs(s.html)}));
    const appendix=r.book?appendixForPrint(r.book,more):[];
    const rows=readingPassages(r,parts,appendix);
    const content=normalize(rows.map(t=>t.text).join(''));
    expect(rows.length).toBeGreaterThan(5);
    expect(content).not.toMatch(/undefined|NaN|\[objectObject\]/);
    for(const section of [...parts,...appendix]){
      expect(content).toContain(normalize(section.title));
      for(const p of section.rows)if(p.text.length>4)expect(content).toContain(normalize(p.text));
    }
    if(r.book){
      for(const chapter of r.book.chapters){
        expect(content).toContain(normalize(chapter.title));
        for(const p of chapter.paragraphs)expect(content).toContain(normalize(p));
      }
      expect(content).toContain(normalize(r.quote!.job));
      expect(content).toContain(normalize(r.quote!.nextStep));
      expect(content).toContain('시간당');
    }
    if(cat==='annual'||cat==='strategy')
      expect(rows.filter(p=>p.index && /^\d{4}년 \d+월 \d+일 ~ /.test(p.text)).length).toBeGreaterThanOrEqual(12);
  });
  it.each(['calendar','duo','annual'])('%s에서 모르는 시각과 웹의 실제 소제목을 보고서에 표시한다',async cat=>{
    const r=sample(cat,null);
    const spy=vi.spyOn(PDFDocument.prototype,'text');
    const pdf=await reportPdf({...r,cat,level:2});
    const lines=spy.mock.calls.map(call=>String(call[0]));
    const text=normalize(lines.slice(0,lines.lastIndexOf('목차')).join(''));
    expect(lines).toContain('시간 모름');
    expect(lines).toContain('목차로');
    expect(lines).toContain('월지 본기');
    expect(lines).toContain('일지 본기');
    for(const s of r.sections){
      for(const p of paragraphs(s.html))if(p.text.length>4)expect(text).toContain(normalize(p.text));
    }
    const raw=pdf.toString('latin1');
    expect(raw).not.toMatch(/\/S \/(?:URI|Launch|JavaScript)\b/);
    expect(raw.match(/\/D \(contents\)/g)).toHaveLength(raw.match(/\/Type \/Page\b/g)!.length-1);
    expect(raw.match(/\/D \(part-\d+\)/g)!.length).toBeGreaterThan(2+r.sections.length);
  },30000);
  it('발주처 패스의 상세 목차와 무료 사본을 분리한다',async()=>{
    const input={cat:'balju',birth:'1965-06-21',client:'1989-03-23',clientCore:true};
    const trial=computeReport(input,0);
    const full=computeReport(input,0,undefined,true);
    const spy=vi.spyOn(PDFDocument.prototype,'text');
    await reportPdf({...trial,cat:'balju',level:0});
    const limited=spy.mock.calls.map(c=>String(c[0]));
    expect(limited).not.toContain('목차로');
    spy.mockClear();
    await reportPdf({...full,cat:'balju',level:0});
    const printed=spy.mock.calls.map(c=>String(c[0]));
    expect(printed).toContain('목차로');
    const starts=paragraphs(full.sections[0].html).filter(p=>p.heading && !trial.sections[0].html.includes(p.text));
    expect(starts.length).toBeGreaterThan(0);
    for(const p of starts){
      expect(normalize(printed.join(''))).toContain(normalize(p.text));
      expect(normalize(limited.join(''))).not.toContain(normalize(p.text));
    }
  },30000);
});
