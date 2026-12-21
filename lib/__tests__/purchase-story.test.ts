import {describe,expect,it} from 'vitest';
import {compute,wonguk,chartFromBirth} from '../engine';
import {orderStory,purchaseStory} from '../purchase-story';
import {CAT_INFO,type CatKey} from '../report-categories';
import {ownerConcerns} from '../owner-concern';
import {stemStar} from '../ilgan';
import {HIDDEN_STEMS} from '../saju-interpretation';
import {GAN_KO,ZHI_KO} from '../siksin';

const cats=Object.keys(CAT_INFO) as CatKey[];
const input={birth:'1971-06-21',cal:'solar' as const,leap:false,city:'광주',time:'10:30'};
const p=wonguk(chartFromBirth(input.birth,input.time,input.cal,false,input.city));

describe('무료에서 상세 풀이로 이어지는 질문',()=>{
 it('한 사람에게 상품마다 다른 장면과 질문을 제시하고, 같은 명식이면 홈과 결과가 일치한다',()=>{
   const opening=new Set<string>(),topics=new Set<string>();
   for (const cat of cats) {
     const story=purchaseStory(cat,p)!;
     expect(orderStory(cat,input)).toEqual(story);
     opening.add(story.heading);
     topics.add(story.topics.join(' '));
     expect(purchaseStory(cat,[])).toBeNull();
     expect(purchaseStory(cat,p.filter(x=>x.pos!=='日'))).toBeNull();
     expect(orderStory(cat,{...input,birth:''})).toBeNull();
   }
   expect(opening.size).toBe(cats.length);
   expect(topics.size).toBe(cats.length);
 });
 it('모든 일주에서 월지와 일지 본기로 풀이하고 각 질문이 상품과 명식에 따라 달라진다',()=>{
   const cases=Array.from({length:60},(_,i)=>compute(1978,i<30?4:5,i%30+1,null));
   for(const cat of cats){
     const q=Array.from({length:3},()=>new Set<string>());
     for (const c of cases) {
       const story=purchaseStory(cat,wonguk(c))!;
       expect(story.dayName).toBe(GAN_KO[c.dGan]+ZHI_KO[c.dZhi]);
       expect(story.basis).toContain(stemStar(c.dGan,HIDDEN_STEMS[c.mZhi].at(-1)!));
       expect(story.end).toBe(stemStar(c.dGan,HIDDEN_STEMS[c.dZhi].at(-1)!));
       expect(new Set(story.topics).size).toBe(3);
       for (const [i,t] of story.topics.entries()) {
         expect(t).toMatch(/\?$/);
         q[i].add(t);
       }
       expect(JSON.stringify(story)).not.toMatch(/undefined|NaN|시주|반드시|확실히|1위|100%|무조건|원 결제/);
     }
     expect(q.every(variants=>variants.size>=2)).toBe(true);
   }
 });
 it('동업자 질문에는 시주를 섞지 않으며, 없는 대운을 만들어 내지 않는다',()=>{
   const reduced=p.filter(v=>v.pos!=='時');
   expect(purchaseStory('duo',p)).toEqual(purchaseStory('duo',reduced));
   expect(purchaseStory('daepyo',p)?.topics.join('')).not.toContain('대운');
   const timing={headline:'2031년 5월 무렵, 대운의 전환점',detail:'',question:''};
   expect(purchaseStory('daepyo',p,{timing})?.topics[2]).toContain('2031년 5월 무렵');
   const seven=ownerConcerns.map(({id})=>purchaseStory('daepyo',p,{concern:id})?.topics[0]);
   expect(new Set(seven).size).toBe(7);
   expect(purchaseStory('daepyo',p,{starting:true})?.heading).toContain('처음 손님');
   expect(purchaseStory('daepyo',p,{focusId:'card-contract'})?.heading).toContain('견적');
 });
 it('같은 생일과 도시, 같은 달력으로 주문한 양력과 음력, 시각 모름이 서버 원국과 일치한다',()=>{
   for(const cal of ['solar','lunar'] as const){
     for(const time of [undefined,'06:35','15:20','23:50']){
       const live=orderStory('annual',{...input,time,cal});
       const chart=chartFromBirth(input.birth,time??null,cal,false,input.city);
       expect(live).toEqual(purchaseStory('annual',wonguk(chart)));
     }
   }
 });
});
