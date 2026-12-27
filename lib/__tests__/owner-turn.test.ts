import {describe,expect,it} from 'vitest';
import {chartFromBirth} from '../engine';
import {ownerCycle} from '../owner-cycle';
import {ownerTurn} from '../owner-turn';
import {returnMonth} from '../return-month';
import {decisionMonths} from '../decision-months';
import {comparisonDates} from '../concern-months';
import {ownerConcerns} from '../owner-concern';

const me={birth:'1993-09-24',cal:'solar',leap:false,time:'09:20',city:'안양',gender:'M'} as const;
const c=chartFromBirth(me.birth,me.time,me.cal,false,me.city);

describe('개인 절기와 연운',()=>{
  it.each(['2026-12-27','2027-01-05','2027-01-06','2027-02-03','2027-02-04','2028-02-29'])('%s 재방문과 리포트는 같은 절기월을 사용한다',today=>{
    for(const cal of ['solar','lunar'] as const){
      const view=returnMonth({...me,cal},today)!;
      const months=decisionMonths(chartFromBirth(me.birth,me.time,cal,false,me.city),today);
      [view.current,view.next].forEach((v,i)=>{
        const {star,term,from,name}=months[i];
        expect(v).toMatchObject({star,term,from,month:name});
      });
    }
  });
  it('다른 사람, 저장 거부, 잘못된 기준일은 읽지 않는다',()=>{
    expect(returnMonth({...me,other:true},'2026-12-28')).toBeNull();
    expect(returnMonth({...me,skipSave:true},'2026-12-28')).toBeNull();
    expect(returnMonth(me,'2027-02-29')).toBeNull();
  });
  it('입춘에 바뀐 세운과 출생 정보에 따른 대운 유무를 구별한다',()=>{
    const read=(info:Parameters<typeof ownerCycle>[0],day:string)=>ownerTurn(c,ownerCycle(info,c,day),'income','running',day);
    expect(read(me,'2027-02-01').lead).toMatch(/입춘 전.*2026년\(병오\)/);
    const now=read(me,'2027-02-06');
    expect(now.lead).toContain('2027년(정미)');
    expect(now.depth.join(' ')).toContain('무오 대운');
    expect(read({...me,gender:undefined},'2027-02-06').depth.join(' ')).not.toContain('대운');
    expect(read({...me,time:null},'2027-02-06').depth.join(' ')).toContain('대략');
  });
  it('열 일간의 일곱 고민 모두 수첩에 실리는 두 절기를 시간순으로 비교한다',()=>{
    const today='2027-01-01';
    for(let d=10;d<20;d++){
      const chart=chartFromBirth('1974-05-'+d,null);
      const future=decisionMonths(chart,today).slice(1);
      for(const {id} of ownerConcerns){
        const pair=comparisonDates(chart,today,id);
        expect(pair).toHaveLength(2);
        expect(pair[0].from<pair[1].from).toBe(true);
        for(const m of pair)expect(future.find(x=>x.star===m.star)).toMatchObject(m);
      }
    }
  });
});
