// 로컬 서버에서만 확인한다. 보관함 예시는 임시 브라우저에서만 사용한다.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=new URL(process.argv[2]||'http://127.0.0.1:3000');
assert(base.protocol==='http:'&&['localhost','127.0.0.1'].includes(base.hostname));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
  for(const width of [320,390,1280]){
    const context=await browser.newContext({viewport:{width,height:800},locale:'ko-KR',serviceWorkers:'block'});
    const errors=[];
    const page=await context.newPage();
    page.setDefaultTimeout(60000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==base.origin)return route.abort();
      if(url.pathname.startsWith('/api/'))return route.fulfill({json:{}});
      return route.continue();
    });
    if(width!==320)await page.addInitScript(()=>{
      localStorage.setItem('nakchal_vault_v1::guest',JSON.stringify([
        {id:'demo-solo',unlocked:true,when:1,cat:'strategy',label:'대표 세트 1인',solo:true,catalogVersion:2},
        {id:'free-demo',unlocked:false,when:1,cat:'calendar',label:'사업 택일 달력',catalogVersion:2},
      ]));
    });
    await page.goto(new URL('/pricing',base).href);
    await page.waitForSelector('#finder a');
    if(width!==320)await page.waitForSelector('#finder a[href="/report/demo-solo"]');
    assert.equal(await page.locator('#finder a[href="/report/demo-solo"]').count(),width===320?0:3);
    assert.equal(await page.locator('#finder a[href="/report/free-demo"]').count(),0);
    assert.equal(await page.locator('#finder .finder-options>div').count(),8);
    assert.equal(await page.locator('#compare tbody tr').count(),13);
    await page.click('a[href="#compare"]');
    await page.waitForURL('**/pricing#compare');
    const layout=await page.evaluate(()=>({
      overflow:document.documentElement.scrollWidth-innerWidth,
      clips:[...document.querySelectorAll('#finder a,#compare th,#compare td')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.textContent),
      small:[...document.querySelectorAll('#finder a,#compare td')].filter(el=>parseFloat(getComputedStyle(el).fontSize)<16).map(el=>el.textContent),
    }));
    assert(layout.overflow<=1);
    assert.deepEqual(layout.clips,[]);
    assert.deepEqual(layout.small,[]);
    await page.click('#compare a[href="#prices-deep"]');
    await page.waitForSelector('#prices-deep:not([hidden])');
    assert.match(await page.innerText('#prices-deep'),/9,900원[\s\S]*12,900원/);
    assert.deepEqual(errors,[]);
    console.log('pricing OK',width,'px',width===320?'new visitor':'existing solo set');
    await context.close();
  }
} finally {await browser.close();}
