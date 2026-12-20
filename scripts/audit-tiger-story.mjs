// 로컬 화면에서 일곱 고민을 직접 넘기고 주소별로 같은 무료 풀이가 열리는지 검사한다.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:3000');
assert(['localhost','127.0.0.1'].includes(url.hostname));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const topics=['intro','contracts','income','expand','trust','relief','continue','start'];
const errors=[];
try {
  const context=await browser.newContext({locale:'ko-KR',hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block'});
  const p=await context.newPage();
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url.origin+'/')?r.continue():r.abort());
  const stage=p.locator('.ts-stage');
  await p.goto(url.href,{waitUntil:'networkidle'});
  await p.locator('.ts-stage[data-topic="contracts"]').waitFor();
  await p.locator('.ts-play').click();
  assert.equal(await stage.getAttribute('data-motion'),'off');
  const client=await context.newCDPSession(p);
  for (const [type,points] of [['touchStart',[{x:302,y:215}]],['touchMove',[{x:94,y:217}]],['touchEnd',[]]]){
    await client.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  }
  await p.locator('.ts-stage[data-topic="income"]').waitFor();
  await p.locator('.ts-read').click();
  const prompt=await p.locator('dialog[open] .concern-prompt').innerText();
  assert.match(prompt,/돈|매출|수입/);
  await p.keyboard.press('Escape');
  await p.locator('.ts-step').first().press('ArrowLeft');
  assert.equal(await stage.getAttribute('data-topic'),'contracts');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.locator('.ts-play').waitFor({state:'detached'});
  await p.locator('.ts-step').first().click();
  for (const [width,height] of [[320,480],[360,640],[390,844],[540,704],[540,736],[650,755],[550,610],[620,640],[768,1024],[1280,850]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>document.fonts.ready);
    const size=await stage.evaluate(el=>el.offsetHeight);
    for(const topic of topics){
      assert.equal(await stage.getAttribute('data-topic'),topic);
      const issue=await stage.evaluate(async(el)=>{
        const img=el.querySelector('img');
        await img.decode();
        const box=img.getBoundingClientRect();
        if(Math.abs(box.width/box.height*img.naturalHeight/img.naturalWidth-1)>.015)return '그림 비율';
        if(document.documentElement.scrollWidth>innerWidth)return '가로 넘침';
        const btn=el.querySelector('.ts-read');
        if(btn&&btn.getBoundingClientRect().bottom>el.querySelector('.ts-step').getBoundingClientRect().top+1)return '버튼 겹침';
        if(el.getAnimations({subtree:true}).length)return '동작 줄이기';
        return null;
      });
      assert.equal(issue,null,width+' '+topic+' '+issue);
      assert.equal(await stage.evaluate(el=>el.offsetHeight),size,width+' '+topic+' 높이');
      await p.locator('.ts-step').last().click();
    }
    const year=p.locator('a[href="/fortune/2027"]:is(.h6-year-front,.h6-year-top):visible');
    assert.equal(await year.count(),1);
    const rect=await year.boundingBox();
    assert(rect.y>=0&&rect.y+rect.height<=height,width+' 신년운세 첫 화면');
    const clear=await p.locator('.concern-list button').first().evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.bottom-5));
    });
    assert(clear,width+' 첫 고민 선택 가림');
    console.log(width,'8장 통과');
  }
  await p.setViewportSize({width:390,height:844});
  for(const topic of topics.slice(1)){
    const res=await p.goto(new URL('landing/'+topic,url).href,{waitUntil:'networkidle'});
    assert.equal(res.status(),200);
    assert.equal(await stage.getAttribute('data-topic'),topic);
    await p.locator('.ts-offer [data-concern="'+topic+'"]').click();
    assert.equal(await p.locator('dialog[open] .concern-prompt').innerText(),await p.locator('.ts-offer h2').innerText());
    await p.keyboard.press('Escape');
    console.log(topic,'랜딩 통과');
  }
  await p.goto(new URL('column',url).href,{waitUntil:'networkidle'});
  await p.locator('#column-query').fill('무토');
  await p.locator('a[href="/column/2027-muto-daepyo"]').click();
  await p.locator('.colbody h1').waitFor();
  assert.match(await p.locator('.prose p').first().innerText(),/정산표/);
  assert.equal(await p.locator('a.fullcta').getAttribute('href'),'/landing/income');
  await p.evaluate(()=>{Object.defineProperty(navigator,'share',{value:async info=>{window.shared=info;}});});
  await p.locator('.col-share button').click();
  const share=await p.evaluate(()=>window.shared);
  assert.equal(share.url,p.url());
  assert.equal(share.title,await p.locator('.colbody h1').innerText());
  await p.goto(new URL('fortune/2027',url).href,{waitUntil:'networkidle'});
  assert.equal(await p.locator('.ft-year').count(),10);
  const post=[];
  p.on('request',r=>{if(r.method()==='POST')post.push(r.url());});
  for(const [label,value] of [['연도','1993'],['월','9'],['일','24']]) {
    await p.locator('select[aria-label="'+label+'"]').selectOption(value);
  }
  await p.locator('.ny-options summary').click();
  await p.locator('.ny-options input').fill('09:20');
  await p.locator('.ny-options select').selectOption({label:'안양'});
  await p.locator('.ny-options button').nth(1).click();
  await p.locator('.ft-go').click();
  await p.locator('.ny-months').waitFor();
  assert.equal(await p.locator('.ny-months li').count(),12);
  assert.match(await p.locator('.ny-compare').innerText(),/정인 · 겁재/);
  assert.deepEqual(await p.locator('.ny-focus a').evaluateAll(a=>a.map(x=>x.hash)),['#ny-month-10','#ny-month-3','#ny-month-5']);
  assert(await p.locator('.ny-months').evaluate(el=>el.getBoundingClientRect().bottom < document.querySelector('.ro-box').getBoundingClientRect().top));
  await p.locator('#reading-offer .ro-go').click();
  const bill=await p.locator('.checkout-panel').innerText();
  for(const info of ['9,900','2027','남성','09:20','안양'])assert(bill.includes(info),info+' 누락');
  await p.locator('.order-subject button').click();
  assert.equal(await p.locator('.ny-options input').inputValue(),'09:20');
  assert(post.every(link=>!link.includes('/api/report')));
  console.log('신년운세 월별 풀이, 선택 정보와 결제 전 확인 통과');
  assert.deepEqual(errors,[]);
  console.log('칼럼과 무료 풀이 연결 통과');
} finally {
  await browser.close();
}
