// 실결제 설정과 DB가 없는 격리된 로컬 개발 서버 전용.
// CHROMIUM_PATH=/usr/bin/chromium node scripts/audit-purchased-reading.mjs http://127.0.0.1:3086
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=new URL(process.argv[2] || 'http://127.0.0.1:3086');
assert(base.protocol==='http:' && ['127.0.0.1','localhost'].includes(base.hostname));
const testRes=await fetch(new URL('/api/payment/mock-confirm',base),{
  method:'POST',body:'{}',redirect:'error',headers:{'content-type':'application/json'}
});
assert.equal(testRes.status,400,'데모 서버만 사용하세요');
assert.equal((await testRes.json()).error,'order_not_found');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
const birth='19740516';
async function test(width,stage,concern,next) {
  // 새 브라우저여도 두 번째 주문부터는 앞선 구매자 키를 받는다. 지난 실행과 충돌하지 않게 구분한다.
  const testBuyer='시연'+width+'회'+Date.now().toString(36);
  const context=await browser.newContext({viewport:{width,height:790},locale:'ko-KR',
    timezoneId:'Asia/Seoul',reducedMotion:'reduce',serviceWorkers:'block'});
  try {
    const page=await context.newPage();
    page.setDefaultTimeout(75000);
    const errors=[],orders=[],posts=[];
    const partner='19780925';
    page.on('pageerror',e=>errors.push(e.message));
    await context.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url());
      if (url.origin!==base.origin) return route.abort();
      if (url.pathname.includes('/payment/kcp')) {errors.push('카드사 요청');return route.abort();}
      if([birth,partner].some(value=>url.href.replaceAll('-','').includes(value)))errors.push('주소에 출생 정보가 노출됩니다');
      if(req.method()==='POST')posts.push(url.pathname);
      if(url.pathname==='/api/payment/prepare'){
        const resp=await route.fetch();
        const order=await resp.json();
        assert.equal(resp.status(),200,order.error);
        orders.push(order.amount);
        return route.fulfill({response:resp});
      }
      return route.continue();
    });
    async function fit() {
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'가로 넘침');
    }
    async function download(button){
      const get=page.waitForEvent('download');
      await page.click(button);
      const file=await get;
      assert.equal(await file.failure(),null);
      return readFile(await file.path());
    }
    async function purchase(price) {
      await page.waitForSelector('.checkout-panel');
      assert((await page.innerText('.checkout-panel')).includes(price.toLocaleString('ko-KR')+'원'));
      assert.equal(await page.locator('.checkout-panel input:checked').count(),0);
      assert(await page.locator('.checkout-panel').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      await page.fill('#by-name',testBuyer);
      await page.fill('#by-phone','01000000017');
      for(const input of await page.locator('.checkout-panel input[type=checkbox]').all()) await input.check();
      await page.click('button.paygo');
      await page.waitForSelector('.paid-book');
      await fit();
      assert.equal(orders.at(-1),price);
      assert.equal(await page.locator('.chapter-locked,.checkout-panel,.bk-chapter .after-book,.bk-chapter .ro-go').count(),0);
    }
    await page.goto(base.href);
    await page.click('[data-concern='+concern+']');
    await page.click('[data-stage='+stage+']');
    await page.fill('.bc-date-input',birth);
    await page.click('.bc-go');
    await page.waitForSelector('.concern-answer');
    assert.equal(await page.inputValue('.concern-change select'),concern);
    const question=await page.innerText('.simple-paid h2');
    const lead=await page.innerText('.concern-answer h3');
    const first=await page.innerText('.concern-answer [aria-live] p');
    const years=(await page.innerText('.concern-answer')).match(/\d{4}년/g);
    assert(years?.length>=2);
    await page.click('.tiger-follow');
    assert.equal(posts.includes('/api/report'),false);
    await purchase(3900);
    assert.equal(await page.locator('.bk-chapter:visible').count(),8);
    const paid=await page.innerText('.bk-intro');
    assert(paid.includes(lead) && paid.includes(question) && years.some(year=>paid.includes(year)) && !paid.includes(first));
    assert(await page.locator('.bk-consult p').count()>=5);
    assert.equal(await page.locator('.bk-cases details').count(),4);
    assert.equal(await page.locator('.bk-included details').count(),6);
    await page.click('.bk-menu summary');
    const direct=page.locator('.bk-menu nav section').first().locator('button').first();
    const jumpQuestion=await direct.innerText();
    await direct.click();
    assert.equal(await page.innerText('.bk-included details[open] summary'),jumpQuestion);
    assert.equal(await page.locator('.bk-menu[open]').count(),0);
    await page.click('.bk-included details[open] .bk-return');
    assert(await page.locator('.bk-menu summary').evaluate(e=>e===document.activeElement));
    await page.getByRole('button',{name:'처음 읽은 기본 풀이',exact:true}).click();
    assert((await page.innerText('#bk-first[open]')).includes(first));
    await page.click('.bk-extra .bk-return');
    await page.getByRole('button',{name:'12개월 사업 수첩과 두 달 비교',exact:true}).click();
    assert(await page.locator('#bk-months[open] summary').first().evaluate(e=>e===document.activeElement));
    await page.click('.bk-included details[open] summary');
    await page.click('.bk-menu summary');
    await page.locator('.bk-menu nav section').last().locator('button').nth(2).click();
    assert(await page.locator('#bk-section-2 > h2').evaluate(e=>e===document.activeElement));
    await page.click('#bk-section-2 .bk-return');
    assert.equal(await page.locator('.bk-menu[open]').count(),1);
    await page.click('.bk-menu summary');
    for(const summary of await page.locator('.bk-questions summary').all()) {
      await summary.click();await fit();
    }
    const pdf=await download('.bk-save .bk-download');
    assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
    await page.waitForSelector('.after-book');
    if(next==='annual') await page.locator('.after-options button').filter({hasText:'한 해 계획'}).click();
    if(next==='decade'){
      await page.click('.after-go');
      assert(await page.isVisible('.after-book [role=alert]'));
      await page.check('#next-gender-M');
      await page.check('.after-consent input');
    }
    if(next==='duo'){
      await page.click('.after-go');
      assert(await page.isVisible('.after-book [role=alert]'));
      await page.fill('#next-partner',partner);
      await page.click('.after-go');
      assert.equal(posts.includes('/api/report/next'),false);
      await page.check('.after-consent input');
    }
    await page.click('.after-go');
    await page.waitForSelector('.basic-reading .prp-open');
    await fit();
    assert.deepEqual(orders,[3900]);
    assert.equal(posts.filter(url=>url==='/api/report/next').length,1);
    assert.equal(await page.locator('.checkout-panel').count(),0);
    assert.match(await page.innerText('.basic-reading'),/무료 기본 풀이/);
    await page.click('.prp-open');
    const price=({calendar:990,annual:9900,duo:3900,decade:5900,newyear:9900})[next];
    await purchase(price);
    assert.deepEqual(orders,[3900,price]);
    await page.waitForSelector('.after-book');
    assert(!(await page.innerText('.after-book')).includes('대표 사주'));
    const file=await download('.bk-save .bk-download');
    assert(file.length>20000);
    let days;
    if(next==='calendar'){
      days=(await download('.bk-calendar')).toString();
      assert.equal((days.match(/BEGIN:VEVENT/g)||[]).length,3);
      for(const d of ['견적','서명','수금']) assert(days.includes(d));
      assert(!days.includes(birth) && !days.includes('http:'));
    }
    await page.goto(new URL('/vault',base).href);
    await page.waitForSelector('.li:has-text("결제 완료")');
    assert.equal(await page.locator('.li:has-text("결제 완료")').count(),2);
    await page.locator('.li:has-text("결제 완료")').first().click();
    await page.waitForSelector('.paid-book');
    if(days){
      const again=(await download('.bk-calendar')).toString();
      assert.deepEqual(again.match(/DTSTART[^\n]+/g),days.match(/DTSTART[^\n]+/g));
    }
    await page.goto(new URL('/vault',base).href);
    await page.locator('.li:has-text("결제 완료")').last().click();
    await page.waitForSelector('.bk-questions');
    await page.waitForSelector('.after-book');
    const label=({calendar:'사업운 캘린더',duo:'동업자 심층 궁합',annual:'연간 사업운 분석',decade:'10년 재물운과 사업 대운',newyear:'2027년 신년 사업운'})[next];
    assert(!(await page.innerText('.after-book')).includes(label));
    assert.deepEqual(orders,[3900,price]);assert.deepEqual(errors,[]);
    console.log('PASS',width,stage,'대표 사주 →',label,'· 저장 및 재열람');
  }finally{await context.close();}
}
try{
  await test(320,'running','income','calendar');
  await test(390,'starting','trust','duo');
  await test(1366,'running','contracts','annual');
  await test(360,'running','continue','decade');
  await test(768,'starting','start','newyear');
}finally{await browser.close();}
