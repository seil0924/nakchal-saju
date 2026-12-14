import { josa } from './josa';

export type MatchInvite = { name:string; slug:string; count:number };
export type ProductInvite = { product:string; page:string };
export type Invitation = MatchInvite | ProductInvite;

// 공유 URL은 공개 경로와 비교 항목 수로만 만든다. 현재 주소나 리포트 객체를 복사하지 않는다.
export function invitation(invite?:Invitation, testOnly=false) {
  if(invite && 'product' in invite && /^[a-z-]+$/.test(invite.page)) {
    return {title:'낙찰사주 · '+invite.product, text:invite.product+' 풀이가 궁금하다면 여기서 예시와 무료 범위를 확인해 보세요.', path:'/product/'+invite.page};
  }
  if(!testOnly && invite && 'slug' in invite && /^[가-힣A-Za-z0-9·-]+$/.test(invite.slug) && Number.isInteger(invite.count) && invite.count>=0 && invite.count<=6){
    const {slug,count,name}=invite;
    return {
      title:`${name}${josa(name,'와')} 나는 얼마나 닮았을까?`,
      text:`내 사주는 ${name}${josa(name,'와')} ${count===0?'겹치는 항목이 하나도 없대요.':count===6?'여섯 항목이 전부 같대요.':'여섯 항목 중 '+count+'개가 같대요.'} 우리 둘 중 누가 더 닮았을까요? 무료로 비교해 봐요.`,
      path:`/ceo/invite/${encodeURIComponent(slug)}/${count}`,
    };
  }
  return {title:'나와 닮은 사업가 찾기',text:'우리 사주는 각각 어떤 사업가와 닮았을까요? 생년월일로 세 명을 무료로 찾아봐요.',path:'/ceo'};
}

export async function sendInvite(payload:ShareData & {text:string;url:string},copy=false){
  if(!copy && navigator.share){
    try { await navigator.share(payload); return 'shared'; }
    catch(e){if((e as Error)?.name==='AbortError')return 'cancelled';}
  }
  try { await navigator.clipboard.writeText(copy?payload.url:payload.text+'\n'+payload.url); return copy?'link':'message'; }
  catch{ return 'manual'; }
}
