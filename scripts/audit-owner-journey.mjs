// 로컬에서만 실행. 테스트 브라우저의 모든 외부 통신 및 결제 요청을 막는다.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const origin=new URL(process.argv[2]||'http://127.0.0.1:3312').origin;
assert(/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const folder=process.env.AUDIT_DIR;
if(folder)mkdirSync(folder,{recursive:true});
const home=await fetch(origin);
assert.equal(home.status,200);
assert((await home.text()).includes('rel="canonical" href="https://nakchalsaju.com"'));
const pdf=await fetch(origin+'/owner-sample.pdf');
assert.equal(pdf.headers.get('x-robots-tag'),'noindex');
assert.match(pdf.headers.get('content-type'),/pdf/);
assert.deepEqual(Buffer.from(await pdf.arrayBuffer()),readFileSync('public/owner-sample.pdf'));
const results=[];
async function exercise(width,height,birth,stage,calendar='양력'){
 const ctx=await browser.newContext({locale:'ko-KR',timezoneId:'Asia/Seoul',viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await ctx.newPage();
 const errors=[], events=[], payloads=[];
 page.setDefaultTimeout(30000);
 page.on('pageerror',err=>errors.push(err.message));
 await ctx.route('**/*',route=>{
   const req=route.request();
   const {origin:host,pathname}=new URL(req.url());
   if(host!==origin)return route.abort();
   if(pathname.startsWith('/api/payment/')||pathname==='/api/report'){
     errors.push(pathname);return route.abort();
   }
   if(['/api/visit','/api/funnel'].includes(pathname)){
     const data=req.postDataJSON();payloads.push(data);
     if(data.event)events.push(data.event);
     return route.fulfill({status:204});
   }
   return route.continue();
 });
 async function capture(label,selector){
   if(!folder)return;
   await page.evaluate(()=>document.fonts.ready);
   const target=selector?page.locator(selector):page;
   // 여러 화면 길이로 이어붙이는 상품 카드만 고정 하단 내비게이션을 제외하고 캡처한다.
   await target.screenshot({path:folder+'/'+width+'-'+label+'.png',animations:'disabled',
     style:selector?'.btab{visibility:hidden!important}':undefined});
 }
 const check=async()=>{
   const issues=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.owner-offer,.owner-offer button,.owner-sample,.bc-out,.concern-answer,.bid-links,.checkout-panel')].filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
   assert.deepEqual(issues,[],width+'px overflow '+JSON.stringify(issues));
 };
 try{
  await page.goto(origin,{waitUntil:'networkidle',timeout:90000});
  assert.equal(await page.locator('.h6-picker [data-concern]:visible').count(),4);
  assert.deepEqual(await page.locator('.bid-links a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))),['/reading?cat=sajeong','/reading?cat=calendar','/balju']);
  assert.equal(await page.locator('.bid-links a').first().evaluate(el=>getComputedStyle(el).color),'rgb(255, 245, 217)');
  await check();await capture('home');
  await page.click('.h6-picker .concern-list [data-concern=income]');
  await page.click('[data-stage='+stage+']');
  await page.getByRole('button',{name:calendar,exact:true}).click();
  await page.fill('.bc-date-input',birth);
  await page.click('.bc-go');
  await page.waitForSelector('.owner-sample');
  assert.equal(await page.locator('.tiger-follow').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(20, 45, 80)');
  await check();await capture('result');
  const intro=await page.innerText('.concern-answer h3');
  results.push(intro);
  console.log(width,await page.innerText('.tiger-identity h2'),intro,await page.innerText('.owner-offer ol li:first-child'));
  await page.locator('[data-trait-details] summary').click();
  await page.click('.reading-path button');
  assert(await page.locator('.simple-stop').evaluate(el=>el.getBoundingClientRect().bottom>0&&el.getBoundingClientRect().top<innerHeight));
  await page.locator('.owner-sample').scrollIntoViewIfNeeded();
  await capture('offer','.owner-offer');
  for(let i=0;i<6;i++){
    const tab=page.locator('.os-tabs button').nth(i);
    await tab.click();
    await check();
    const panel=await page.innerText('.os-page');
    assert(panel.length>65);
    if(i===2)assert.equal(await page.locator('.os-page dt').count(),10);
    if(i===4){
      assert.match(panel,/시간당 15만 원/);assert.match(panel,/시간당 6만 원/);
      await page.locator('.os-times button').nth(0).click();
      assert.match(await page.innerText('.os-page'),/시간당 10만 원/);
    }
    await tab.click();
  }
  await page.click('.tiger-follow');
  await page.waitForSelector('.order-concern');
  assert.match(await page.innerText('.order-concern'),stage==='running'?/돈이 안 남아요/:/돈이 남을까요/);
  await check();await capture('order');
  await page.check('[name=checkoutGender][value=F]');
  await page.locator('.buyer-row input').first().fill('가상주문');
  await page.goBack();
  await page.waitForSelector('.checkout-panel',{state:'hidden'});
  await page.click('.tiger-follow');
  assert(await page.isChecked('[name=checkoutGender][value=F]'));
  assert.equal(await page.locator('.buyer-row input').first().inputValue(),'가상주문');
  await page.click('.order-subject button');
  await page.waitForSelector('.bc-date-input');
  assert.equal(await page.inputValue('.bc-date-input'),birth);
  assert.equal(await page.innerText('.cycle-gender [aria-pressed=true]'),'여');
  await page.click('.tiger-form-title button');
  if(width===390){
    const ctas=new Set(),questions=new Set(),passages=new Set();
    for(const value of ['contracts','income','continue','trust','expand','relief','start']){
      await page.selectOption('.concern-change select',value);
      await page.waitForSelector('.owner-sample');
      const cta=await page.innerText('.tiger-follow');
      assert.match(cta,/4,900원/);ctas.add(cta);
      questions.add(await page.innerText('.concern-answer h3'));
      passages.add(await page.innerText('.os-passage h4'));
    }
    assert.deepEqual([ctas.size,questions.size,passages.size],[7,7,7]);
  }
  for(const key of ['owner_v3','concern_income','stage_'+stage])assert(payloads.some(p=>p.screen?.action===key),key+' missing');
  assert(!JSON.stringify(payloads).includes(birth));
  assert.doesNotMatch(JSON.stringify(payloads),/가상주문|buyerName|buyerPhone|\d{4}-\d\d-\d\d/);
  assert(!JSON.stringify(payloads).includes(intro));
  for(const step of ['input_view','birth_start','free_result','trait_open','offer_jump','sample_view','sample_open','checkout_open','buyer_start']){
    assert(events.includes(step),step+' missing '+events);
  }
  if(width===390){
    await page.reload({waitUntil:'networkidle'});
    await page.waitForSelector('.return-month');
    await page.click('.h6-picker .concern-list [data-concern=income]');
    await page.click('[data-stage=running]');
    await page.click('.saved-birth-actions button:first-child');
    await page.waitForSelector('.concern-answer');
    assert.equal(await page.innerText('.concern-answer h3'),intro);
  }
  assert.deepEqual(errors,[]);
 }finally{await ctx.close();}
}
try{
 await exercise(390,844,'19760518','running');
 await exercise(1440,960,'19780619','running');
 await exercise(320,690,'19841015','starting','음력 윤달');
 await exercise(768,1024,'19760518','running','음력');
 assert.notEqual(results[0],results[1]);
 console.log('owner journey OK');
}finally{await browser.close();}
