// 실제 결제나 외부 접속 없이 구매 복귀·저장 차단·동일 조건 재주문·날짜 변경을 확인한다.
// CHROMIUM_PATH=/usr/bin/chromium node scripts/audit-report-return.mjs http://127.0.0.1:3086
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=new URL(process.argv[2]||'http://127.0.0.1:3086');
assert(base.protocol==='http:' && ['localhost','127.0.0.1'].includes(base.hostname));
const check=await fetch(new URL('/api/payment/mock-confirm',base),{method:'POST',redirect:'error',
  headers:{'content-type':'application/json'},body:'{}'});
assert(check.status===400 && (await check.json()).error==='order_not_found','격리된 데모 서버만 사용하세요');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const person={birth:'1974-05-16',name:'모의대표',time:'09:20',city:'안양',gender:'M'};
const owner={...person,cat:'daepyo',ownerStage:'running',focusId:'card-money'};
const reportUrl=r=>'/report/'+encodeURIComponent(r.reportId)+'?paid=1&t='+encodeURIComponent(r.token);
async function run(width,blocked){
  const buyer={buyerName:'시연'+width+Date.now().toString(36),buyerPhone:'01000000003',agree:true,sku:'full'};
  const context=await browser.newContext({baseURL:base.origin,locale:'ko-KR',timezoneId:'Asia/Seoul',
    viewport:{width,height:780},serviceWorkers:'block',reducedMotion:'reduce'});
  context.setDefaultTimeout(60000);
  const errors=[];
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  let fail=false, reviewed=false;
  if (blocked) await context.addInitScript(()=>{
    for (const storage of ['localStorage','sessionStorage']){
      Object.defineProperty(window,storage,{get(){throw new DOMException('blocked','SecurityError');}});
    }
  });
  await context.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!==base.origin)return route.abort();
    if(url.pathname.startsWith('/api/payment/')&&url.pathname!=='/api/payment/strategy-quote'){errors.push('화면에서 재주문 시도');return route.abort();}
    if(url.pathname==='/api/report/get' && fail) return route.fulfill({status:503,json:{error:'report_unavailable'}});
    if(url.pathname==='/api/review' && req.method()==='POST')throw new Error('후기를 전송하지 않는 검사입니다');
    if(url.pathname==='/api/review/status' && reviewed)return route.fulfill({json:{products:['daepyo']}});
    return route.continue();
  });
  async function post(url,data,expected=200){
    const result=await context.request.post(url,{data,maxRedirects:0,timeout:75000,headers:{Connection:'close'}});
    assert.equal(result.status(),expected,url);
    return await result.json();
  }
  async function buy(r,amount){
    const order=await post('/api/payment/prepare',{...buyer,reportId:r.reportId,t:r.token});
    assert.equal(order.amount,amount);
    const confirmation=await post('/api/payment/mock-confirm',{paymentId:order.paymentId});
    assert(confirmation.ok);
  }
  try {
    const r=await post('/api/report',owner);
    // 결제 성공 표시로 돌아와도 서버 확인 전에는 주문 버튼을 제시하지 않는다.
    await page.goto(reportUrl(r),{waitUntil:'domcontentloaded'});
    const status=page.locator('#purchase-status');
    await status.getByRole('button',{name:'결제 상태 다시 확인'}).waitFor();
    await page.waitForTimeout(250);
    assert.equal(await page.locator('.paid-book,.prp-open,button.paygo').count(),0);
    await buy(r,4900);
    await status.getByRole('button',{name:'결제 상태 다시 확인'}).click();
    await page.waitForSelector('.paid-book');
    assert.equal(new URL(page.url()).searchParams.has('paid'),false);
    assert.equal(new URL(page.url()).searchParams.has('t'),blocked);
    const tags=page.locator('script[src*="googletagmanager.com/gtm.js"],script[src="/_vercel/insights/script.js"]');
    assert.equal(await tags.count(),blocked?0:2);
    const download=page.waitForEvent('download');
    await page.click('.bk-top .bk-download');
    const pdf=await download;
    assert.equal(await pdf.failure(),null);
    assert.match(pdf.suggestedFilename(),/대표사주10년-상세|daepyo-paid/);
    const output=await readFile(await pdf.path());
    assert.equal(output.subarray(0,5).toString(),'%PDF-');
    assert(output.length>20000 && output.subarray(-32).toString().includes('%%EOF'));
    assert.equal(await page.locator('#book-review').count(),0,'구매 직후에는 요청하지 않음');
    let bodyPages=0;
    for(let i=0;i<16 && bodyPages<2;i++){
      await page.getByRole('button',{name:'다음 쪽 ›',exact:true}).click();
      if(await page.locator('#rep .bk-chapter:visible').count())bodyPages++;
    }
    assert.equal(bodyPages,2);
    await page.waitForSelector('#book-review',{state:'attached'});
    await page.getByRole('button',{name:'저장·부록',exact:true}).click();
    assert.equal(await page.locator('.bk-feedback > summary:visible').count(),1);
    assert.equal(await page.getByRole('button',{name:'구매 후기 남기기',exact:true}).count(),0);
    await page.click('.bk-feedback > summary');
    assert.equal(await page.locator('#book-review [name=nickname]').getAttribute('required'),null);
    assert.equal(await page.locator('#book-review [name=rating]:checked').count(),0);
    assert.equal(await page.inputValue('.bk-feedback select[name=checkPurchase]'),'');
    assert.equal(await page.locator('.bk-feedback select option[value="publish:daepyo"]').count(),1);
    await page.click('.bk-feedback form details > summary');
    assert.equal(await page.locator('.bk-feedback select:visible').count(),7);
    for(const q of ['어떤 고민으로 구매하셨나요?','무료 풀이와 비교했을 때 어떤 점이 달랐나요?','가장 인상 깊었던 내용은 무엇인가요?',
      '사업을 돌아보는 데 도움이 된 부분이 있나요?','가격 대비 만족도는 어떠셨나요?']){
      assert((await page.innerText('.bk-feedback')).includes(q),q);
    }
    await page.selectOption('.bk-feedback [name=checkPurchase]','publish:daepyo');
    await page.selectOption('.bk-feedback [name=difference]','차이가 크지 않았어요');
    const choices=page.locator('.bk-feedback [name=publishAnswers]');
    assert.equal(await choices.isChecked(),false);
    await choices.check();
    assert.equal(await page.locator('.bk-feedback [name=publishCase]').count(),0);
    await page.selectOption('.bk-feedback [name=checkPurchase]','yes');
    assert.equal(await choices.count(),0);
    await page.selectOption('.bk-feedback [name=checkPurchase]','publish:daepyo');
    assert.equal(await choices.isChecked(),false);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.click('.bk-help summary');
    assert(await page.isVisible('.bk-help .bk-inline'));
    assert.equal(await page.locator('.bk-help form').getAttribute('target'),'_blank');
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForSelector('.paid-book');
    assert.match(await page.innerText('.bk-status'),/구매한 풀이/);
    const duplicate=await post('/api/report',{...owner,focusId:'card-contract'});
    const prevented=await post('/api/payment/prepare',{...buyer,reportId:duplicate.reportId,t:duplicate.token},409);
    assert.deepEqual(prevented,{error:'matching_purchase'});
    if(!blocked){
      await page.goto('/vault',{waitUntil:'domcontentloaded'});
      const saved=page.locator('.recent-book');
      await saved.waitFor();
      assert.match(await saved.innerText(),/대표 사주 10년/);
      assert.equal(await saved.getAttribute('href'),'/report/'+encodeURIComponent(r.reportId));
      await saved.click();
      await page.waitForSelector('.paid-book');
      assert.equal(await page.locator('.checkout-panel,.prp-open').count(),0);
      assert.equal(new URL(page.url()).searchParams.has('t'),false);
      await page.getByRole('button',{name:'‹ 이전 쪽',exact:true}).click();
      const progress=await page.innerText('.bk-turn [role=status]');
      await page.getByRole('button',{name:'구매 후기 남기기',exact:true}).click();
      await page.waitForSelector('#book-review[open] [name=nickname]');
      await page.goto('/vault',{waitUntil:'domcontentloaded'});
      const feedback=page.locator('.recent-book + .shelf-review');
      await feedback.waitFor();
      assert((await saved.innerText()).includes(progress),'재열람 후기 버튼은 읽던 쪽을 유지해야 함');
      assert.equal(await feedback.getAttribute('href'),'/report/'+encodeURIComponent(r.reportId)+'#book-review');
      await feedback.click();
      await page.waitForSelector('#book-review[open] [name=nickname]');
      assert.equal(await page.inputValue('#book-review [name=checkPurchase]'),'');
      assert.equal(new URL(page.url()).searchParams.has('t'),false);
      await page.waitForURL(url=>!url.hash);
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForSelector('.bk-turn [role=status]');
      assert.equal(await page.innerText('.bk-turn [role=status]'),progress,'후기 링크가 읽던 위치를 바꾸지 않아야 함');
      // 텍스트를 생성하거나 전송하지 않고, 다른 기기에서 작성했다는 상태 응답만 대체한다.
      reviewed=true;
      for(const path of ['/report/'+encodeURIComponent(r.reportId),'/vault']){
        const checked=page.waitForResponse(res=>new URL(res.url()).pathname==='/api/review/status' && res.ok());
        await page.goto(path,{waitUntil:'domcontentloaded'});
        await checked;
        await page.waitForSelector(path==='/vault'?'.recent-book':'.bk-turn [role=status]');
        assert.equal(await page.locator('#book-review,.shelf-review').count(),0);
        assert.equal(await page.getByRole('button',{name:'구매 후기 남기기',exact:true}).count(),0);
      }
      reviewed=false;
      const comparison=await post('/api/report',{...person,cat:'gunghap',partner:'1971-02-11'});
      await buy(comparison,990);
      fail=true;
      await page.goto(reportUrl(comparison),{waitUntil:'domcontentloaded'});
      await page.getByText(/중복 결제/).first().waitFor();
      assert.equal(await page.locator('.prp-open,.paygo,.paid-book').count(),0);
      assert.equal(await tags.count(),0,'주소에 열람 키가 있는 동안 측정 대기');
      fail=false;
      await page.getByRole('button',{name:'결제 상태 다시 확인'}).click();
      await page.waitForSelector('.paid-book');
      assert.equal(await tags.count(),2,'열람 키를 지운 후 측정 시작');
      const year=page.locator('.ybchip').nth(3);
      const target=Number(await year.innerText());
      assert(target>2000);
      fail=true;
      await year.click();
      await page.waitForSelector('.yearbar [role=alert]');
      assert.equal(await year.getAttribute('aria-pressed'),'false');
      fail=false;
      await year.click();
      await page.waitForSelector('.ybchip:nth-child(4)[aria-pressed=true]');
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForSelector('.paid-book .ybchip:nth-child(4)[aria-pressed=true]');
      assert.equal(await page.locator('.bk-top input[name=year]').inputValue(),String(target));
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    // 복구 결과에서 다시 열 때도 같은 원칙을 적용한다. 가상 응답으로 연락처 검색 한도와 분리한다.
    await page.route('**/api/report/find',route=>route.fulfill({json:{
      reports:[{id:r.reportId,item:'대표 사주',token:r.token,paidAt:null}],pass:false,
    }}));
    await page.goto('/find',{waitUntil:'networkidle'});
    await page.fill('#fd-name',buyer.buyerName);
    await page.fill('#fd-phone',buyer.buyerPhone);
    await page.click('.fd-form button[type=submit]');
    const found=page.locator('.fd-list a').first();
    await found.or(page.locator('.fd-form .errbox')).first().waitFor();
    assert.deepEqual(await page.locator('.fd-form .errbox').allTextContents(),[]);
    assert.equal(new URL(await found.getAttribute('href'),base).searchParams.has('t'),blocked);
    const recovered=page.waitForResponse(res=>new URL(res.url()).pathname==='/api/report/get' && res.ok());
    await found.click();
    const response=await recovered;
    assert.equal((await response.json()).level,2);
    await page.waitForSelector('.paid-book');
    assert.equal(new URL(page.url()).searchParams.has('t'),blocked);
    assert.equal(await tags.count(),blocked?0:2);
    assert.deepEqual(errors,[]);
    await page.goto('/refund',{waitUntil:'domcontentloaded'});
    await page.locator('.support-actions a[href="/contact?topic=refund#write"]').click();
    await page.waitForSelector('input[name=support-topic][value=refund]:checked');
    assert.match(await page.inputValue('#support-body'),/열람 여부/);
    const contact=new URL(await page.locator('#write .ct-go').getAttribute('href'));
    assert.equal(contact.protocol,'mailto:');
    assert.match(contact.searchParams.get('subject'),/환불/);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log('복귀·구매 중복·PDF·선택 후기·환불 문의 검증 통과',width,blocked?'저장 차단':'보관함 재열람 및 조회 실패 복구');
  } finally {await context.close();}
}
try{await run(390,false);await run(320,true);await run(1366,false);} finally{await browser.close();}
