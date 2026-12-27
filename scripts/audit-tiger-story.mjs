// 로컬 화면에서 기본 고민 네 가지와 추가 세 가지를 누르고 주소별로 같은 무료 풀이가 열리는지 검사한다.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:3000');
assert(['localhost','127.0.0.1'].includes(url.hostname));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const topics=['contracts','income','continue','trust','expand','relief','start'];
const errors=[];
try {
  const context=await browser.newContext({locale:'ko-KR',hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block'});
  const p=await context.newPage();
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url.origin+'/')?r.continue():r.abort());
  const stage=p.locator('.ts-stage');
  await p.goto(url.href,{waitUntil:'networkidle'});
  await p.emulateMedia({reducedMotion:'reduce'});
  const sizes=[[320,480],[320,640],[360,640],[390,844],[540,704],[540,736],[650,755],[550,610],[620,640],[768,1024],[900,735],[1280,850]];
  const choices=p.locator('.h6-picker [data-concern]:visible');
  const ids=()=>choices.evaluateAll(nodes=>nodes.map(n=>n.dataset.concern));
  for (const [width,height] of sizes){
    await p.setViewportSize({width,height});
    await p.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0);});
    assert.deepEqual(await ids(),topics.slice(0,4));
    const problem=await p.locator('.h6-door').evaluate(async el=>{
      const img=el.querySelector('img');
      await img.decode();
      const rect=img.getBoundingClientRect();
      if(rect.width<80 || rect.height<70 || getComputedStyle(img).objectFit!=='contain')return '호랑이 크기';
      if(document.documentElement.scrollWidth>innerWidth)return '가로 넘침';
      const first=el.querySelector('[data-concern]');
      const b=first.getBoundingClientRect();
      if(!first.contains(document.elementFromPoint(b.x+b.width/2,b.bottom-5)))return '첫 고민 가림';
      if(el.getAnimations({subtree:true}).length)return '동작 줄이기';
      const bar=document.querySelector('.btab').getBoundingClientRect();
      const spot=el.querySelector('a.spot-banner[href="/myeongdang"]');
      if(!spot || spot.offsetHeight<44)return '개운 명당 바로가기 없음';
      const box=spot.getBoundingClientRect();
      if(box.top<0 || box.bottom>(bar.top||innerHeight) || !spot.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))return '개운 명당 가림';
      const year=el.querySelector('a.h6-year-front[href="/fortune/2027"]');
      if(!year || year.offsetHeight<44)return '신년운세 없음';
      if(innerHeight>=640 && year.getBoundingClientRect().bottom>(bar.top || innerHeight)+1)return '신년운세 가림';
      return null;
    });
    assert.equal(problem,null,width+' '+problem);
  }
  await p.setViewportSize({width:390,height:844});
  await p.locator('.h6-more-choices').click();
  assert.deepEqual(await ids(),topics);
  const prompts={};
  for(const topic of topics){
    const choice=p.locator('.h6-picker [data-concern="'+topic+'"]');
    prompts[topic]=(await choice.innerText()).trim();
    await choice.click();
    assert.equal((await p.locator('dialog[open] .concern-prompt').innerText()).trim(),prompts[topic]);
    await p.keyboard.press('Escape');
  }
  await p.locator('.h6-more-choices').click();
  assert.deepEqual(await ids(),topics.slice(0,4));
  console.log('홈 4개 + 추가 3개 고민과 '+sizes.length+'개 화면 통과');
  await p.locator('.spot-banner').click();
  await p.waitForURL(new URL('myeongdang',url).href);
  await p.locator('.md-page .md-title h1').waitFor();
  await p.goto(new URL('more#free',url).href,{waitUntil:'networkidle'});
  await p.locator('#free[open]').waitFor();
  await p.locator('#free summary').click();
  assert.equal(await p.locator('.menu-pictures a').count(),6);
  for (const [width,height] of sizes){
    await p.setViewportSize({width,height});
    assert(await p.locator('.menu-content').evaluate(el=>el.offsetWidth>=300 && document.documentElement.scrollWidth<=innerWidth),width+' 메뉴 폭');
  }
  await p.setViewportSize({width:390,height:844});
  for(const id of ['contracts','income','continue','trust','start']){
    await p.locator('.menu-pictures a[href="/#ask-'+id+'"]').click();
    assert.equal((await p.locator('dialog[open] .concern-prompt').innerText()).trim(),prompts[id]);
    await p.keyboard.press('Escape');
    await p.locator('.btab a[href="/more"]').click();
  }
  console.log('전체 메뉴와 무료 입력 연결 통과');
  for(const topic of topics){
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
  const months=p.getByRole('group',{name:'2027년 개인 풀이'}).getByRole('button');
  assert.equal(await months.count(),12);
  for(const i of [1,2,3,12]){
    await months.nth(i-1).click();
    const sheet=p.locator('dialog[open]');
    assert((await sheet.innerText()).includes(i+'월 · '+(i<=2?'무료':'유료 목차')));
    await sheet.getByRole('button',{name:'닫기'}).click();
  }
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
