// 실결제와 외부 DB가 없는 별도 개발 서버 전용. 모든 요청은 같은 로컬 주소만 사용한다.
// node scripts/audit-all-paid.mjs http://127.0.0.1:3096
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const url=new URL(process.argv[2]);
assert.equal(url.protocol,'http:');
assert(['localhost','127.0.0.1'].includes(url.hostname) && url.port && url.href===url.origin+'/');
const guard=await fetch(new URL('/api/payment/mock-confirm',url),{
  method:'POST',headers:{'content-type':'application/json'},body:'{}',redirect:'error',
});
assert.equal(guard.status,400,'결제 설정이 없는 별도 로컬 개발 서버에서만 실행해 주세요.');
assert.equal((await guard.json()).error,'order_not_found');

const {request}=createRequire(import.meta.url)('playwright');
const options={baseURL:url.origin,timeout:90000,maxRedirects:0};
const stamp=Date.now().toString(36);
async function session(label){
  const api=await request.newContext(options);
  const buyer={buyerName:'테스트'+label+stamp,buyerPhone:'010000000'+label,agree:true};
  // 이름·연락처와 열람 키를 로그에 쓰지 않는다. 승인 요청도 모의 경로만 쓴다.
  async function call(path,args={},status=200){
    const target=new URL(path,url);
    const allowed=['/api/report','/api/report/get','/api/report/paid','/api/report/find','/api/report/pdf','/api/payment/prepare','/api/payment/mock-confirm','/api/payment/strategy-quote'];
    assert(target.origin===url.origin&&allowed.includes(target.pathname));
    const response=await api.fetch(target.href,{...args,maxRedirects:0});
    try {
      const headers=response.headers();
      const json=headers['content-type']?.includes('application/json')?await response.json():null;
      assert.equal(response.status(),status,target.pathname+' '+response.status()+' '+(json?.error||''));
      if(target.pathname==='/api/report/pdf'){
        assert.match(headers['cache-control'],/no-store/);
        if(status!==200){assert(!headers['content-type'].includes('application/pdf'));return;}
        assert.equal(headers['content-type'],'application/pdf');
        const file=await response.body();
        assert.equal(Number(headers['content-length']),file.length);
        assert(file.length>5000 && file.subarray(0,5).toString()==='%PDF-' && file.subarray(-32).toString().includes('%%EOF'));
        assert.match(headers['content-disposition'],/^attachment;/);
        return headers['content-disposition'];
      }
      if(status===200)assert(json);
      return json;
    }finally{await response.dispose();}
  }
  const post=(path,data,status)=>call(path,{method:'POST',data},status);
  const create=input=>post('/api/report',input);
  const quote=report=>post('/api/payment/strategy-quote',{reportId:report.reportId,t:report.token});
  const prepare=(report,status,payer=buyer,strategyAmount)=>post('/api/payment/prepare',
    report?{...payer,reportId:report.reportId,t:report.token,sku:'full',strategyAmount}:{...payer,sku:'baljuPass'},status);
  const approve=order=>post('/api/payment/mock-confirm',{paymentId:order.paymentId});
  const read=(report,endpoint='get',status)=>call('/api/report/'+endpoint+'?'+new URLSearchParams({id:report.reportId,t:report.token}),{},status);
  const pdf=(report,status)=>call('/api/report/pdf',{method:'POST',form:{id:report.reportId,t:report.token,asOf:report.asOf}},status);
  const find=()=>post('/api/report/find',{name:buyer.buyerName,phone:buyer.buyerPhone});
  return {buyer,create,quote,prepare,approve,read,pdf,find,close:()=>api.dispose()};
}

const prices={daepyo:3900,decade:5900,newyear:9900,sajeong:990,balju:990,gunghap:990,daeun:990,calendar:990,
  ijeon:990,bigyo:990,calendar_year:990,duo:3900,annual:9900,strategy:14900};
const peer={partner:'1972-07-17'};
const extras={duo:peer,strategy:peer,gunghap:{...peer,ally:'2016-10-11'},balju:{client:'1980-06-23',clientCore:true},
  daeun:{legal:'2013-06-04'},bigyo:{purpose:'계약일',cands:['2027-01-12','2027-01-15','2027-01-18']},
  ijeon:{jari:{deg:125,km:8.9,door:2,desk:7}}};
