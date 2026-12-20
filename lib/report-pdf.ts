import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';
import { Parser } from 'htmlparser2';
import { consultChapters } from './consult-chapters';
import { bookOrder } from './book-order';
import { CAT_INFO, isCatKey } from './report-categories';
import { GAN_KO,ZHI_KO } from './siksin';
import { GAN, ZHI, yearGanji } from './manse-core';
import { HIDDEN_STEMS } from './saju-interpretation';
import { stemStar } from './ilgan';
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

// 월별 풀이의 소제목과 근거 문장을 양쪽 문단과 묶는다. 한 쪽 안에서만
// 다음 줄을 살피면 마지막 쪽에 두 줄만 남는 일이 있어 끝 쪽부터 계획한다.
type AnnualKind='chapter'|'heading'|'text'|'note';
type AnnualRow={kind:AnnualKind; height:number; gap:number; monthly?:boolean};
export function annualPageStarts(rows:AnnualRow[],capacity:number) {
  const n=rows.length;
  const cost=Array<number>(n+1).fill(Infinity),next=Array<number>(n);
  cost[n]=0;
  for(let i=n-1;i>=0;i--){
    let used=0;
    for(let j=i;j<n;j++){
      used+=rows[j].height+(i===j?0:rows[j].gap);
      if(used>capacity) break;
      const after=rows[j+1]?.kind;
      const heading=rows[j].kind==='chapter'||rows[j].kind==='heading';
      // 제목만 남기거나 월주 설명을 다음 쪽으로 보내는 일은 최우선으로 피한다.
      // 그 다음은 가능한 한 한 달을 한 쪽에서 읽고, 남는 여백도 고르게 한다.
      let cut=0;
      if(after && (heading || after==='note'))cut=1e6;
      else if(after==='text')cut=rows[j].monthly?1.25:0.25;
      else if(after==='heading')cut=0.025;
      const score=cost[j+1]+cut+0.28+(1-used/capacity)**2;
      if(score<cost[i]){cost[i]=score;next[i]=j+1;}
    }
  }
  const starts:number[]=[];
  for(let i=0;i<n;i=next[i]){
    if(!next[i])throw new Error('한 쪽 높이를 초과한 신년운세 문단');
    starts.push(i);
  }
  return starts;
}

