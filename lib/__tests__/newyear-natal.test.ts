import { describe, expect, it } from 'vitest';
import { chartFromBirth } from '../engine';
import { stemStar } from '../ilgan';
import { natalOutlook } from '../newyear-natal';
import { ownerCycle } from '../owner-cycle';
import { HIDDEN_STEMS, interpretChart } from '../saju-interpretation';

function make(birth:string, time:string|null, gender?:'M'|'F', today='2026-12-18'){
  const city='서울';
  const chart=chartFromBirth(birth,time,'solar',false,city);
  const rhythm=ownerCycle({birth,time,gender,city},chart,today,2027);
  const outlook=natalOutlook(chart,rhythm);
  const text=outlook.blocks.flatMap(b=>b.lines).join('\n');
  return {chart,rhythm,outlook,text};
}

describe('정미년 원국별 사업 이야기',()=>{
  it('태어난 시각을 바꾸면 연간 비교 근거와 맡길 일의 장면이 함께 달라진다',()=>{
    const a=make('1993-09-24','08:45','M');
    const b=make('1993-09-24','16:45','M');
    const u=make('1993-09-24',null,'M');
    expect(a.text).toContain('시주의 윗글자에서 만납니다');
    expect(a.text).toContain('2027년의 정화는 네 기둥의 천간과 지장간에 보이지 않아요');
    expect(a.text).toContain('2026년 병오년은 편인과 정인, 2027년 정미년은 정인과 겁재');
    expect(a.text).toContain('식상 4자리와 재성 1자리');
    expect(a.text).toContain('연간 계수(정재)');
    expect(a.text).toContain('병진 시주');
    expect(a.text).toMatch(/관성은 지장간에만 보입니다.*시지 진 속 지장간.*을목\(정관\).*정미년의 미 속/);
    expect(u.text).toContain('천간과 지장간에서 관성은 보이지 않습니다');
    expect(a.text).toContain('무오 대운');
    expect(a.text).toContain('오미합');
    expect(a.text).toContain('정미년의 윗글자와 같은 정인');
    expect(b.text).toContain('경신 시주');
    expect(b.text).toContain('병화와 정화가 모두 보이지 않습니다');
    expect(b.outlook.blocks[2].lines.at(-1)).not.toEqual(a.outlook.blocks[2].lines.at(-1));
    expect(u.text).toContain('출생 시각을 몰라 일지를 기준으로');
    expect(u.text).not.toMatch(/시지 |시주의 윗글자|병진 시주|네 기둥/);
  });

  it('같은 일주라도 월지 본기가 바뀌면 첫 질문·결론과 장부를 읽는 근거가 달라진다',()=>{
    const a=make('1993-09-24',null);
    const b=make('1993-11-23',null);
    expect([a.chart.dGan,a.chart.dZhi]).toEqual([b.chart.dGan,b.chart.dZhi]);
    expect(a.outlook.title).not.toEqual(b.outlook.title);
    expect(a.outlook.intro).not.toEqual(b.outlook.intro);
    expect(a.outlook.blocks[1]).not.toEqual(b.outlook.blocks[1]);
    expect(a.outlook.blocks).toHaveLength(3);
    expect(a.text).not.toContain('대운');
  });

  it('열 일간과 다섯 월지 계열별 첫 장면을 모두 쓰고 지장간의 재성을 표면에 더하지 않는다',()=>{
    const titles=new Set<string>(),intros=new Set<string>(),days=new Set<string>();
    const kinds=new Set<string>();
    for(let i=0;i<365;i++){
      const birth=new Date(Date.UTC(1997,0,i+1)).toISOString().slice(0,10);
      const {chart,outlook,text}=make(birth,i%2?null:'08:30');
      const r=interpretChart(chart);
      days.add(chart.dGan+'-'+chart.dZhi);
      titles.add(outlook.title);intros.add(outlook.intro);
      expect(outlook.title.length).toBeLessThanOrEqual(45);
      expect(outlook.intro.match(/[.?]/g)?.length).toBeLessThanOrEqual(2);
      expect(text).not.toMatch(/NaN|undefined|\[object Object\]|무조건|반드시|대박|성공을 보장|\d+%|확률|투자하세요/);
      expect(text).toContain(r.monthStar);
      if(!r.hourKnown)expect(text).not.toMatch(/시지 |시주의|시주를 보면|시간\(時干\)/);
      expect(text).not.toContain('대운');
      if(r.counts[3])expect(text).toContain('관성은 겉에 '+r.counts[3]+'자리입니다');
      else if(r.hidden.some(b=>b.stems.some(s=>s.group===3)))expect(text).toContain('관성은 지장간에만 보입니다');
      else expect(text).toContain('천간과 지장간에서 관성은 보이지 않습니다');
      expect(text).toContain(stemStar(chart.dGan,HIDDEN_STEMS[7].at(-1)!));
      const financial=outlook.blocks[1].lines.join(' ');
      if(r.counts[2]) {
        kinds.add('surface');
        expect(financial).toContain('대가를 뜻하는 재성은');
      }else if(r.hidden.some(p=>p.stems.some(s=>s.group===2))) {
        kinds.add('hidden');
        expect(financial).toContain('재성이 겉에 드러나지 않고');
      }else{
        kinds.add('none');
        expect(financial).toContain('재성은 보이지 않습니다');
      }
      expect(financial.includes('식상생재')).toBe(!!(r.counts[1]&&r.counts[2]));
    }
    expect(titles.size).toBe(50);
    expect(intros.size).toBe(50);
    expect(kinds.size).toBe(3);
    expect(days.size).toBe(60);
  },30000);

  it.each([
    ['1970-02-25','F',1],['1972-03-21','M',2],['1971-02-15','F',7],['1970-06-15','M',12],
  ] as const)('입춘 뒤에 만나는 대운만 쓴다 (%s, %s, %s월)',(birth,gender,month)=>{
    const {rhythm,outlook}=make(birth,'08:45',gender);
    const list=rhythm.cycle!.blocks;
    const index=list.findIndex(b=>b.from.y===2027);
    expect(list[index].from.m).toBe(month);
    const body=outlook.blocks[3].lines.join(' ');
    expect(body).toContain(list[index].ganjiKo+' 대운');
    expect(body.includes(list[index-1].ganjiKo+' 대운')).toBe(month>2);
    expect(make(birth,'08:45',gender,'2038-07-20').outlook).toEqual(outlook);
  });
});
