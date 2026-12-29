import 'server-only';
import {consultChapters} from './consult-chapters';
import {money,quoteInput,quotePractice,quoteFields} from './quote-practice';
import type {ReportResult} from './report';

// 웹의 확인된 값과 원문으로만 목차와 인쇄 순서를 정한다.
// 실습 중 임의로 입력한 값, 다음 상품의 발췌, 주문 내역은 문서에 넣지 않는다.
export type PrintParagraph={text:string;heading:boolean};
export type PrintSection={mk:string; title:string; rows:PrintParagraph[]};
export type Passage={
  text:string; kind:'chapter'|'heading'|'text'|'quote'|'line';
  label?:string; index?:string; monthly?:boolean;
};

const monthTitle=/^\d{4}년 \d{1,2}월/;
const periods=/^\d{4}년 \d{1,2}월 \d{1,2}일 ~ .*? · /;
const periodName=(text:string)=>text.replace(periods,m=>m.slice(0,m.indexOf(' ~ '))+'   ');
const details=/^(?:오늘의 실행 지침|시진별 흐름|오늘부터 30일 명리 흐름 달력|이번 주 7일 흐름|길일마다 유리한 시진|업무 분담 제안|회사의 대운 여덟 구간|깨지지 않게 나누는 3계|◆ |⚠ |[1-3]순위 )/;
const table=/^(?:[0-9]{1,2}월 [0-9]{1,2}일|\d{4}년 \d+월 \d+일|\d{4}~\d{4}년|\d{4} (?:올해|\+\d)|(?:\d+\/)?\d+일? \([월화수목금토일]\) )/;

// 화면의 격자는 하루마다 줄바꿈하면 앞뒤 맥락을 잃는다. 날짜와 뜻, 간지와
// 구간을 같은 문단에 배치한다. 긴 설명이 붙은 줄은 일반 문단대로 유지한다.
export function compactRows(rows:PrintParagraph[]){
  const out:PrintParagraph[]=[];
  for(let i=0;i<rows.length;i++){
    const row=rows[i];
    if(row.heading){out.push(row);continue;}
    const text=row.text;
    const at=(n:number)=>rows[i+n]?.heading?'':rows[i+n]?.text || '';
    if(/^◆ /.test(text) && text.slice(2)===at(1))i++;
    const pair=at(1);
    const hour=/^[子丑寅卯辰巳午未申酉戌亥] \d\d~\d\d$/;
    const date=/^(?:\d{1,2}\/)?\d{1,2} [▲△·▼]$/;
    const week=/^\d{1,2}\/\d{1,2} [월화수목금토일] /;
    const multi=hour.test(text)?[hour,4] as const:date.test(text)?[date,5] as const:
      week.test(text)?[week,3] as const:null;
    if(multi){
      const [pat,max]=multi;
      const group=[text];
      while(group.length<max && pat.test(at(1)))group.push(rows[++i].text);
      out.push({text:group.join('     /     '),heading:false});
    }else if(text==='일' && rows.slice(i,i+7).map(r=>r.text).join('')==='일월화수목금토'){
      // 택일 격자의 열 이름은 날짜별 목록에 남기지 않는다.
      i+=6;
    }else if(at(1)==='×' && at(2)){
      out.push({text:text+'   ×   '+at(2),heading:false});i+=2;
    }else if((/^\d+ : \d+$/.test(pair) || /^\d+~\d+년차$/.test(pair)
      || (/^(초입|한가운데|끝자락|[1-9])$/.test(text) && pair)
      || (/^\d{1,2}월 \d{1,2}일 \(.\) · [^ ]{2} · .\(.\)$/.test(text) && pair))){
      out.push({text:text+'     '+pair,heading:false});i++;
    }else out.push({text,heading:details.test(text)});
  }
  return out;
}