const input=(cat,extra={})=>({name:'시연',birth:'1974-05-16',time:'14:32',city:'부산',gender:'F',cal:'solar',cat,...extras[cat],...extra});
function ensureFree(cat,report){
  assert.equal(report.level,0,cat+' 무료 레벨');
  assert.equal(report.admin,false);
  assert(!report.book&&!report.months&&!report.quote&&!report.included&&!report.appointments&&!report.gauge?.precise);
  if(cat==='balju'){
    const row=report.sections.find(s=>s.mk==='處');
    assert.equal(row.passLock,true);
    assert(!row.html.includes('<h3>공식 질의에 쓸 문장'));
    return;
  }
  const locked=report.sections.filter(s=>s.tier!=='free');
  assert(locked.length>0&&locked.every(s=>!s.html),cat+' 결제 전 잠금');
}
function ensureDetail(cat,report){
  if(cat==='balju'){
    const row=report.sections.find(s=>s.mk==='處');
    assert.equal(row.passLock,false);
    assert.match(row.html,/<h3>공식 질의에 쓸 문장/);
  }else{
    const locked=report.sections.filter(s=>s.tier!=='free');
    assert(locked.length>0&&locked.every(s=>s.html && !/undefined|NaN|\[object Object\]/.test(s.html)),cat+' 구매 후 원문');
  }
}
const a=await session('61'),b=await session('62');
try{
  const owners=new Map();
  for(const [cat,amount] of Object.entries(prices)){
    console.log('검사',cat);
    const free=await a.create(input(cat));
    assert(free.reportId&&free.token);
    ensureFree(cat,free);
    await a.read(free,'paid',402);
    await a.pdf(free,402);
    const bundle=cat==='strategy';
    if(bundle){
      const quote=await a.quote(free);
      assert.equal(quote.credit,amount);
      assert.equal(quote.price,0);
      assert.equal(quote.parts.length,3);
      assert.equal((await a.prepare(free,409,a.buyer,amount)).error,'quote_changed');
    }
    const order=await a.prepare(free,200,a.buyer,bundle?0:undefined);
    assert.equal(order.amount,bundle?0:amount,cat);
    assert.equal(order.sku,'full');
    if(bundle){
      assert(order.unlocked&&!order.paymentId,'카드 승인 없는 전액 차감');
    }else{
      assert(order.paymentId);
      const approved=await a.approve(order);
      assert(approved.ok&&approved.level===2&&approved.reportId===free.reportId);
    }
    const paid=await a.read(free,'paid');
    assert.equal(paid.level,2);
    ensureDetail(cat,paid);
    const again=await a.read(free);
    assert(again.cat===cat&&again.level===2&&again.unlocked&&again.mine);
    assert(JSON.stringify(paid.sections)===JSON.stringify(again.sections),cat+' 재열람 원문 일치');
    const file=await a.pdf(free);
    assert(file.includes('nakchalsaju-'+cat+'-')&&file.includes('-paid-'));
    assert.equal((await a.prepare(free,409)).error,'already_paid');
    owners.set(free.reportId,{cat,body:JSON.stringify(paid.sections)});
    console.log('통과',cat,order.amount,'원',again.sections.length,'개 섹션');
  }
  for(const cat of ['daepyo','calendar','calendar_year','duo','annual','strategy','newyear','decade']){
    const repeat=await a.create(input(cat));
    ensureFree(cat,repeat);
    assert.equal((await a.prepare(repeat,409)).error,'matching_purchase',cat);
  }
  console.log('여덟 상품의 동일 입력 재결제 방지 통과');
  const another=input('balju',{client:'1996-04-13'});
  const initial=await a.create(another);
  ensureFree('balju',initial);
  await a.pdf(initial,402);
  const pass=await a.prepare(null);
  assert.equal(pass.amount,9900);
  assert.equal(pass.sku,'baljuPass');
  const purchased=await a.approve(pass);
  assert(purchased.ok&&purchased.level===1);
  assert.equal((await a.prepare(null,409)).error,'already_paid');
  // 패스가 이미 있으면 동일 기기에서 다른 구매자 정보를 입력하거나, 반대로 새 기기에서
  // 원래 구매자 정보를 입력해도 해당 발주처 한 건을 다시 결제하지 않는다.
  assert.equal((await a.prepare(initial,409)).error,'already_paid');
  assert.equal((await a.prepare(initial,409,b.buyer)).error,'already_paid');
  ensureDetail('balju',await a.read(initial));
  ensureDetail('balju',await a.read(initial,'paid'));
  assert((await a.pdf(initial)).includes('nakchalsaju-balju-'));
  ensureDetail('balju',await a.create(input('balju',{client:'2009-11-23'})));
  const unrelated=await a.create(input('calendar',{birth:'1974-05-26'}));
  ensureFree('calendar',unrelated);
  await a.pdf(unrelated,402);
  await a.read(unrelated,'paid',402);
  console.log('발주처 단건 범위, 패스 전후 권한과 PDF, 타 상품 분리 통과');
  // 인증 미구성 데모에서는 개별 ID 열람은 개방되어 있다. 여기서는 구매자별 새 보고서와
  // 재구매, 패스 및 복원 목록을 비교한다. 토큰/계정별 접근 정책은 report-access 단위 테스트로 검사한다.
  const second=await b.create(another);
  ensureFree('balju',second);
  await b.pdf(second,402);
  assert.equal((await b.prepare(second,409,a.buyer)).error,'already_paid');
  ensureFree('balju',await b.read(second));
  const independent=await b.create(input('duo'));
  assert((await b.approve(await b.prepare(independent))).ok);
  ensureDetail('duo',await b.read(independent));
  ensureFree('balju',await b.read(second));
  const left=await a.find(),right=await b.find();
  assert(left.pass&&!right.pass);
  assert(left.reports.length===owners.size && left.reports.every(r=>owners.has(r.id)));
  assert(right.reports.length===1 && right.reports[0].id===independent.reportId && !owners.has(independent.reportId));
  for(const restored of left.reports){
    const {cat,body}=owners.get(restored.id);
    const report=await a.read({reportId:restored.id,token:restored.token});
    ensureDetail(cat,report);
    assert(report.cat===cat && JSON.stringify(report.sections)===body,cat+' 구매 복원 원문 확인');
  }
  console.log('두 구매 세션 복원·주문 목록 분리 통과',owners.size,'상품 + 패스');
}finally{
  await Promise.all([a.close(),b.close()]);
}
