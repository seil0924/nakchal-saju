import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';
import { Parser } from 'htmlparser2';
import { readingPassages } from './report-pdf-flow';
import { bookOrder } from './book-order';
import { CAT_INFO, catUI, isCatKey } from './report-categories';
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
  const product=data.productLabel??(isCatKey(data.cat)?CAT_INFO[data.cat].name:'사주 리포트');
  const {book,wonguk,hero,level,consultation}=data;
  const {chapters,more}=bookOrder(data.sections,level,!!book);
  const font=join(process.cwd(),'public/fonts/report-kr.ttf');
  const tiger=readFileSync(join(process.cwd(),'public/brand/pwa-192.png'));
  // 신년 단독판의 한 쪽짜리 목차에는 열두 절기월과 사례까지 담을 수 없다.
  const annual=data.cat==='newyear' && level>=2 && !book && wonguk.length>=3 && !chapters.some(s=>s.mk==='年序');
  // 발주처 패스는 단건 결제 레벨이 없어도 서버에서 상세 원문이 열려 있다.
  const pass=data.cat==='balju' && chapters.some(c=>c.mk==='處' && c.passLock===false);
  const indexed=level>0 || pass || !!book || data.cat==='decade' || data.cat==='newyear';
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
  function label(t:string,x:number,top:number,size:number,color:string){
    doc.fontSize(size).fillColor(color).text(t,x,top,{lineBreak:false});
  }
  function page(continuation=''){
    doc.addPage();num++;
    if(!indexed||num!==1){
      doc.image(tiger,left,23,{width:26,height:26});
      const part=continuation.length>25?continuation.slice(0,24)+'…':continuation;
      const running='낙찰사주    /    '+(part?part+'   ·   계속':product);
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
  function drawBanner(subtitle:string){
    doc.rect(0,0,596,165).fill(navy);
    doc.rect(0,165,596,3).fill(gold);
    doc.save().circle(65,43,17).clip().image(tiger,48,26,{width:34,height:34}).restore();
    label('낙찰사주',92,33,14,gold);
    label('목차로',418,32,12,gold);
    doc.goTo(408,22,54,35,'contents');
    label(date,481,34,11,'#F2F5FA');
    const titleSize=Math.min(31,31*332/doc.fontSize(31).widthOfString(product));
    label(product,left,67,titleSize,'#FFFFFF');
    const subSize=Math.min(15,15*337/doc.fontSize(15).widthOfString(subtitle));
    label(subtitle,left,120,subSize,gold);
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
  }
  function drawChart(){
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
  }
  // 유료 신년운세는 원국과 해의 관계를 표지에서 먼저 읽고 월별로 다시 찾는다.
  // 이 판의 기준 연도는 조회일의 세운(data.selYear)이 아닌 2027년이다.
  function drawAnnual(){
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
    drawBanner(hero.label);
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
    drawChart();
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
  const parts=chapters.map(s=>({mk:s.mk,title:s.t,rows:paragraphs(s.html)}));
  const appendix=book?appendixForPrint(book,more):[];
  const question=consultation?.current.question || book?.question || paragraphs(hero.headline).map(x=>x.text).join(' ');
  const main=consultation?.current.opening || book?.answer || hero.sub;
  const clean=(s:string)=>s.replace(/⚠️?/g,'주의 ').replace(/[\u0000-\u001F\uFE0F]/g,' ').trim();
  const passages=readingPassages(data,parts,appendix);
  const subtitle=book?.title || (data.cat==='calendar'?hero.label:hero.label+'   ·   '+(hero.big ?? hero.score)+(hero.unit ?? '점'));
  const rows:(AnnualRow & {lines:string[];size:number;lead:number;color:string;label?:string;
    index?:string;title?:string;aside?:boolean})[]=[];
  // 일주와 첫 질문은 목차를 열기 전에도 바로 보이도록 앞장에 둔다.
  page();
  doc.outline.addItem(product);
  if(indexed){
    y=0;
    entry('첫 풀이',product);
    drawBanner(subtitle);
    y=193;
  }else{
    label(product+'   /   기본 풀이',left,y,19,ink);
    y+=40;
  }
  const year=catUI(data.cat??'').yearBar?'   /   '+data.selYear+'년 기준':'';
  let size=21;
  const front=()=>[
    {text:data.title+year,size:14,lead:22,color:red},
    {text:question,size,lead:size*1.45,color:ink},
    {text:main,size:size*.69,lead:size*1.12,color:ink},
  ].filter(row=>row.text).map(row=>({...row,lines:wrap(clean(row.text),row.size,width)}));
  let intro=front();
  const height=()=>intro.reduce((h,p)=>h+p.lines.length*p.lead+10,0);
  while(size>17 && height()>265){size--;intro=front();}
  for(const p of intro){
    if(y+p.lines.length*p.lead>bottom)page();
    linesAt(p.lines,left,y,p.size,p.lead,p.color);
    y+=p.lines.length*p.lead+10;
  }
  if(wonguk.length>=3){
    if(y+289>bottom)page();
    else if(indexed)y=Math.max(415,y+10);
    drawChart();
    const day=wonguk[2].gan;
    const firstStar=stemStar(day,wonguk[1].gan);
    const monthRoot=HIDDEN_STEMS[wonguk[1].zhi].at(-1)!;
    const dayRoot=HIDDEN_STEMS[wonguk[2].zhi].at(-1)!;
    label('내 명식에서 다시 찾는 글자',left,y,16,ink);
    const keys=[
      ['일간',GAN_KO[day]+'('+GAN[day]+')  ·  나'],
      ['월간',GAN_KO[wonguk[1].gan]+'('+GAN[wonguk[1].gan]+')  ·  '+firstStar],
      ['월지 본기',GAN_KO[monthRoot]+'('+GAN[monthRoot]+')  ·  '+stemStar(day,monthRoot)],
      ['일지 본기',GAN_KO[dayRoot]+'('+GAN[dayRoot]+')  ·  '+stemStar(day,dayRoot)],
    ];
    keys.forEach(([k,v],i)=>{
      const x=left+125*i;
      doc.rect(x,y+37,119,70).fill(i===0?navy:'#EFF4F8');
      label(k,x+10,y+46,11,i===0?gold:muted);
      label(v,x+10,y+69,13,i===0?'#FFFFFF':ink);
    });
    label('본기는 지지 속 중심 기운입니다. 십성은 일간과 각 글자의 관계를 나타냅니다.',left,y+119,12,muted);
    y+=148;
  }
  // 각 문단은 PDFKit에 넘기기 전 한 번만 분할한다. 본문과 색이 다른 인용문,
  // 날짜 행도 같은 기준으로 재서 중간에 잘리거나 제목만 남는 쪽을 피한다.
  for(const p of passages){
    const big=p.kind==='chapter',sub=p.kind==='heading',aside=p.kind==='quote',line=p.kind==='line';
    const text=clean(p.text);
    if(!text)continue;
    const [size,lead,gap]=big?[19,29,24]:sub?[15,24,18]:line?[12.4,20,6]:[13,21,9];
    const lines=wrap(text,size,width-(aside?16:0));
    const batch=Math.ceil(lines.length/Math.ceil(lines.length/15));
    for(let i=0;i<lines.length;i+=batch){
      const chunk=lines.slice(i,i+batch);
      const label=i?undefined:p.label;
      rows.push({kind:i?'text':big?'chapter':sub?'heading':'text',lines:chunk,
        size,lead,gap:i?0:gap,monthly:p.monthly,aside,label,
        index:i?undefined:p.index,title:!i&&(big||sub)?text:undefined,
        height:chunk.length*lead+(label?23:0)+(big?10:0),
        color:big?ink:sub||aside?blue:ink});
    }
  }
  // 목차 수는 실제 생성한 대목 수로 정한다. 종합판은 두 단으로 나누고
  // 다음 목차로 가는 버튼을 둔다. 이어진 쪽의 머릿글에서는 첫 목차로 돌아간다.
  const links=entries.length+rows.filter(r=>r.index).length;
  const columns=links>17?2:1;
  const perPage=columns===1?17:32;
  const contentsPages=Math.ceil(links/perPage);
  if(indexed){
    contents=num+1;
    for(let i=0;i<contentsPages;i++){
      page();
      doc.outline.addItem(i?'목차 '+(i+1):'목차');
      doc.addNamedDestination(i?'contents-'+i:'contents','XYZ',0,0,null);
    }
  }
  const firstY=79;
  const starts=annualPageStarts(rows,bottom-firstY);
  let lastTitle='';
  starts.forEach((start,k)=>{
    page(rows[start].kind==='text'?lastTitle:'');
    const end=starts[k+1]??rows.length;
    for(let i=start;i<end;i++){
      const row=rows[i];
      if(i!==start)y+=row.gap;
      if(row.index)entry(row.label??'소제목',clean(row.index));
      if(row.title){
        lastTitle=row.title;
        doc.outline.addItem(row.title);
      }
      if(row.label){
        label(row.label,left,y,11.5,red);
        y+=23;
      }
      if(row.aside)doc.rect(left,y+2,2,row.height-4).fill('#C69248');
      linesAt(row.lines,left+(row.aside?14:0),y,row.size,row.lead,row.color);
      y+=row.height-(row.label?23:0);
      if(row.kind==='chapter')doc.rect(left,y-5,width,.8).fill(pale);
    }
  });
  if(indexed)for(let i=0;i<contentsPages;i++){
    doc.switchToPage(contents-1+i);
    label('목차',left,77,22,ink);
    label('제목을 누르면 해당 쪽으로 이동합니다.',left,114,12,muted);
    if(contentsPages>1){
      label((i+1)+' / '+contentsPages,left+79,86,14,muted);
      if(i+1<contentsPages){
        label('다음 목차로   →',left+width-101,85,13,blue);
        doc.goTo(left+width-117,75,117,40,'contents-'+(i+1));
      }
    }
    const count=Math.ceil(links/contentsPages);
    const items=entries.slice(i*count,(i+1)*count);
    const colWidth=columns===1?width:(width-23)/2;
    const perCol=Math.ceil(items.length/columns);
    const step=Math.min(52,Math.floor((bottom-148)/perCol));
    if(columns===2)doc.rect(left+width/2,148,.6,step*perCol).fill(pale);
    items.forEach(({title,dest,page:target,group},n)=>{
      const x=left+Math.floor(n/perCol)*(colWidth+23),top=149+(n%perCol)*step;
      const child=group==='소제목',limit=colWidth-41-(child?9:0);
      let size=columns===1?14:12.5;
      let lines=wrap(title,size,limit);
      while(size>10 && lines.length>(columns===1?1:2)){size-=.5;lines=wrap(title,size,limit);}
      if(lines.length>2)lines=[lines[0],lines[1].slice(0,-2)+'…'];
      const lead=size*1.5;
      const mid=top+(step-lead*lines.length)/2;
      if(child)doc.rect(x,mid+8,3,3).fill('#AA7129');
      linesAt(lines,x+(child?9:0),mid,size,lead,child?muted:blue);
      label(target+'쪽',x+colWidth-32,top+(step-17)/2,11.5,muted);
      doc.rect(x,top+step-1,colWidth,.6).fill(pale);
      doc.goTo(x,top,colWidth,step,dest);
    });
  }
  doc.end();
  return done;
}
