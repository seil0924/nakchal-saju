import { describe, expect, it } from 'vitest';
import { chartFromBirth, type Chart } from '../engine';
import { decisionMonths } from '../decision-months';
import { ownerCycle } from '../owner-cycle';
import { monthlyNatal } from '../newyear-monthly';
import { ZHI_KO } from '../siksin';

const birth='1993-09-24';
const city='서울';
function read(c:Chart,cycle:ReturnType<typeof ownerCycle>) {
  const months=decisionMonths(c,'2027-01-15');
  return months.map((_,index)=>monthlyNatal(c,index,months,cycle));
}
function sample(time:string|null, gender?:'F'|'M'){
  const c=chartFromBirth(birth,time,'solar',false,city);
  return read(c,ownerCycle({birth,time,gender,city},c,'2026-12-20',2027)).map(p=>p.join(' '));
}

describe('2027년 원국과 달의 만남',()=>{
  it('같은 날에도 시주에 따라 다른 삼합·충과 공통인 방합을 가려낸다',()=>{
    const known=sample('08:45','M');
    const unknown=sample(null,'M');
    const evening=sample('16:45','M');
    expect(known[1]).toContain('인신충');
    expect(known[4]).toContain('사신합');
    expect(known[7]).toContain('무신 일주와 무신월');
    expect(known[9]).toMatch(/시지 진.*진술충.*신유술 방합.*식상/);
    expect(known[11]).toMatch(/일지 신과 시지 진.*삼합.*신자진 수국.*재성.*무오 대운.*자오충/);
    for(const other of [unknown,evening]){
      expect(other[11]).not.toContain('신자진');
      expect(other[9]).toContain('신유술 방합');
      expect(other.join(' ')).not.toContain('시지 진');
    }
    expect(unknown.join(' ')).not.toMatch(/시주|시지/);
    expect(sample('08:45').join(' ')).not.toContain('대운');
    expect(known.filter((month,i)=>month!==unknown[i]).length).toBeGreaterThanOrEqual(4);
  });
  it('두 조합이 함께 갖춰지면 둘 다 읽되 원국에 이미 있는 글자가 오면 새로 완성됐다고 하지 않는다',()=>{
    const c=chartFromBirth(birth,'08:45');
    // 子의 삼합 나머지 두 글자는 申·辰, 방합의 나머지 두 글자는 亥·丑이다.
    const cycle=ownerCycle({birth},c,'2026-12-20');
    const both={...c,yZhi:8,mZhi:4,dZhi:11,hZhi:1};
    expect(read(both,cycle)[11].join(' ')).toMatch(/신자진 수국.*해자축 방합/);
    const already={...both,dZhi:0};
    expect(read(already,cycle)[11].join(' ')).not.toMatch(/삼합|방합/);
    const dup={...both,yZhi:8,mZhi:8,dZhi:8,hZhi:null,hGan:null};
    expect(read(dup,cycle).flat().join(' ')).not.toMatch(/삼합|방합/);
  });
  it('교운 시점과 1~2월 무료 서문에는 대운을 지정하지 않는다',()=>{
    const c=chartFromBirth(birth,'08:45','solar',false,city);
    const r=ownerCycle({birth,time:'08:45',gender:'M',city},c,'2026-12-20',2027);
    const block=r.cycle!.blocks.find(b=>b.ganjiKo==='무오')!;
    const shifted=(m:number,estimated:boolean)=>read(c,{...r,cycle:{...r.cycle!,estimated,blocks:[{...block,from:{...block.from,y:2027,m}}]}}).map(v=>v.join(' '));
    expect(shifted(12,false)[11]).not.toContain('대운');
    expect(shifted(11,false)[11]).toContain('무오 대운');
    expect(shifted(11,true)[11]).not.toContain('대운');
    expect(shifted(3,false).slice(0,2).join(' ')).not.toContain('대운');
  });
  it('60일주와 열두 시지에서 삼합·방합·천간합을 독립 대조하고 같은 문단의 반복을 막는다',()=>{
    const groups=[['신자진',8,0,4],['해묘미',11,3,7],['인오술',2,6,10],['사유축',5,9,1],
      ['인묘진',2,3,4],['사오미',5,6,7],['신유술',8,9,10],['해자축',11,0,1]] as const;
    const stems=['갑기합','을경합','병신합','정임합','무계합'];
    const visited=new Set<string>();
    for(let d=0;d<60;d++){
      const day=new Date(Date.UTC(1972,1,d+1)).toISOString().slice(0,10);
      for(let hour=0;hour<24;hour+=2){
        const time=String(hour).padStart(2,'0')+':40';
        const c=chartFromBirth(day,time,'solar',false,city);
        visited.add([c.dGan,c.dZhi,c.hZhi].join('-'));
        const zhi=[c.yZhi,c.mZhi,c.dZhi,c.hZhi];
        const gan=[c.yGan,c.mGan,c.dGan,c.hGan];
        const result=read(c,ownerCycle({birth:day,time},c,'2026-12-20'));
        const rows=result.flat();
        if(rows.some(s=>/undefined|NaN|\[object|펼쳐 보|확률|반드시|무조건|<|>/.test(s)) || new Set(rows).size!==rows.length)
          throw new Error(day+' '+time+' 표시 오류 또는 문단 중복 '+rows.filter((s,i)=>rows.indexOf(s)!==i).join(' / '));
        for(const [i,text] of result.map(lines=>lines.join(' ')).entries()){
          const g=(7+i)%10, z=(i+1)%12;
          if(!text || text.length<60)throw new Error(day+' '+time+' 풀이 누락 '+i);
          for(const [name,...members] of groups){
            const missing=members.filter(b=>!zhi.includes(b));
            if((missing.length===1 && missing[0]===z)!==text.includes(name))
              throw new Error(day+' '+time+' '+ZHI_KO[z]+' '+name+' 불일치 '+text);
          }
          const expected=gan.includes((g+5)%10)?stems[g%5]:undefined;
          if(stems.find(s=>text.includes(s))!==expected)
            throw new Error(day+' '+time+' '+i+' '+expected+' 불일치 '+text);
        }
      }
    }
    expect(visited.size).toBe(720);
  },30000);
});
