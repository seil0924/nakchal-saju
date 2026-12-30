// npx vite-node --config vitest.config.ts scripts/owner-sample.ts
// 운영 주문과 분리한 고정 가상 사례. 원문은 기존 PDF 생성기에서만 렌더링한다.
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {computeReport} from '../lib/report';
import {demoOwner} from '../lib/owner-concern';
import {bookOrder} from '../lib/book-order';
import {reportPdf} from '../lib/report-pdf';

async function buildSample() {
  const cat='daepyo';
  const report=computeReport({...demoOwner,cat,catalogVersion:2,name:'가상 사례',ownerStage:'running',focusId:'card-money',concern:'income'},2);
  const {book,consultation,months,rhythm,sections}=report;
  if(!book || !consultation?.others || !months || !rhythm?.cycle)throw new Error('대표 사주 구성 확인 필요');
  const {chapters,more}=bookOrder(sections,2,true);
  const {current,answer,others}=consultation;
  const prefix='public/owner-sample';
  const file=prefix+'.pdf';
  const pdf=await reportPdf({...report,cat,level:2});
  writeFileSync(file,pdf);
  execFileSync('pdftoppm',['-f','1','-singlefile','-scale-to','1000','-png',file,prefix]);
  const pages=Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo',[file],{encoding:'utf8'}))?.[1]);
  const years=chapters.filter(ch=>/^財[今一二三四五六七八九]$/.test(ch.mk)).map(ch=>ch.t);
  if(years.length!==10 || !pages) throw new Error('예시 연도·분량 확인 필요');
  const sample={
    date:report.asOf,pages,years,
    trait:{title:book.chapters[0].title,lines:book.chapters[0].paragraphs.slice(0,3)},
    examples:Object.fromEntries([{...current,answer},...others].map(q=>[q.id,{title:q.paidTitle,lines:q.answer!.slice(0,3)}])),
    contents:[
      ['첫 풀이',[current.question,'처음 읽은 기본 풀이']],
      ['대표 사주',book.chapters.map(ch=>ch.label)],
      ['10년 재물운',chapters.map(ch=>ch.t)],
      ['나머지 여섯 고민',others.map(q=>q.question)],
      ['내 일에 대입해 보는 사례',[book.advice.preview.question,...book.extraAnswers.map(q=>q.question),'추가 작업까지 하면 시간당 얼마가 남을까요?']],
      ['부록',['대운의 흐름','해마다 달라지는 사업운','12개월 사업 수첩',...more.map(ch=>ch.t)]],
    ],
    cycles:rhythm.cycle.blocks.slice(rhythm.cycle.index,rhythm.cycle.index+2).map(({from,ganjiKo,star,title})=>({from,ganjiKo,star,title})),
    months:months.slice(0,2).map(({term,from,to,star,meaning,actions,check})=>({term,from,to,star,meaning,actions,check})),
  };
  writeFileSync('lib/data/owner-sample.json',JSON.stringify(sample,null,2)+'\n');
}
void buildSample();
