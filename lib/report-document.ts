import 'server-only';
import {computeReport} from './report';
import {getReport,getReportAccess} from './store';
import {entitlement,adminBypass} from './entitle';
import {canViewPaid} from './report-access';
import {buyerCanViewReport} from './buyer-report-access';
import {requireUser,authEnabled} from './supabase/server';

// 보관함과 PDF가 같은 명식과 구매 권한으로 같은 본문을 생성한다.
export async function reportDocument(id:string, t:string|null, year?:number, edition?:'free'|'paid') {
  const auth=authEnabled();
  const user=auth ? await requireUser() : null;
  const {owner,token}=auth ? await getReportAccess(id) : {owner:null,token:null};
  const mine=canViewPaid({auth,userId:user?.id??null,owner,token,t,reportId:id}) || await buyerCanViewReport(id);
  const admin=await adminBypass();
  if (edition && !mine && !admin) return {status:403} as const;
  const input=await getReport(id);
  if (!input) return {status:404} as const;
  const {level,bpass}=(mine || admin) && edition!=='free' ? await entitlement(id,user?.id) : {level:0,bpass:false};
  if(edition==='paid' && level<1 && !(input.cat==='balju' && bpass)) return {status:402} as const;
  const rep=computeReport(input,level,year,bpass);
  return {status:200,data:{reportId:id,unlocked:level>=1,level,mine,admin,cat:input.cat??null,...rep}} as const;
}
