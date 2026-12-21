import 'server-only';
import type {Chart} from './engine';
import {stemStar} from './ilgan';
import {HIDDEN_STEMS} from './saju-interpretation';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {josa} from './josa';

const union=['자축합','자축합','인해합','묘술합','진유합','사신합','오미합','오미합','사신합','진유합','묘술합','인해합'];
const clash=['자오충','축미충','인신충','묘유충','진술충','사해충'];
const bonds=['갑기합','을경합','병신합','정임합','무계합'];
export const join=(s:string)=>s+josa(s,'와');
export const topic=(s:string)=>s+josa(s,'은');
export const subject=(s:string)=>s+josa(s,'이');
export const object=(s:string)=>s+josa(s,'을');
export const main=(z:number)=>HIDDEN_STEMS[z].at(-1)!;
export const root=(c:Chart,z:number)=>stemStar(c.dGan,main(z));
export const name=(g:number,z:number)=>GAN_KO[g]+ZHI_KO[z];
export const bond=(g:number,h:number)=>Math.abs(g-h)===5?bonds[g%5]:'';
export function touch(z:number,v:number){
  if(z===v)return {type:'같음',label:'같은 '+ZHI_KO[v]} as const;
  if(Math.abs(z-v)===6)return {type:'충',label:clash[v%6]} as const;
  if((z+v)%12===1)return {type:'합',label:union[v]} as const;
  return null;
}
export const interests:Record<Star,string>={
 비견:'내가 결정할 범위',겁재:'함께 부담할 몫',식신:'같은 품질로 다시 만드는 일',상관:'지금보다 나은 방법',
 편재:'새 주문의 크기',정재:'제때 받을 대금',편관:'급히 맡게 된 책임',정관:'서로 지킬 약속',
 편인:'남들이 놓친 원인',정인:'배운 것을 전하는 일',
};
