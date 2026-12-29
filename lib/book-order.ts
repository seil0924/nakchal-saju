import {RANK} from './reading-order';

const appendixKeys=['器','診','方','財','決','人','士','核','五','軸','符','鏡'];
export function bookOrder<T extends {mk:string;html:string;tier:keyof typeof RANK}>(sections:T[],level:number,owner:boolean) {
  const visible=sections.filter(s=>s.html && RANK[s.tier]<=level);
  const more=owner ? visible.filter(s=>appendixKeys.includes(s.mk)).sort((a,b)=>appendixKeys.indexOf(a.mk)-appendixKeys.indexOf(b.mk)) : [];
  // 무료로 먼저 읽은 요약은 해당 상품의 구매 대목 뒤에서 다시 참고할 수 있게 둔다.
  const main=visible.filter(s=>!more.includes(s));
  // 통합판은 다른 주제로 넘어가는 경계에 요약을 둔다.
  const groups=main.some(s=>s.mk==='丁序') && main.some(s=>s.mk==='年序') ||
    main.some(s=>s.mk==='曆年要') && main.some(s=>s.mk==='曆') ||
    main.some(s=>s.mk==='同點') && main.some(s=>s.mk==='伴序');
  const intro=groups?[]:['曆','伴序','年序'];
  const chapters=owner ? main : [...main.filter(s=>!intro.includes(s.mk)),...main.filter(s=>intro.includes(s.mk))];
  return {chapters,more};
}
