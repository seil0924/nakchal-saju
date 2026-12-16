// 구매한 사주를 PDF 로 만든다. 브라우저에서 돈다 (app/_components/ReportDownload.tsx).
// 2026-12-15: 서버(pdfkit)에서 만들던 것을 옮겼다. Cloudflare 무료 워커는 압축 3MB·요청당 CPU 10ms 라
// 5MB 한글 글꼴을 펼쳐 수십 쪽을 그리는 일을 못 한다. pdfkit 과 글꼴은 받는 사람이 누를 때만 내려받는다.
// 🔒 서버 모듈을 들이지 않는다. 글꼴·로고·PDFDocument 는 부르는 쪽이 넘긴다 (테스트는 node pdfkit 을 넘긴다).
import { Parser } from 'htmlparser2';
import { bookOrder } from './book-order';
import { CAT_INFO, isCatKey } from './report-categories';
import { GAN_KO,ZHI_KO } from './siksin';
import { kstYmd } from './kst';
import type { ReportResult } from './report';

type Source=ReportResult & {cat:string|null; level:number};
type Paragraph={text:string;heading:boolean};

// 각 장의 문단은 유지하되 SVG 장식, 앱 링크, 조작 버튼은 문서에 넣지 않는다.
export function paragraphs(html:string) {
  const rows:Paragraph[]=[];
  let value='',heading=false, skip=0;
  let day='', month='',mark='';
  let cell=false;
  const dates:string[]=[];
  const finishDates=()=>{if(dates.length){rows.push({text:dates.splice(0).join('   /   '),heading:false});}};
  const block=/^(p|li|tr|br|h[1-6]|div|article|section|blockquote|summary)$/;
  function flush(){
    const text=value.replace(/\s+/g,' ').trim();
    if(text) rows.push({text,heading});
    value='';
  }
  const parser=new Parser({
    onopentag(tag,a){
      const cls=a.class?.split(' ')??[];
      if(skip || cls.some(x=>['choil','bch','bcd-out','bizleg','scwrap'].includes(x)) || (cls.includes('bcd') && (cls.includes('out') || cls.includes('mute'))) || /^(svg|script|style|button|noscript)$/.test(tag) || a.class?.split(' ').includes('no-print')){skip++;return;}
      if(cls.includes('bcd')){flush();cell=true;day='';mark='';return;}
      if(cell){
        if(cls.includes('bcm'))mark=a.title||'';
        return;
      }
      finishDates();
      if(block.test(tag))flush();
      if(/^h\d$/.test(tag))heading=true;
      if(/^(td|th|span|em)$/.test(tag))value+=' ';
    },
    ontext(t){
      if(skip)return;
      if(cell){if(t.endsWith('월'))month=t+' ';else day+=t;return;}
      value+=t;
    },
    onclosetag(tag){
      if(skip){skip--;return;}
      if(cell){
        if(tag==='div'){dates.push(month+day+'일 '+mark);cell=false;if(dates.length===3)finishDates();}
        return;
      }
      finishDates();
      if(block.test(tag))flush();
      if(/^h\d$/.test(tag))heading=false;
      if(/^(td|th|span|em)$/.test(tag))value+=' ';
    },
  });
  parser.end(html);flush();finishDates();
  return rows;
}

const ink='#18283E',red='#AE3D20',muted='#496077',blue='#174977';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PdfKit = new (options: any) => any;
export type PdfAssets = { PDFDocument: PdfKit; font: ArrayBuffer | Uint8Array; tiger: ArrayBuffer | Uint8Array };

