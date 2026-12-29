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
    await page.addInitScript(()=>{
      localStorage.setItem('nv:skip','1');
      window.geoAttempts=0;
      if(navigator.geolocation){
        const get=navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
        navigator.geolocation.getCurrentPosition=(...args)=>{window.geoAttempts++;return get(...args);};
      }
    });
    const errors=[];
    let tiles=0;
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.url().includes('tile.openstreetmap.org')&&r.ok())tiles++;});
    page.setDefaultTimeout(30000);
    await page.route('**/*',route=>{
      const r=route.request();
      if(r.url().includes('19800804')||r.url().includes('1980-08-04')||r.url().includes('37.544625')||r.url().includes('127.039844'))errors.push('sensitive URL');
      if(r.url().startsWith(base+'/api/payment/')){errors.push('payment');return route.abort();}
      if(live&&!['GET','HEAD'].includes(r.method())&&r.url()!==base+'/api/myeongdang/top')return route.abort();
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
      await page.waitForSelector('.md-wishes');
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('nakchal_birth_pass::guest')),null);
      await page.getByText('생년월일 수정',{exact:true}).click();
    }
    await page.waitForSelector('#md-birth:enabled');
    assert(await page.evaluate(()=>!document.featurePolicy||document.featurePolicy.allowsFeature('geolocation')));
    const shot=async id=>{
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' overflow');
      if(process.env.SPOT_SHOTS)await page.screenshot({path:process.env.SPOT_SHOTS+'/'+id+width+'.png'});
    };
    await page.evaluate(()=>scrollTo(0,0));
    await shot('entry');
    await page.fill('#md-birth','19800231');
    await page.click('.md-primary');
    await page.waitForSelector('.md-start [role=alert]');
    await page.fill('#md-birth','19800804');
    await page.click('.md-primary');
    await page.waitForSelector('.md-wishes');
    assert.equal(await page.locator('.md-wishes button').count(),8);
    await shot('wish');
    await page.click('.md-wishes button:has-text("기다리던 좋은 소식")');
    await page.waitForSelector('.md-recommend');
    assert.equal(await page.locator('.md-recommend').count(),2);
    assert.equal(await page.locator('.md-letter .md-pillars div').count(),4);
    assert.equal(await page.locator('.md-locked').count(),1);
    assert.equal(await page.locator('.md-jump,.md-localrows,.md-year').count(),0);
    assert.equal(await page.evaluate(()=>window.geoAttempts),0);
    const order=await page.evaluate(()=>['.md-letter','.md-dates','.md-first','.md-deck','.md-local'].map(sel=>document.querySelector(sel).getBoundingClientRect().top));
    assert(order.every((y,i)=>!i||y>order[i-1]));
    assert.match(await page.innerText('.md-dates'),/12일/);
    await page.locator('.md-recommend img').first().evaluate(img=>img.decode());
    await shot('report');
    await page.locator('.md-first').evaluate(el=>el.scrollIntoView());
    await shot('first');
    await page.click('.md-local .md-position button');
    assert.equal(await page.evaluate(()=>window.geoAttempts),1);
    if(!allowed){
      await page.getByText('현재 위치를 확인하지 못했어요.',{exact:false}).waitFor();
      await page.selectOption('.md-position select','서울숲');
    }
    await page.waitForSelector('.md-localrows .md-mini');
    assert.equal(await page.locator('.md-localrows .md-mini').count(),3);
    assert.doesNotMatch(await page.innerText('.md-local'),/계약·낙찰운/);
    assert(await page.locator('.md-local h2').isVisible());
    await page.click('.md-local button:has-text("소원 관계없이")');
    if(allowed)assert.match(await page.innerText('.md-localrows'),/100m 이내/);
    await page.click('.md-local .md-skip');
    await page.waitForSelector('.md-marker');
    await shot('near');
    const suggested=await page.locator('.md-recommend .md-date').first().innerText();
    await page.locator('.md-recommend').first().click();
    await page.waitForSelector('dialog[open]');
    assert.equal(await page.locator('.md-when time').count(),3);
    assert((await page.locator('.md-when time').first().innerText()).endsWith(suggested.replace('추천일 ','')));
    assert.equal(await page.locator('.md-when .md-day-reason').count(),3);
    await shot('detail');
    await page.check('.md-when input');
    for(const text of await page.locator('.md-when time').allInnerTexts())assert.match(text,/토|일/);
    await page.keyboard.press('Escape');
    await page.click('.md-nav button:has-text("전국 순위")');
    assert.match(await page.innerText('.md-browser h2'),/TOP 5/);
    assert.equal(await page.locator('.md-ranking .md-mini').count(),5);
    await page.selectOption('[aria-label="소원별 보기"]','계약·낙찰운');
    assert.match(await page.innerText('.md-browser h2'),/TOP 5/);
    assert.equal(await page.locator('.md-ranking .md-mini').count(),5);
    await shot('ranks');
    await page.selectOption('[aria-label="소원별 보기"]','');
    await page.selectOption('[aria-label="방문 지역"]','서울');
    assert.equal(await page.locator('.md-ranking .md-mini').count(),5);
    await page.click('.md-nav button:has-text("전국 지도")');
    await page.waitForSelector('.md-frame');
    await page.click('.md-options summary');
    await page.getByLabel('전설·유래가 있는 곳만 보기').check();
    assert.match(await page.innerText('.md-line span[aria-live]'),/20곳/);
    await page.getByLabel('전설·유래가 있는 곳만 보기').uncheck();
    await page.getByLabel('사찰·기도처만 보기').check();
    assert.match(await page.innerText('.md-line span[aria-live]'),/44곳/);
    await page.fill('input[type=search]','복돼지');
    await page.click('.md-frame .md-row');
    assert.match(await page.innerText('.md-story'),/극락전/);
    assert.match(await page.innerText('#md-name'),/불국사/);
    await page.click('.md-dialog button:has-text("이곳 주변")');
    await page.waitForSelector('.md-frame .md-row');
    assert(!(await page.innerText('.md-frame .md-row')).includes('불국사'));
    await page.getByText('전체 초기화',{exact:true}).click();
    await page.fill('.md-wrap input[type=search]','없는 명당이름');
    assert.equal(await page.locator('.md-frame').count(),0);
    await page.getByText('전체 초기화',{exact:true}).click();
    await page.selectOption('select[aria-label="방문 지역"]','서울');
    await page.click('.md-more');
    assert.equal(await page.locator('.md-ranking .md-mini').count(),16);
    await page.goto(base+'/myeongdang#spot='+encodeURIComponent('남해 보리암'));
    await page.waitForSelector('#md-name:has-text("남해 보리암")');
    assert.equal(decodeURIComponent(await page.getByText('이 명당 주소 복사',{exact:true}).getAttribute('href')),'#spot=남해 보리암');
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'loaded tiles',tiles);
    await context.close();
  }
}finally{await browser.close()}