const ink='#18283E',red='#AE3D20',muted='#496077',blue='#174977';
export async function reportPdf(data:Source) {
  const product=isCatKey(data.cat)?CAT_INFO[data.cat].name:'사주 리포트';
  const {book,rhythm,months,wonguk,hero,level,consultation}=data;
  const {chapters,more}=bookOrder(data.sections,level,!!book);
  const font=join(process.cwd(),'public/fonts/report-kr.ttf');
  const tiger=readFileSync(join(process.cwd(),'public/brand/pwa-192.png'));
  const annual=data.cat==='newyear' && level>=2 && !book && wonguk.length>=3;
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
    return dest;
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
  function page(continuation=''){
    doc.addPage();num++;
    if(!annual||num!==1){
      doc.image(tiger,left,23,{width:26,height:26});
      const running='낙찰사주    /    '+(continuation?continuation+'   ·   계속':product);
      const size=continuation?Math.min(11,11*316/doc.fontSize(11).widthOfString(running)):11;
      label(running,left+33,28,size,blue);
      label(date,483,28,10,muted);
      if(indexed && num!==contents){
        label('목차로',418,27,11,blue);
        doc.goTo(408,19,54,33,'contents');
      }
      doc.rect(left,59,width,1).fill('#C8D6E4');
    }
    doc.rect(left,790,width,1).fill('#D2DAE4');
    label('전통 명리 참고용  ·  중요한 결정은 실제 거래 조건을 먼저 확인하세요.',left,800,9,muted);
    label(String(num),526,798,11,ink);
    y=79;
  }
  // 유료 신년운세는 원국과 해의 관계를 표지에서 먼저 읽고 월별로 다시 찾는다.
  // 이 판의 기준 연도는 조회일의 세운(data.selYear)이 아닌 2027년이다.
  function drawAnnual(){
    const navy='#11213E',gold='#FBD58F',pale='#E2E8EF';
    const center=(s:string,x:number,top:number,size:number,color:string)=>{
      label(s,x-doc.fontSize(size).widthOfString(s)/2,top,size,color);
    };
    // 문단 전체에 먼저 줄바꿈을 확정해 문장을 렌더링할 때 측정값이 달라지지 않게 한다.
    // 한국어 어절을 우선 보존하되, 공백 없는 긴 단어도 자르지 않고 다음 줄에 이어 쓴다.
    function wrap(text:string,size:number,w:number){
      doc.fontSize(size);
      const lines:string[]=[];
      let line='';
      for(const word of text.trim().split(/\s+/)){
        const together=line?line+' '+word:word;
        if(doc.widthOfString(together)<=w){line=together;continue;}
        if(line)lines.push(line);
        if(doc.widthOfString(word)<=w){line=word;continue;}
        line='';
        for(const ch of word){
          if(doc.widthOfString(line+ch)>w){lines.push(line);line='';}
          line+=ch;
        }
      }
      if(line)lines.push(line);
      // 긴 제목은 가운데쯤에서 끊고, 본문 끝의 짧은 낱말도 앞 어절과 이어 읽도록 한다.
      if(lines.length>1){
        const last=lines.pop()!,before=lines.pop()!,words=before.split(' ');
        let tail=last;
        while(words.length>1 && (size>=16 || doc.widthOfString(tail)<w*.24)){
          const joined=words.at(-1)+' '+tail;
          if(doc.widthOfString(joined)>w || doc.widthOfString(joined)>doc.widthOfString(words.join(' ')))break;
          tail=joined;
          words.pop();
        }
        lines.push(words.join(' '),tail);
      }
      return lines;
    }
    function linesAt(lines:string[],x:number,top:number,size:number,lead:number,color:string){
      lines.forEach((s,i)=>label(s,x,top+i*lead,size,color));
    }
    // 원국은 년·월·일·시 순서다. 모르는 시각은 간지를 추정하지 않는다.
    const day=wonguk[2].gan;
    const rows:(AnnualRow & {lines:string[];size:number;lead:number;title:string;month:number})[]=[];
    for(const s of chapters){
      let monthly=false;
      for(const p of [{text:s.t,heading:true,chapter:true},...paragraphs(s.html)]){
        const kind:AnnualKind='chapter' in p?'chapter':p.heading?'heading':/^..월 · 천간 /.test(p.text)?'note':'text';
        const month=kind==='heading'?Number(/^(\d{1,2})월\s*·/.exec(p.text)?.[1]||0):0;
        if(p.heading)monthly=month>0;
        const [size,lead,gap,offset]=kind==='chapter'?[20,30,22,0]:kind==='heading'?[16,25,18,0]:
          kind==='note'?[11.5,18,8,12]:[13.2,21.5,8,0];
        const lines=wrap(p.text,size,width-offset);
        // 긴 문단도 한 덩어리가 한 쪽을 넘지 않게 나누되 마지막 몇 줄만 따로 남기지 않는다.
        const batch=Math.ceil(lines.length/Math.ceil(lines.length/15));
        for(let i=0;i<lines.length;i+=batch){
          const chunk=lines.slice(i,i+batch);
          rows.push({kind,monthly,lines:chunk,size,lead,gap:i?0:gap,height:chunk.length*lead+(kind==='chapter'?11:0),
            title:i?'':p.text,month:i?0:month});
        }
      }
    }
    const first=78,starts=annualPageStarts(rows,bottom-first);
    page();
    y=0;
    doc.outline.addItem(product);
    entry('첫 풀이',product);
    doc.rect(0,0,596,165).fill(navy);
    doc.rect(0,165,596,3).fill(gold);
    doc.save().circle(65,43,17).clip().image(tiger,48,26,{width:34,height:34}).restore();
    label('낙찰사주',92,33,14,gold);
    label('목차로',418,32,12,gold);
    doc.goTo(408,22,54,35,'contents');
    label(date,481,34,11,'#F2F5FA');
    label(product,left,67,31,'#FFFFFF');
    label(hero.label,left,120,15,gold);
    const stars=[[0,32],[21,8],[53,16],[78,29],[89,59],[125,59],[132,31]];
    for(let i=0;i<stars.length;i++){
      const [x,v]=stars[i],x0=401+x,y0=75+v;
      if(i){
        const [a,b]=stars[i-1];
        doc.moveTo(401+a,75+b).lineTo(x0,y0).lineWidth(.7).stroke('#75819C');
      }
    }
    doc.moveTo(479,104).lineTo(533,106).lineWidth(.7).stroke('#75819C');
    for(const [x,v] of stars)doc.circle(401+x,75+v,2.7).fill(gold);
    const headline=paragraphs(hero.headline).map(x=>x.text).join(' ');
    let size=21;
    const opening=()=>[
      {text:data.title,size:14,lead:22,color:red},
      {text:headline,size,lead:size*1.47,color:ink},
      {text:hero.sub,size:size*.68,lead:size*1.12,color:ink},
    ].map(p=>({...p,lines:wrap(p.text,p.size,width)}));
    let intro=opening();
    while(size>16 && intro.reduce((h,p)=>h+p.lines.length*p.lead+10,0)>230){size--;intro=opening();}
    y=194;
    for(const p of intro){
      linesAt(p.lines,left,y,p.size,p.lead,p.color);y+=p.lines.length*p.lead+10;
    }
    y=Math.max(y+12,403);
    entry('첫 풀이','내 사주 원국');
    label('내 사주 원국',left,y,17,ink);
    label(wonguk.length===4?'태어난 시각까지 반영한 여덟 글자':'태어난 시각을 제외한 여섯 글자',left+278,y+4,12,muted);
    y+=36;
    doc.rect(left,y,width,1).fill(navy);
    doc.rect(left,y+113,width,1).fill(pale);
    for(let i=0;i<4;i++){
      const x=left+width*(i+.5)/4,p=wonguk[i],color=i===2?red:ink;
      if(i)doc.rect(left+width*i/4,y+12,.75,90).fill(pale);
      center(['년주','월주','일주','시주'][i],x,y+9,12,i===2?red:muted);
      if(p){
        center(GAN[p.gan]+ZHI[p.zhi],x,y+30,22,color);
        center(GAN_KO[p.gan]+ZHI_KO[p.zhi],x,y+63,15,color);
        center(p.sip,x,y+87,11.5,muted);
      }else center('시간 모름',x,y+48,13,muted);
    }
    y+=139;
    label('입춘을 지나며 달라지는 두 기운',left,y,17,ink);
    label('일간을 기준으로 해의 천간과 지지 속 중심 기운을 차례로 읽습니다.',left,y+34,13,muted);
    [2026,2027].forEach((year,i)=>{
      const {g,z}=yearGanji(year),x=left+258*i;
      const pair=stemStar(day,g)+'  ·  '+stemStar(day,HIDDEN_STEMS[z].at(-1)!);
      doc.rect(x,y+69,241,84).fill(i?navy:'#EEF3F7');
      label(year+'년 '+GAN_KO[g]+ZHI_KO[z]+'년',x+16,y+80,13,i?gold:blue);
      label(pair,x+16,y+106,19,i?'#FFFFFF':ink);
    });

    reserveContents();
    const calendar:{month:number;page:number;dest:string}[]=[];
    let subheading='';
    starts.forEach((start,pageIndex)=>{
      if(pageIndex)page(rows[start].kind==='text'?subheading:'');
      y=first;
      const end=starts[pageIndex+1]??rows.length;
      for(let j=start;j<end;j++){
        const r=rows[j];
        if(j>start)y+=r.gap;
        if(r.kind==='chapter'&&r.title){
          entry('본문',r.title);
          doc.outline.addItem(r.title);
          doc.rect(left,y+r.height-5,width,1).fill(pale);
        }
        if(r.kind==='heading'&&r.title)subheading=r.title;
        if(r.month)calendar.push({month:r.month,page:num,dest:entry('월별',r.title)!});
        const note=r.kind==='note';
        if(note)doc.rect(left,y+2,2,r.height-4).fill('#C59252');
        const color=note?muted:r.month?red:r.kind==='heading'?blue:ink;
        linesAt(r.lines,left+(note?12:0),y,r.size,r.lead,color);
        y+=r.height;
      }
    });

    doc.switchToPage(contents-1);
    label('목차',left,79,23,ink);
    label('제목이나 달을 누르면 해당 쪽으로 이동합니다.',left,124,13,muted);
    let top=167,index=0;
    for(const item of entries.filter(e=>e.group!=='월별')){
      const cover=item.group==='첫 풀이';
      const title=cover?item.title:String(++index).padStart(2,'0')+'    '+item.title;
      let size=14;
      while(size>10 && doc.fontSize(size).widthOfString(title)>width-60)size--;
      label(title,left,top,size,cover?muted:blue);
      label(item.page+'쪽',left+width-36,top,13,muted);
      doc.rect(left,top+30,width,.75).fill(pale);
      doc.goTo(left,top-8,width,40,item.dest);
      top+=40;
    }
    label('월별 풀이 바로가기',left,546,17,ink);
    for(const {month,page:target,dest} of calendar){
      const x=left+127*((month-1)%4),top=588+61*Math.floor((month-1)/4);
      doc.rect(x,top,118,52).lineWidth(.75).stroke('#C7D4DF');
      label(month+'월',x+14,top+13,15,blue);
      label(target+'쪽',x+74,top+15,12,muted);
      doc.goTo(x,top,118,52,dest);
    }
  }

  if(annual){
    drawAnnual();
    doc.end();
    return done;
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
