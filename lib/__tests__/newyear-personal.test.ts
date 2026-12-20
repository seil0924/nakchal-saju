import {describe,expect,it} from 'vitest';
import {chartFromBirth} from '../engine';
import {ownerCycle} from '../owner-cycle';
import {newYearReading} from '../newyear-reading';
import {months2027} from '../new-year-2027';
import {newYearPreview} from '../newyear-preview';
import {quarterContrast} from '../newyear-quarters';
import {decisionMonths} from '../decision-months';
import {HIDDEN_STEMS} from '../saju-interpretation';
import {ILGAN} from '../ilgan';

function make(birth:string,time:string|null,gender?:'M'|'F') {
  const c=chartFromBirth(birth,time,'solar',false,'서울');
  const r=ownerCycle({birth,time,gender,city:'서울'},c,'2026-12-20',2027);
  const paid=newYearReading(c,r,true);
  const body=paid.sections.map(s=>s.html).join('');
  const monthly=body.split(/<h3>\d+월 · /).slice(1).map(s=>s.split('</div>')[0]);
  return {c,r,paid,body,monthly};
}

describe('신년운세의 무료 예시와 개인 보고서를 대조한다',()=>{
  it('출생 시각에 따라 달라진 예시를 거래 사례와 분기까지 이어 읽는다',()=>{
    const a=make('1993-09-24','08:45','M');
    const b=make('1993-09-24','16:45','M');
    const u=make('1993-09-24',null);
    expect(a.monthly[11]).toMatch(/두 번째 주문.*신자진 수국.*계약금.*400만 원 묶여요.*정산/);
    expect(a.monthly[11]).toContain('자오충');
    expect(a.body).toContain('2019년 3월 무렵');
    expect(a.body).toContain('2월의 임수(편재)는 일지 신 안에');
    expect(a.body).toContain('3월의 계수(정재)는 연간');
    expect(u.body).not.toMatch(/시지 |시주의 |무오 대운|신자진 수국/);
    expect(b.monthly[11]).not.toContain('신자진 수국');
    for(const marker of ['丁命','丁冬','丁結']){
      const section=(r:typeof a)=>r.paid.sections.find(s=>s.mk===marker)?.html;
      expect(section(a)).not.toEqual(section(b));
    }
    expect(newYearReading(a.c,a.r,false).sections.slice(1).every(s=>!s.html)).toBe(true);
  });

  it('무료에서 본 원국의 합이나 충이 유료 본문의 같은 달에 실제로 등장한다',()=>{
    const seen=new Set<string>();
    const days=new Set<string>();
    for(let i=0;i<180;i++){
      const birth=new Date(Date.UTC(1962,1,1+i*97)).toISOString().slice(0,10);
      const {monthly,body,c}=make(birth,i<60?'11:15':[null,'00:01','08:45','14:25','23:40'][i%5],([undefined,'M','F'] as const)[i%3]);
      const pre=newYearPreview(c,months2027(c.dGan));
      const row=monthly[pre.month-1];
      const name=pre.basis.match(/([가-힣]{3}) (?:삼합|방합)/)?.[1];
      expect(row).toContain(pre.ganji+'월');
      expect(row).toContain(pre.from);
      expect(row).toContain(name||pre.kind);
      if(!name)expect(row).toContain(pre.kind==='충'?'마주 보는 충':'육합을 이룹니다');
      seen.add(pre.kind);
      days.add(c.dGan+'-'+c.dZhi);
      expect(monthly).toHaveLength(12);
      const ps=Array.from(body.matchAll(/<p>([^<]+)<\/p>/g),m=>m[1]);
      expect(new Set(ps).size).toEqual(ps.length);
    }
    expect(seen.size).toBe(4);
    expect(days.size).toBe(60);
  },30000);

  it('분기는 같은 오행인 두 월간을 찾아 천간과 지장간, 시각 미상을 구분한다',()=>{
    const states=new Set<string>();
    for(let i=0;i<60;i++){
      const birth=new Date(Date.UTC(1973,4,1+i*47)).toISOString().slice(0,10);
      const c=chartFromBirth(birth,i%2?null:'13:15');
      const m=decisionMonths(c,'2027-01-15');
      const top=[c.yGan,c.mGan,c.dGan,c.hGan];
      const inside=[c.yZhi,c.mZhi,c.dZhi,c.hZhi].flatMap(z=>z===null?[]:HIDDEN_STEMS[z]);
      for(const q of [1,2,3,4] as const){
        const quarters=quarterContrast(c,q,m);
        const proof=quarters[0];
        const first=[8,0,4,6][q-1];
        for(const g of [first,first+1]){
          const status=top.includes(g)?'드러납니다':inside.includes(g)?'숨어 있습니다':'없습니다';
          states.add(status);
          const stem=ILGAN[g].slug;
          if(!proof.includes('두 글자는 보이지 않습니다')){
            expect(proof.split('. ').find(row=>row.includes(stem))).toContain(status);
          }else expect(status).toBe('없습니다');
        }
        if(c.hZhi===null)expect(proof).not.toMatch(/시지 |時干/);
      }
    }
    expect(states.size).toBe(3);
  },30000);
});
