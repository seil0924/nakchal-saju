import type { Chart } from './manse-core';

type Branches = Pick<Chart, 'yZhi' | 'mZhi' | 'dZhi' | 'hZhi'>;
type Trio = {
  name: string;
  kind: '삼합' | '방합';
  el: number; // manse-core.EL 순서
  branches: readonly number[];
};

const groups: readonly Trio[] = [
  { kind:'삼합', name:'신자진', el:4, branches:[8,0,4] },
  { kind:'삼합', name:'해묘미', el:0, branches:[11,3,7] },
  { kind:'삼합', name:'인오술', el:1, branches:[2,6,10] },
  { kind:'삼합', name:'사유축', el:3, branches:[5,9,1] },
  { kind:'방합', name:'인묘진', el:0, branches:[2,3,4] },
  { kind:'방합', name:'사오미', el:1, branches:[5,6,7] },
  { kind:'방합', name:'신유술', el:3, branches:[8,9,10] },
  { kind:'방합', name:'해자축', el:4, branches:[11,0,1] },
];

// 월운으로 새로 세 글자가 모이는 경우만 찾는다. 합화 여부는 이 조건만으로 판단하지 않는다.
// 같은 지지가 두 번 있거나 시각이 없으면 빠진 글자를 임의로 보충하지 않는다.
export function completedTrios(c: Branches, z: number): Trio[] {
  const natal = [c.yZhi, c.mZhi, c.dZhi, c.hZhi];
  if (natal.includes(z)) return [];
  return groups.filter(({branches}) =>
    branches.includes(z) && branches.every(b => b === z || natal.includes(b)));
}

// 양력 1월 소한(축)부터 12월 대설(자)까지. 무료 예시에서 본 달을 결제 뒤
// 첫 화면에서 그대로 찾도록 한다. 표시 순서이며 길흉이나 강도의 순위가 아니다.
export function featuredMonth2027(c:Branches) {
  const all=Array.from({length:12},(_,i)=>{
    const z=(i+1)%12;
    return {index:i+1,z,trio:completedTrios(c,z)[0] as Trio|undefined};
  });
  return all.find(m=>m.trio?.kind==='삼합') ?? all.find(m=>m.trio) ??
    all.find(m=>m.index>1 && (Math.abs(m.z-c.dZhi)===6 || (m.z+c.dZhi)%12===1))!;
}
