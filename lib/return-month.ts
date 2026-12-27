import {chartFromInput} from './preview';
import {monthsOf,openingTerms} from './saeun-ilgan';
import {GAN_KO,ZHI_KO,type Star} from './siksin';
import {stemStar} from './ilgan';
import type {RecentBirth} from './recent-birth';
import type {OwnerConcern} from './owner-concern';

const prompts:Record<Star,[string,OwnerConcern]> = {
  비견:['상대에게 맞춰 오던 일에서 내 뜻을 먼저 밝힐 때예요. 동업 조건을 정할 때 서로 같은 만큼 결정할 수 있는지도 보세요.','trust'],
  겁재:['함께 만든 성과를 나누는 달로 읽어요. 자금뿐 아니라 한쪽이 먼저 들인 시간도 각자 어떻게 기억하는지 살펴보세요.','trust'],
  식신:['오래 해 온 일이 빛을 얻는 때예요. 새 손님이 오기 전에 지난번 손님이 무엇을 다시 찾았는지 떠올려 보세요.','continue'],
  상관:['익숙한 방식을 바꾸는 제안이 돋보이는 때예요. 공들여 고친 부분을 고객도 새 일로 받아들이는지 확인해 보세요.','start'],
  편재:['새 인연과 돈이 함께 움직이는 때예요. 처음 거래할 곳에서 주문을 더 주겠다고 하면 첫 대금이 들어올 날도 함께 살펴보세요.','expand'],
  정재:['약속한 몫을 거두는 달로 읽어요. 잔금이 남았다면 일의 끝을 상대와 같은 날로 보고 있는지 맞춰 보세요.','income'],
  정관:['말로 정한 약속이 문서로 옮겨지는 과정에 눈길이 가는 때예요. 마지막으로 확인할 사람이 누구인지 짚어 보세요.','contracts'],
  편관:['맡은 일의 무게가 느껴지기 쉬운 달이에요. 사정이 급한 사람의 부탁까지 내 몫으로 여기고 있지는 않은지 돌아보세요.','relief'],
  정인:['나를 받쳐 주는 사람과 기록이 힘을 발휘할 때예요. 혼자 고민하던 일에 예전에 도움을 준 분의 조언을 구해 보세요.','relief'],
  편인:['다들 넘긴 문제를 다시 보는 힘이 살아나는 때예요. 막혔던 일 하나를 처음 의뢰받은 날부터 되짚어 보세요.','continue'],
};
const pad=(n:number)=>String(n).padStart(2,'0');
// 기기에 저장한 본인 정보로만 계산한다. 달의 경계는 서버의 12개월 수첩과 같다.
export function returnMonth(me:RecentBirth,today:string){
  if(me.other||me.skipSave)return null;
  const c=chartFromInput(me.birth,me.time??null,me.cal,me.leap,me.city);
  const now=Date.parse(today+'T00:00:00Z');
  if(!c||!Number.isFinite(now)||new Date(now).toISOString().slice(0,10)!==today)return null;
  const y=Number(today.slice(0,4));
  const months=[y-1,y,y+1].flatMap(monthsOf);
  const index=months.findIndex(m=>m.start<=now&&m.end>=now);
  if(index<0||!months[index+1])return null;
  const dayStem=c.dGan;
  function read(m:typeof months[number]){
    const star=stemStar(dayStem,m.g);
    const [body,concern]=prompts[star];
    const d=new Date(m.start);
    const from=d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());
    return {star,body,concern,from,term:openingTerms[m.z],month:GAN_KO[m.g]+ZHI_KO[m.z]};
  }
  return {day:GAN_KO[c.dGan]+ZHI_KO[c.dZhi],current:read(months[index]),next:read(months[index+1])};
}
