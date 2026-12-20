import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';
import { Parser } from 'htmlparser2';
import { consultChapters } from './consult-chapters';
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

// 기본 기질과 사업가 비교는 1장·7장에서 이미 읽었다. 부록에서는 명리 근거와 새 사례를 고른다.
// 제목과 본문을 함께 처리해 중복 문단을 뺀 뒤 제목만 덩그러니 남지 않게 한다.
export function appendixForPrint(book:NonNullable<ReportResult['book']>,more:ReportResult['sections']) {
  const seen=new Set<string>();
  const key=(text:string)=>text.replace(/\s+/g,'');
  const mark=(text:string)=>seen.add(key(text));
  mark(book.answer);mark(book.closing);
  book.advice.steps.forEach(mark);
  for(const c of book.chapters){
    c.paragraphs.forEach(mark);
    c.years?.forEach(y=>y.body.forEach(mark));
  }
  for(const q of book.extraAnswers){mark(q.answer);q.steps.forEach(mark);}
  const order=['五','軸','符','核','診','方','財','決','人','士'];
  return order.flatMap(mk=>{
    const source=more.find(x=>x.mk===mk);
    if (!source) return [];
    const rows:Paragraph[]=[];
    let pending:Paragraph|undefined;
    for (const row of paragraphs(source.html)){
      if (row.heading){pending=row;continue;}
      if (seen.has(key(row.text))){pending=undefined;continue;}
      mark(row.text);
      if(pending)rows.push(pending);
      pending=undefined;
      rows.push(row);
    }
    return rows.length?[{mk,title:source.t,rows}]:[];
  });
}

