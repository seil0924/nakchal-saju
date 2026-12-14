import {RANK} from './reading-order';

const appendixKeys=['器','診','方','財','決','人','士','核','五','軸','符','鏡'];
export function bookOrder<T extends {mk:string;html:string;tier:keyof typeof RANK}>(sections:T[],level:number,owner:boolean) {
  const visible=sections.filter(s=>s.html && RANK[s.tier]<=level);
  const more=owner ? visible.filter(s=>appendixKeys.includes(s.mk)).sort((a,b)=>appendixKeys.indexOf(a.mk)-appendixKeys.indexOf(b.mk)) : [];
  return {chapters:visible.filter(s=>!more.includes(s)), more};
}
