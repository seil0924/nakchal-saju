import {describe,expect,it} from 'vitest';
import {chartFromBirth} from '../engine';
import {nextQuestion} from '../next-question';
import {nextChoices,nextTurningPoint,type NextProduct} from '../next-reading';
import {ownerCycle} from '../owner-cycle';
import {HIDDEN_STEMS} from '../saju-interpretation';
import {stemStar} from '../ilgan';
import {computeReport} from '../report';

const birth='1974-05-16';
const chart=chartFromBirth(birth,'14:32');
const targets:NextProduct[]=['decade','duo','annual','calendar','newyear','daepyo'];

describe('다음 한 질문을 실제 읽은 명식에 맞춘다',()=>{
  it('월지와 일지의 본기를 구분하고 십성마다 다음 여섯 주제, 계약, 수금에 다른 질문을 쓴다',()=>{
    const questions=new Set<string>();
    for(let dGan=0;dGan<10;dGan++){
      const c={...chart,dGan};
      for(const t of targets){
        const part=nextQuestion(c,'calendar_year',t)!;
        const branch=t==='duo'?chart.dZhi:chart.mZhi;
        expect(part.lead).toContain(t==='duo'?'일지':'월지');
        expect(part.lead).toContain(stemStar(dGan,HIDDEN_STEMS[branch].at(-1)!));
        expect(part.question).toMatch(/\?$/);
        expect(part.question).not.toMatch(/결제|반드시|무조건|놓치면|undefined/);
        questions.add(part.question);
      }
      for(const concern of ['contracts','income'] as const){
        const from=nextQuestion(c,'daepyo','calendar',undefined,concern)!;
        questions.add(from.question);
        expect(from.question).toEqual(nextQuestion(c,'daepyo','calendar',concern==='contracts'?'card-contract':'card-money')!.question);
      }
    }
    expect(questions.size).toBe(80);
    expect(nextQuestion(chart,'daepyo','calendar',undefined,'relief')).toBeUndefined();
  });
  it('시각이나 성별이 없을 때 대운이 바뀌는 달을 특정하지 않는다',()=>{
    const cycle=(time:string|null,gender?:'M'|'F')=>ownerCycle({birth,time,gender},chartFromBirth(birth,time),'2026-12-21');
    expect(nextTurningPoint(cycle(null))).toBeUndefined();
    const approximate=nextTurningPoint(cycle(null,'F'))!;
    expect(approximate).toContain('년 전후');
    expect(approximate).not.toMatch(/\d+월/);
    const known=cycle('14:32','F');
    const turning=nextTurningPoint(known)!;
    const {index,blocks}=known.cycle!;
    const now=blocks[index],next=blocks[index+1];
    expect(turning).toContain(next.from.y+'년 '+next.from.m+'월 무렵');
    expect(turning).toContain(now.ganjiKo+' 대운에서 '+next.ganjiKo+' 대운');
    expect(turning).toContain(next.title);
    known.cycle!.index=blocks.length-1;
    expect(nextTurningPoint(known)).toBeUndefined();
    known.cycle!.index=-1;
    expect(nextTurningPoint(known)).toBeUndefined();
  });
  it('대표 원문에서 대운으로 이어지고 선택한 고민과 이전 구매가 있으면 그 범위에 맞춘다',()=>{
    expect(nextChoices('daepyo',undefined,[])[0]).toBe('decade');
    expect(nextChoices('daepyo','card-money',[],'income')[0]).toBe('calendar');
    expect(nextChoices('daepyo',undefined,[],undefined,{continuedFrom:'decade'})[0]).toBe('calendar');
    expect(nextChoices('strategy',undefined,[])).not.toContain('annual');
    const r=computeReport({birth,cat:'daepyo',time:'14:32',gender:'F'},2);
    expect(r.nextTip?.decade?.question).toEqual(nextQuestion(chart,'daepyo','decade')!.question);
    expect(r.nextTip?.decade?.lead).toEqual(nextQuestion(chart,'daepyo','decade')!.lead);
  });
});