const ink='#18283E',red='#AE3D20',muted='#496077',blue='#174977';
export async function reportPdf(data:Source) {
  const product=isCatKey(data.cat)?CAT_INFO[data.cat].name:'사주 리포트';
  const {book,rhythm,months,wonguk,hero,level,consultation}=data;
  const {chapters,more}=bookOrder(data.sections,level,!!book);
  const font=join(process.cwd(),'public/fonts/report-kr.ttf');
  const tiger=readFileSync(join(process.cwd(),'public/brand/pwa-192.png'));
  const indexed=!!book || data.cat==='decade' || data.cat==='newyear';
  const doc=new PDFDocument({font,bufferPages:indexed,size:'A4',margin:0,autoFirstPage:false,info:{Title:'낙찰사주 · '+product,Author:'낙찰사주'}});
  const pieces:Buffer[]=[];
  const done=new Promise<Buffer>((resolve,reject)=>{
    doc.on('data',(b:Buffer)=>pieces.push(b));
    doc.on('end',()=>resolve(Buffer.concat(pieces)));
    doc.on('error',reject);
  });
  const left=48, width=499, bottom=773, date=data.asOf || kstYmd();
  let y=0,num=0,contents=0;
  const entries:{group:string;title:string;dest:string;page:number}[]=[];
  function entry(group:string,title:string){
    if(!indexed)return;
    const dest='part-'+String(entries.length+1).padStart(2,'0');
    doc.addNamedDestination(dest,'XYZ',0,Math.max(0,y-24),null);
    entries.push({group,title,dest,page:num});
  }
  // 첫 답이 먼저 나오게 한다. 본문을 다 그려 실제 쪽수가 정해진 다음 목차 한 장을 채운다.
  function reserveContents(){
    if(!indexed)return;
    contents=num+1;
    page();
    doc.outline.addItem('목차');
    doc.addNamedDestination('contents','XYZ',0,0,null);
    page();
  }
  function fillContents(){
    if(!contents)return;
    doc.switchToPage(contents-1);
    label('목차',left,78,22,ink);
    label('제목을 누르면 해당 쪽으로 이동합니다.',left,116,11,muted);
    label('쪽',left+width-18,116,11,muted);
    // 한 페이지 안에 본문 여덟 장, 일곱 고민과 수첩까지 들어간다.
    const groups=new Set(entries.map(e=>e.group)).size;
    const step=Math.min(38,Math.floor((bottom-147-groups*27)/entries.length));
    let top=143,previous='';
    for(const {group,title,dest,page:target} of entries){
      if(group!==previous){
        previous=group;
        label(group,left,top,11,red);
        top+=27;
      }
      let size=13;
      while(size>9 && doc.fontSize(size).widthOfString(title)>width-55)size--;
      label(title,left,top,size,blue);
      label(String(target),left+width-19,top,12,blue);
      doc.rect(left,top+step-3,width,.5).fill('#DAE3EB');
      doc.goTo(left,top-3,width,step,dest);
      top+=step;
    }
  }
  function label(t:string,x:number,top:number,size:number,color:string){
    doc.fontSize(size).fillColor(color).text(t,x,top,{lineBreak:false});
  }
  function page(){
    doc.addPage();num++;
    doc.image(tiger,left,23,{width:26,height:26});
    label('낙찰사주    /    '+product,left+33,28,11,blue);
    label(date,483,28,10,muted);
    if(indexed && num!==contents){
      label('목차로',418,27,11,blue);
      doc.goTo(408,19,54,33,'contents');
    }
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
  function chapter(t:string,tag?:string,group?:string,indexTitle=t){
    ensure(134);
    if(group)entry(group,indexTitle);
    doc.outline.addItem((tag?tag+'   ':'')+t);
    if(y>79)y+=14;
    if(tag)print(tag,11,red,4,96);
    print(t,19,ink,14,55);
  }
  function printAnswer(id:NonNullable<ReportResult['consultation']>['current']['id'],lines:string[]) {
    for(const part of consultChapters(id,lines)){
      if(part.title)heading(part.title);
      part.paragraphs.forEach(p=>print(p));
    }
  }
  page();
  doc.outline.addItem(product);
  entry('첫 풀이',consultation?.current.question || book?.title || product);
  print(data.title,12,red,10,88);
  print(consultation?.current.question || book?.title || product,23,ink,18,76);
  if(book){
    if(consultation?.answer){
      heading(consultation.current.paidTitle);
      printAnswer(consultation.current.id,consultation.answer);
      ensure(100);
      entry('첫 풀이','처음 읽은 기본 풀이');
      heading('처음 읽은 기본 풀이');
      const {opening,basis,past,now,clue}=consultation.current;
      [opening,basis,past,now,clue].forEach(p=>print(p));
    }else{
      if(book.question)heading(book.question);
      print(book.answer,14,blue,16);
      if(book.advice){
        heading(book.advice.preview.question);
        book.advice.steps.forEach(step=>print(step));
      }
    }
    reserveContents();
    book.chapters.forEach((c,i)=>{
      chapter(c.title,'0'+(i+1)+'    '+c.label,'본문',(i+1)+'장    '+c.label);
      c.paragraphs.forEach(p=>print(p,12,p.startsWith('“')?blue:ink));
      c.years?.forEach(y=>{heading(y.title);y.body.forEach(p=>print(p));});
    });
  }else if(data.cat!=='ijeon'){
    print(paragraphs(hero.headline).map(x=>x.text).join(' '),16,blue);
    if(data.cat!=='calendar')print(hero.label+'  ·  '+(hero.big ?? hero.score)+(hero.unit ?? '점'));
    print(hero.sub);
    if(consultation){
      const {opening,basis,past,now,clue}=consultation.current;
      [opening,basis,past,now,clue].forEach(p=>print(p));
    }
  }
  function include(list:typeof chapters){
    for(const [i,s] of list.entries()) {
      chapter(s.t,undefined,book ? i===0?'본문':undefined : '본문',book ? '함께 담긴 상세 풀이' : s.t);
      paragraphs(s.html).forEach(p=>p.heading ? heading(p.text) : print(p.text));
    }
  }
  function printChart(){
    if(wonguk.length){
      chapter('내 사주 원국','사주 구성',book?'부록':'첫 풀이');
      print(wonguk.map((p,i)=>['년주','월주','일주','시주'][i]+' '+(GAN_KO[p.gan]??'')+(ZHI_KO[p.zhi]??'')+' '+p.sip).join('    /    '));
    }
  }
  const chartFirst=data.cat==='newyear' || data.cat==='decade';
  if(chartFirst)printChart();
  if(!book)reserveContents();
  include(chapters);
  if(book){heading('대표님 사주에 오래 남는 힘');print(book.closing);}
  const included=consultation?.others??data.included;
  if(included?.length){
    page();
    const label=consultation?'나머지 여섯 고민':'일곱 가지 사업 고민';
    doc.outline.addItem(label);
    print(label,22,blue,12);
    included.forEach(q=>{
      chapter(q.question,undefined,label);
      [q.opening,q.basis,q.past,q.now,q.clue].forEach(line=>print(line));
      heading(q.paidTitle);
      printAnswer(q.id,q.answer);
    });
  }
  if(book?.extraAnswers?.length){
    page();
    entry('사례','내 일에 대입해 보는 사례');
    doc.outline.addItem('같은 사주로 읽는 다른 질문');
    print('같은 사주로 읽는 다른 질문',22,blue,12);
    if(consultation && book.advice){
      chapter(book.advice.preview.question);
      print(book.answer);
      book.advice.steps.forEach(line=>print(line));
    }
    book.extraAnswers.forEach(q=>{
      chapter(q.question,q.topic);
      print(q.answer);
      heading(q.caseQuestion);
      q.steps.forEach(line=>print(line));
    });
  }
  if(!chartFirst)printChart();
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
    chapter('12개월 사업 수첩','사업운  ·  금전운  ·  계약운  ·  동업운','부록');
    months.forEach(m=>{
      ensure(267);
      heading(m.from+' ~ '+m.to+'   '+m.term+'  ·  '+m.title);
      print(m.name+'월  /  '+m.star+'  ·  '+m.meaning+'  /  확인할 점은 '+m.check+'입니다.',11,muted);
      for(const [key,name] of [['business','사업운'],['money','금전운'],['contract','계약운'],['partner','동업운']] as const)
        print(name+'    '+m.actions[key],11,ink,7);
    });
  }
  const appendix=book ? appendixForPrint(book,more) : [];
  if(appendix.length){
    page();
    entry('부록','명리 근거와 추가 사례');
    doc.outline.addItem('명리 근거와 추가 사례');
    print('명리 근거와 추가 사례',22,blue,12);
    for(const a of appendix){
      chapter(a.title);
      a.rows.forEach(p=>p.heading ? heading(p.text) : print(p.text));
    }
  }
  fillContents();
  doc.end();
  return done;
}
