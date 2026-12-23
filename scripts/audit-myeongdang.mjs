// 화면 검사. --live는 운영 주소에서 조회만 허용한다. 실제 위치 대신 지정된 테스트 좌표만 사용한다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const live=process.argv.includes('--live');
const base=live?'https://nakchalsaju.com':'http://127.0.0.1:3158';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
  for(const width of [390,320,1400]){
    const allowed=width!==320;
    const context=await browser.newContext({locale:'ko-KR',timezoneId:'Asia/Seoul',viewport:{width,height:820},
      geolocation:{latitude:37.544625,longitude:127.039844},permissions:allowed?['geolocation']:[],serviceWorkers:'block'});
    const page=await context.newPage();
    const errors=[];
    let tiles=0;
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.url().includes('tile.openstreetmap.org')&&r.ok())tiles++;});
    page.setDefaultTimeout(30000);
    await page.route('**/*',route=>{
      const r=route.request();
      if(r.url().includes('19800804')||r.url().includes('1980-08-04')||r.url().includes('37.544625')||r.url().includes('127.039844'))errors.push('sensitive URL');
      if(r.url().startsWith(base+'/api/payment/')){errors.push('payment');return route.abort();}
      if(live&&!['GET','HEAD'].includes(r.method()))return route.abort();
      if(!r.url().startsWith(base+'/') && !(width===390 && r.url().startsWith('https://tile.openstreetmap.org/')))return route.abort();
      return route.continue();
    });
    if(width===390){
      await page.goto(base+'/');
      await page.click('.h6-cta[href="/myeongdang"]');
    }else if(width===320){
      await page.goto(base+'/more');
      await page.click('main a[href="/myeongdang"]');
    }else{
      await page.goto(base+'/myeongdang');
      await page.evaluate(()=>sessionStorage.setItem('nakchal_birth_pass::guest',JSON.stringify({birth:'1980-08-04',cal:'solar',leap:false})));
      await page.goto(base+'/myeongdang?bp=1');
      await page.waitForSelector('.md-when time');
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('nakchal_birth_pass::guest')),null);
      await page.getByText('다시 입력',{exact:true}).click();
    }
    await page.waitForURL(base+'/myeongdang*');
    assert(await page.evaluate(()=>!document.featurePolicy||document.featurePolicy.allowsFeature('geolocation')));
    await page.waitForSelector('.md-marker');
    if(process.env.SPOT_SHOTS)await page.screenshot({path:process.env.SPOT_SHOTS+'/landing'+width+'.png'});
    await page.getByLabel('전설·유래가 있는 곳만 보기').check();
    assert.match(await page.innerText('.md-line b[aria-live]'),/20곳/);
    await page.getByLabel('전설·유래가 있는 곳만 보기').uncheck();
    const clusters=page.locator('.md-group');
    await clusters.first().click();
    await page.click('.md-fit');
    await page.check('#spot-guide > label input');
    assert.match(await page.innerText('.md-line b[aria-live]'),/44곳/);
    await page.uncheck('#spot-guide > label input');
    await page.goto(base+'/myeongdang#spot='+encodeURIComponent('불국사'));
    await page.waitForSelector('.md-picked h3:has-text("불국사")');
    assert.equal(decodeURIComponent(await page.getByText('이 명당 주소 복사',{exact:true}).getAttribute('href')),'#spot=불국사');
    await page.click('.md-wishes button:has-text("재물운")');
    await page.fill('.md-wrap input[type=search]','복 돼지');
    assert.match(await page.innerText('.md-story'),/극락전/);
    assert.match(await page.innerText('.md-picked h3'),/불국사/);
    assert(await page.locator('.md-story > a[target="_blank"]').isVisible());
    await page.click('.md-wishes button:has-text("합격운")');
    await page.click('button:has-text("합격운에 맞는 전국 명당 보기")');
    await page.fill('.md-wrap input[type=search]','갓바위');
    assert.match(await page.innerText('.md-story'),/한 가지 소원/);
    await page.getByText('전체 초기화',{exact:true}).click();
    await page.fill('#md-birth','19800231');
    await page.click('.md-primary');
    assert(await page.isVisible('.md-box [role=alert]'));
    await page.fill('#md-birth','19800804');
    await page.click('.md-primary');
    await page.waitForSelector('.md-when time');
    assert.equal(await page.locator('.md-when time').count(),3);
    assert.equal(await page.locator('.md-counts button').count(),5);
    assert.match(await page.innerText('.md-symbol'),/내 사주에서/);
    assert((await page.innerText('.md-symbol b')).length>1);
    await page.check('.md-when input');
    for(const text of await page.locator('.md-when time').allInnerTexts())assert.match(text,/토|일/);
    await page.click('.md-tags button:first-child');
    await page.click('.md-location button');
    if(allowed){
      await page.getByText('현재 위치 기준',{exact:false}).waitFor();
      assert.match(await page.innerText('.md-picked h3'),/서울숲/);
      assert.match(await page.innerText('.md-picked h3'),/100m 이내/);
    }else await page.getByText('현재 위치를 확인하지 못했어요.',{exact:false}).waitFor();
    await page.selectOption('select[aria-label="방문 지역"]',{label:'부산'});
    await page.fill('.md-wrap input[type=search]','해동 용궁');
    assert.match(await page.innerText('.md-picked h3'),/해동용궁사/);
    assert.equal(await page.locator('.md-marker').count(),1);
    if(process.env.SPOT_SHOTS)await page.locator('.md-picked').screenshot({path:process.env.SPOT_SHOTS+'/story'+width+'.png'});
    await page.click('.md-links button');
    assert.match(await page.innerText('.md-picked h3'),/해동용궁사/);
    await page.locator('.md-list button').nth(1).click();
    const chosen=await page.innerText('.md-picked h3');
    assert(!chosen.includes('해동용궁사'));
    await page.locator('.md-marker[title="해동용궁사"]').click();
    assert.match(await page.innerText('.md-picked h3'),/해동용궁사/);
    await page.fill('.md-wrap input[type=search]','없는 명당이름');
    assert.equal(await page.locator('.md-picked').count(),0);
    await page.getByText('전체 초기화',{exact:true}).click();
    await page.selectOption('select[aria-label="방문 지역"]',{label:'서울'});
    await page.click('.md-more');
    assert.equal(await page.locator('.md-list button').count(),16);
    await page.evaluate(()=>document.querySelector('.md-frame').scrollIntoView({block:'start'}));
    if(process.env.SPOT_SHOTS)await page.screenshot({path:process.env.SPOT_SHOTS+'/map'+width+'.png'});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'loaded tiles',tiles);
    await context.close();
  }
}finally{await browser.close()}