export async function reportPdf(data:Source, {PDFDocument, font, tiger}:PdfAssets): Promise<Uint8Array> {
  const product=isCatKey(data.cat)?CAT_INFO[data.cat].name:'사주 리포트';
  const {book,rhythm,months,wonguk,hero,level}=data;
  const {chapters,more}=bookOrder(data.sections,level,!!book);
  const doc=new PDFDocument({font,size:'A4',margin:0,autoFirstPage:false,info:{Title:'낙찰사주 · '+product,Author:'낙찰사주'}});
  const pieces:Uint8Array[]=[];
  const done=new Promise<Uint8Array>((resolve,reject)=>{
    doc.on('data',(b:Uint8Array)=>pieces.push(b));
    doc.on('end',()=>{
      const out=new Uint8Array(pieces.reduce((n,p)=>n+p.length,0));
      let at=0;for(const p of pieces){out.set(p,at);at+=p.length;}
      resolve(out);
    });
    doc.on('error',reject);
  });
  const left=48, width=499, bottom=773, date=kstYmd();
  let y=0,num=0;
  function label(t:string,x:number,top:number,size:number,color:string){
    doc.fontSize(size).fillColor(color).text(t,x,top,{lineBreak:false});
  }
  function page(){
    doc.addPage();num++;
    doc.image(tiger,left,23,{width:26,height:26});
    label('낙찰사주    /    '+product,left+33,28,11,blue);
    label(date,483,28,10,muted);
    doc.rect(left,59,width,1).fill('#C8D6E4');
    doc.rect(left,790,width,1).fill('#D2DAE4');
    label('전통 명리 참고용  ·  중요한 결정은 실제 거래 조건을 먼저 확인하세요.',left,800,9,muted);
    label(String(num),526,798,11,ink);
    y=79;
  }
  function ensure(h:number){if(!num || y+h>bottom)page();}
  function print(text:string,size=12,color=ink,gap=10,reserve=0) {
    let clean=text.replace(/⚠️?/g,'주의 ').replace(/[\u0000-\u001F\uFE0F]/g,' ').trim();
    if(!clean)return;
    const opts={width,lineGap:3,paragraphGap:0};
    doc.fontSize(size);
    if(size>=16 && doc.widthOfString(clean)>width) {
      const words=clean.split(' ');
      const mid=clean.length/2;
      const splits=words.slice(1).map((_,i)=>words.slice(0,i+1).join(' ').length);
      const br=splits.sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid))[0];
      if(br && doc.widthOfString(clean.slice(0,br))<width && doc.widthOfString(clean.slice(br+1))<width)
        clean=clean.slice(0,br)+'\n'+clean.slice(br+1);
    }
    const h=doc.heightOfString(clean,opts);
    ensure(Math.min(690,h+reserve));
    if(h>690){
      const mid=Math.floor(clean.length/2);
      const split=clean.lastIndexOf(' ',mid);
      const at=split>mid/2?split:mid;
      print(clean.slice(0,at),size,color,0);
      print(clean.slice(at),size,color,gap,reserve);
      return;
    }
    doc.fontSize(size).fillColor(color).text(clean,left,y,opts);
    y+=h+gap;
  }
  function heading(text:string){ensure(87);y+=8;print(text,16,blue,11,46);}
  function chapter(t:string,tag?:string){
    ensure(134);
    if(y>79)y+=14;
    if(tag)print(tag,11,red,4,96);
    print(t,19,ink,14,55);
  }
  page();
  print(data.title,12,red,10,88);
  print(book?.title || product,23,ink,18,76);
  if(book){
    if(book.question)heading(book.question);
    print(book.answer,14,blue,16);
    if(book.advice){
      heading(book.advice.preview.question);
      print(book.advice.preview.first,12,ink,10,44);
      book.advice.steps.forEach(step=>print(step));
    }
    book.chapters.forEach((c,i)=>{
      chapter(c.title,'0'+(i+1)+'    '+c.label);
      c.paragraphs.forEach(p=>print(p,12,p.startsWith('“')?blue:ink));
      c.years?.forEach(y=>{heading(y.title);y.body.forEach(p=>print(p));});
    });
  }else if(data.cat!=='ijeon'){
    print(paragraphs(hero.headline).map(x=>x.text).join(' '),16,blue);
    if(data.cat!=='calendar')print(hero.label+'  ·  '+(hero.big ?? hero.score)+(hero.unit ?? '점'));
    print(hero.sub);
  }
  function include(list:typeof chapters){
    for(const s of list) {
      chapter(s.t);
      paragraphs(s.html).forEach(p=>p.heading ? heading(p.text) : print(p.text));
    }
  }
  include(chapters);
  if(book){heading('대표님 사주에 오래 남는 힘');print(book.closing);}
  if(wonguk.length){
    chapter('내 사주 원국','사주 구성');
    print(wonguk.map((p,i)=>['년주','월주','일주','시주'][i]+' '+(GAN_KO[p.gan]??'')+(ZHI_KO[p.zhi]??'')+' '+p.sip).join('    /    '));
  }
  if(rhythm){
    if(rhythm.cycle){
      heading('대운의 흐름');
      print(rhythm.timeNote,11,muted);
      for(const b of rhythm.cycle.blocks)print(b.from.y+'년 '+b.from.m+'월경  ·  '+b.ganjiKo+' 대운  ·  '+b.star+'  /  '+b.title,11);
    }
    heading('해마다 달라지는 사업운');
    for(const a of rhythm.years)print(a.year+'년 '+a.name+'  ·  '+a.star+'  /  '+a.tip);
  }
  if(months?.length){
    page();
    chapter('12개월 사업 수첩','사업운  ·  금전운  ·  계약운  ·  동업운');
    months.forEach(m=>{
      ensure(267);
      heading(m.from+' ~ '+m.to+'   '+m.term+'  ·  '+m.title);
      print(m.name+'월  /  '+m.star+'  ·  '+m.meaning+'  /  확인할 점은 '+m.check+'입니다.',11,muted);
      for(const [key,name] of [['business','사업운'],['money','금전운'],['contract','계약운'],['partner','동업운']] as const)
        print(name+'    '+m.actions[key],11,ink,7);
    });
  }
  if(more.length){
    page();
    print('추가 사례와 명리 해설 전문',22,blue,12);
    include(more);
  }
  doc.end();
  return done;
}
