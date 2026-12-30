// Supabase와 KCP 설정을 비운 로컬 데모 전용. 두 번째 인자로 선택적 캡처 폴더를 받는다.
// node scripts/audit-solo-upgrade.mjs http://127.0.0.1:3359
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const origin=new URL(process.argv[2]);
assert(origin.protocol==='http:'&&['127.0.0.1','localhost'].includes(origin.hostname)&&origin.port&&origin.href===origin.origin+'/');
const out=process.argv[3];
const guard=await fetch(origin.origin+'/api/payment/mock-confirm',{method:'POST',body:'{}',redirect:'error'});
assert(guard.status===400&&(await guard.json()).error==='order_not_found','로컬 모의 결제 설정을 확인하세요.');
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const report=[];
const stamp=Date.now().toString(36);
let stage='start';
async function check(label,source,amount){
  const context=await browser.newContext({baseURL:origin.origin,viewport:{width:360,height:800},isMobile:true,hasTouch:true,locale:'ko-KR',serviceWorkers:'block'});
  const page=await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('response',res=>{
    const url=new URL(res.url());
    if(url.origin===origin.origin && ['/api/report/get','/api/payment/strategy-quote','/api/report/find'].includes(url.pathname)){
      console.log(label,url.pathname,res.status());
    }
  });
  let unexpected=false;
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin.origin)return route.abort();
    if(u.pathname.startsWith('/api/payment/') && u.pathname!=='/api/payment/strategy-quote'){
      unexpected=true;
      return route.abort();
    }
    return route.continue();
  });
  const buyer={buyerName:'테스트'+label+stamp,buyerPhone:'01000000000',agree:true};
  const post=async(path,data,expected=200)=>{
    const response=await context.request.post(path,{data,maxRedirects:0,timeout:90000});
    try{
      assert.equal(response.status(),expected,path+' 응답');
      return await response.json();
    }finally{await response.dispose();}
  };
  const create=cat=>post('/api/report',{cat,name:'가상거래',gender:'F',birth:'1978-04-05',cal:'solar',...(cat==='strategy'&&{solo:true})});
  const prepare=(r,price,status)=>post('/api/payment/prepare',{reportId:r.reportId,t:r.token,...buyer,sku:'full',strategyAmount:price},status);
  async function pay(r,price){
    const order=await prepare(r,price);
    assert.equal(order.amount,price);
    if(!price){assert(order.unlocked&&!order.paymentId);return;}
    const approved=await post('/api/payment/mock-confirm',{paymentId:order.paymentId});
    assert.equal(approved.level,2);
  }
  async function open(r){
    await page.goto('/report/'+encodeURIComponent(r.reportId)+'?qa=1&t='+encodeURIComponent(r.token),{waitUntil:'domcontentloaded'});
  }
  async function inspect(block,name){
    await block.waitFor();
    assert(await block.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(out)await block.screenshot({path:join(out,label+'-'+name+'.png'),animations:'disabled'});
  }
  try{
    stage=label+' initial';
    const base=await create(source);
    await pay(base,source==='daepyo'?4900:source==='annual'?6900:9900);
    if(label==='both')await pay(await create('annual'),6900);
    const target=await create('strategy');
    const nav=page.locator('.owner-options');
    async function showUpgrade(){
      await page.locator('.bk-options button').first().waitFor();
      if(!await nav.isVisible())await page.getByRole('button',{name:'저장·부록',exact:true}).click();
      await nav.waitFor();
    }
    if(label==='restore'){
      stage=label+' before';
      await context.clearCookies();
      await open(base);
      await showUpgrade();
      await nav.getByText(/차감할 구매 기록이 확인되지/).waitFor();
      await inspect(nav,'before');
      await nav.locator('a[href="/find"]').first().click();
      stage=label+' find';
      const form=page.locator('form').filter({has:page.locator('input[type=tel]')});
      await form.locator('input').first().fill(buyer.buyerName);
      await form.locator('input[type=tel]').fill(buyer.buyerPhone);
      await form.locator('button[type=submit]').click();
      await page.locator('a[href^="/report/"]').first().click();
    }
    if(label!=='owned'){
      stage=label+' upgrade';
      if(label!=='restore')await open(base);
      await showUpgrade();
      await nav.getByText('대표 세트 1인 · 추가 '+amount.toLocaleString('ko-KR')+'원',{exact:false}).first().waitFor();
      assert.equal(await nav.locator('.cash-sample table').count(),1);
      await inspect(nav,'upgrade');
      stage=label+' reading';
      await nav.locator('a[href*="cat=strategy"]').first().click();
      await page.getByText(/표시된 가격은 차감 전/).waitFor();
    }
    stage=label+' quote';
    await open(target);
    const panel=page.locator('#reading-price');
    if(label==='owned'){
      await panel.getByText('이미 구매한 대표 세트가 있어요').waitFor();
      assert.equal(await panel.locator('.prp-open').count(),0);
      assert.equal(await panel.locator('a[href="/vault"]').count(),1);
      await inspect(panel,'reopen');
      assert.equal((await prepare(target,0,409)).error,'matching_purchase');
    }else{
      const price=amount.toLocaleString('ko-KR')+'원';
      const cta=panel.locator('.prp-open');
      await cta.filter({hasText:price}).click();
      stage=label+' checkout';
      const credit=page.locator('.order-credit');
      await credit.getByText('최종 결제금액').waitFor();
      assert.equal(await credit.locator('b').last().textContent(),price);
      await inspect(credit,'credit');
      await pay(target,amount);
      assert.equal((await prepare(target,amount,409)).error,'already_paid');
      await open(target);
      await page.locator('.paid-book').waitFor();
      await open(base);
      await page.locator('.paid-book').waitFor();
    }
    assert.equal(unexpected,false);
    report.push({label,width:360,amount,passed:true});
    console.log(label+' PASS');
  }catch(error){
    const signals=await page.evaluate(()=>({
      book:!!document.querySelector('.paid-book'),
      price:!!document.querySelector('#reading-price'),
      options:!!document.querySelector('.owner-options'),
      cash:!!document.querySelector('.cash-sample'),
      restored:!!document.querySelector('.fd-form'),
      amounts:document.querySelector('.owner-options')?.textContent?.match(/[0-9,]+원/g),
    })).catch(()=>null);
    console.log(label,signals);
    throw error;
  }finally{await context.close();}
}
try{
  if(out)await mkdir(out,{recursive:true});
  for(const [name,source,amount] of [['owner','daepyo',5000],['annual','annual',3000],['both','daepyo',0],['owned','strategy',0],['restore','annual',3000]]){
    if(!process.argv[4]||process.argv[4].split(',').includes(name))await check(name,source,amount);
  }
  if(out)await writeFile(join(out,'solo-'+(process.argv[4]?'partial':'all')+'.json'),JSON.stringify(report,null,2));
}catch(error){
  console.error(stage,error.name,error instanceof assert.AssertionError?error.message.split('\n')[0]:'모바일 화면이나 응답을 확인하세요.');
  process.exitCode=1;
}finally{await browser.close();}
