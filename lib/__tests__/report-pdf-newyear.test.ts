import {afterEach,describe,expect,it,vi} from 'vitest';
import PDFDocument from 'pdfkit';
import {computeReport} from '../report';
import {annualPageStarts,paragraphs,reportPdf} from '../report-pdf';

afterEach(()=>vi.restoreAllMocks());

describe('2027년 개인 신년운세 PDF',()=>{
  it('제목은 첫 설명과, 월주 근거는 앞 문단과 함께 싣는다',()=>{
    const row=(kind:'chapter'|'heading'|'text'|'note',height:number)=>({kind,height,gap:5});
    const plan=annualPageStarts([
      row('text',50),row('chapter',15),row('heading',15),row('text',30),row('note',15),
      row('heading',20),row('text',40),row('note',20),
    ],100);
    expect(plan).toEqual([0,1,5]);
  });

  it.each(['08:45',null])('시각 %s의 표지와 원문, 12개 월별 바로가기가 같은 명식과 순서를 쓴다',async time=>{
    // PDFKit에 실제 그린 줄을 순서대로 모아 웹의 원문·월별 단락과 대조한다.
    const result=computeReport({birth:'1993-09-24',city:'서울',gender:'M',time,cat:'newyear'},2);
    const write=vi.spyOn(PDFDocument.prototype,'text');
    const pdf=await reportPdf({...result,cat:'newyear',level:2});
    const lines=write.mock.calls as unknown as [string,number,number][];
    const texts=lines.map(([text])=>text);
    expect(texts).toContain('戊申');
    expect(texts).toContain(time?'丙辰':'시간 모름');
    expect(texts).toContain('편인  ·  정인');
    expect(texts).toContain('정인  ·  겁재');
    const main=lines.slice(texts.indexOf(result.sections[0].t),texts.lastIndexOf('목차'));
    const pages=[''];
    for(const [text,x,y] of main){
      if(text==='목차로' && y<78)pages.push('');
      if(x>=48 && y>=78 && y<790)pages[pages.length-1]+=text;
    }
    const body=pages.join('');
    const rows=result.sections.flatMap(s=>paragraphs(s.html));
    rows.forEach((r,i)=>{
      if(!r.heading || !/^\d{1,2}월 · /.test(r.text))return;
      const note=rows.slice(i+1).find(p=>/^..월 · 천간 /.test(p.text));
      expect(note).toBeDefined();
      const monthly=pages.find(page=>page.includes(r.text));
      expect(monthly).toContain(note!.text);
    });
    const original=result.sections.flatMap(s=>[s.t,...paragraphs(s.html).map(p=>p.text)]).join('');
    expect(body.replace(/\s/g,'')).toEqual(original.replace(/\s/g,''));
    const destinations=pdf.toString('latin1').match(/\(part-\d+\) \[\d+ 0 R \/XYZ/g);
    expect(destinations).toHaveLength(2+result.sections.length+12);
    const months=texts.slice(texts.lastIndexOf('월별 풀이 바로가기')+1).filter(t=>/^\d+월$/.test(t));
    expect(months).toEqual(Array.from({length:12},(_,i)=>(i+1)+'월'));
  },60000);
});
