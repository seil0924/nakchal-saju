import 'server-only';
import {computeReport} from './report';
import {needsLongCycle,paidInput} from './offers';
import {getReport,getReportAccess} from './store';
import {entitlement,adminBypass} from './entitle';
import {canViewPaid} from './report-access';
import {buyerCanViewReport} from './buyer-report-access';
import {requireUser,authEnabled} from './supabase/server';

async function readAccess(id:string, t:string|null, edition?:'free'|'paid') {
  const auth=authEnabled();
  const user=auth ? await requireUser() : null;
  const {owner,token}=auth ? await getReportAccess(id) : {owner:null,token:null};
  const mine=canViewPaid({auth,userId:user?.id??null,owner,token,t,reportId:id}) || await buyerCanViewReport(id);
  const admin=await adminBypass();
  if (edition && !mine && !admin) return {status:403} as const;
  const input=await getReport(id);
  if (!input) return {status:404} as const;
  const {level,bpass}=(mine || admin) && edition!=='free'
    ? await entitlement(id,user?.id,input.cat==='balju'||!!input.client) : {level:0,bpass:false};
  if(edition==='paid' && level<1 && !(input.cat==='balju' && bpass)) return {status:402} as const;
  return {status:200,level,bpass,mine,admin,input} as const;
}

// 보관함과 PDF가 같은 명식과 구매 권한으로 같은 본문을 생성한다.
export async function reportDocument(id:string, t:string|null, year?:number, edition?:'free'|'paid', gender?:unknown, viewDay?:unknown) {
  const access=await readAccess(id,t,edition).catch(()=>({status:503} as const));
  if(access.status!==200)return {status:access.status} as const;
  const {level,bpass,mine,admin}=access;
  const input=level>=2?paidInput(access.input):access.input;
  // 성별을 생략한 기존 구매 건도 새 주문 없이 대운을 읽을 수 있다. 원래 입력은 바꾸지 않는다.
  const fill=level>=2 && !input.gender && needsLongCycle(input.cat) && (gender==='M'||gender==='F');
  const rep=computeReport(fill?{...input,gender}:input,level,year,bpass,viewDay);
  return {status:200,data:{reportId:id,unlocked:level>=1,level,mine,admin,...(mine && input.continuedFrom && {continuedFrom:input.continuedFrom}),cat:input.cat??null,...rep,journey:mine&&!admin?rep.journey:null}} as const;
}