export function readingPassages(data:ReportResult,chapters:PrintSection[],appendix:PrintSection[]){
  const {book,rhythm,months,consultation,quote}=data;
  const out:Passage[]=[];
  const part=(label:string,text:string,index=text)=>out.push({text,label,index,kind:'chapter'});
  const head=(text:string,index?:string)=>out.push({text,kind:'heading',index});
  const write=(text:string)=>out.push({text,kind:/^[“「].*[”」]$/.test(text)?'quote':'text'});
  const answer=(id:NonNullable<typeof consultation>['current']['id'],lines:string[])=>{
    for(const c of consultChapters(id,lines)){
      if(c.title)head(c.title);
      c.paragraphs.forEach(write);
    }
  };
  const followUp=(reading:NonNullable<typeof consultation>['current'],reply?:string[])=>{
    if(!reading.bridge || !reply?.length)return;
    head(reading.bridge.issue);
    write(reading.bridge.hint);
    reply.forEach(write);
  };
  const recall=consultation?.current.bridge;
  if(!book && consultation){
    if(recall){
      write(recall.when+' · '+recall.ask+' '+recall.echo);
      head(recall.issue);
      write(recall.hint);
    }
    const {basis,past,now,clue}=consultation.current;
    [consultation.current.lead,basis,past,now,clue].filter(Boolean).forEach(write);
  }
  if(book){
    if(consultation?.answer){
      part('첫 풀이',consultation.current.bridge?consultation.current.question:consultation.current.paidTitle);
      followUp(consultation.current,consultation.reply);
      if(consultation.current.bridge)head(consultation.current.paidTitle);
      answer(consultation.current.id,consultation.answer);
      if(consultation.depth){
        head('내 사주에서 올해가 다르게 느껴지는 이유');
        consultation.depth.forEach(write);
      }
      part('기본 풀이','처음 읽은 기본 풀이');
      if(recall)write(recall.when+' · '+recall.ask+' '+recall.echo);
      const {basis,past,now,clue}=consultation.current;
      [consultation.current.lead,basis,past,now,clue].filter(Boolean).forEach(write);
    }else{
      part('첫 풀이',book.advice.preview.question);
      book.advice.steps.forEach(write);
    }
    book.chapters.forEach((c,i)=>{
      part('대표 사주   /   '+(i+1)+'장    '+c.label,c.title,(i+1)+'장    '+c.label);
      c.paragraphs.forEach(write);
      c.years?.forEach(y=>{head(y.title);y.body.forEach(write);});
    });
  }
  for(const s of chapters){
    const group=s.mk.startsWith('伴')?'동업자 궁합':s.mk.startsWith('年')?'열두 절기월의 사업 계획':
      s.mk.startsWith('丁')?'2027년 신년 풀이':s.mk.startsWith('財')?'10년 재물운':
      s.mk==='策'?data.productLabel??'종합 사업가 사주':'본문';
    part(group,s.title);
    let monthly=false;
    const rows=compactRows(s.rows);
    // 관계 도표의 이름과 일주를 따로 떼지 않는다.
    if((s.mk==='同點'||s.mk==='協點') && rows.length>5 && rows.slice(0,5).every(r=>!r.heading&&r.text.length<=30)){
      rows.splice(0,5,{text:rows.slice(0,5).map(r=>r.text).join('     '),heading:false});
    }
    for(const p of rows){
      const text=p.text;
      if(s.mk==='宅' && /^사무실에 두면 좋은 것/.test(text))head('사무실에 둘 물건과 방향','사무실에 둘 물건과 방향');
      if(!p.heading && s.mk==='宅' && /^앞으로 석 달/.test(text))head('이전 날짜와 시간','이전 날짜와 시간');
      if(p.heading){
        monthly=monthTitle.test(text);
        const linked=book?monthly||s.mk==='策':true;
        const prefix=s.mk==='同'?'동업 · ':s.mk==='協'?'협정 · ':
          /^이 석 달/.test(text)?s.title.split(' · ')[0]+' · ':'';
        head(text,linked?prefix+periodName(text):undefined);
      }else if((text.length<85 && table.test(text)) || / {4,}/.test(text)){
        out.push({text,kind:'line',monthly});
      }else{
        write(text);
        out[out.length-1].monthly=monthly;
      }
    }
  }
  if(book){head('대표님 사주에 오래 남는 힘');write(book.closing);}
  const included=consultation?.others??data.included;
  for(const row of included||[]){
    part(consultation?'나머지 여섯 고민':'일곱 가지 사업 고민',row.question);
    [row.opening,row.basis,row.past,row.now,row.clue].forEach(write);
    followUp(row,row.reply);
    head(row.paidTitle);
    answer(row.id,row.answer);
  }
  if(book?.extraAnswers?.length){
    const label='내 일에 대입해 보는 사례';
    if(consultation){
      part(label,book.advice.preview.question);
      write(book.answer);book.advice.steps.forEach(write);
    }
    for(const q of book.extraAnswers){
      part(label+'   /   '+q.topic,q.question);
      write(q.answer);head(q.caseQuestion);q.steps.forEach(write);
    }
  }
  if(quote){
    const r=quotePractice(quoteInput(quote,null),quote.scope);
    if(r){
      part('견적 계산   /   '+quote.group,'추가 작업까지 하면 시간당 얼마가 남을까요?');
      head('가상 거래 · '+quote.job);
      write(quote.notes);
      write(quoteFields.map(([k,title,unit])=>title+' '+(unit==='원'?money(quote[k]):quote[k]+unit)).join('  /  '));
      write('직접비를 뺀 '+money(r.remaining)+'을 작업 시간으로 나누면 처음에는 시간당 '+money(r.planned)+', 추가 작업을 마치고 나면 시간당 '+money(r.actual)+'입니다. 임대료와 세금 등은 별도로 살펴보세요.');
      write('“'+r.agreement+'”');write(quote.nextStep);
    }
  }
  if(rhythm){
    if(rhythm.cycle){
      part('부록','대운의 흐름');
      write(rhythm.timeNote);
      for(const b of rhythm.cycle.blocks)
        out.push({text:b.from.y+'년 '+b.from.m+'월경  ·  '+b.ganjiKo+' 대운  ·  '+b.star+'  /  '+b.title,kind:'line'});
    }
    part('부록','해마다 달라지는 사업운');
    for(const a of rhythm.years)write(a.year+'년 '+a.name+'  ·  '+a.star+'  /  '+a.tip);
  }
  if(months?.length){
    part('부록','12개월 사업 수첩');
    for(const m of months){
      head(m.from+' ~ '+m.to+'   '+m.term+'  ·  '+m.title);
      out.push({text:m.name+'월  /  '+m.star+'  ·  '+m.meaning+'  /  확인할 점은 '+m.check+'입니다.',kind:'line',monthly:true});
      for(const [key,name] of [['business','사업운'],['money','금전운'],['contract','계약운'],['partner','동업운']] as const)
        out.push({text:name+'    '+m.actions[key],kind:'text',monthly:true});
    }
  }
  for(const a of appendix){
    part('명리 근거와 추가 사례',a.title,a===appendix[0]?'명리 근거와 추가 사례':'');
    a.rows.forEach(p=>p.heading?head(p.text):write(p.text));
  }
  return out;
}
