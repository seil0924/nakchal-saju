// 명당 150곳의 실제 상세 화면에서 여덟 가지 소원을 바꿔 본다. 입력은 예시 생일 한 번뿐이다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=process.argv.includes('--live')?'https://nakchalsaju.com':'http://127.0.0.1:3158';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
  const page=await browser.newPage({viewport:{width:320,height:780},locale:'ko-KR',
    timezoneId:'Asia/Seoul',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('nv:skip','1'));
  await page.route('**/*',route=>{
    const req=route.request(),url=req.url();
    if(url.includes('1977-01-01')||url.includes('19770101')||url.includes('/api/payment/'))errors.push('unexpected URL');
    if(!url.startsWith(base+'/'))return route.abort();
    if(!['GET','HEAD'].includes(req.method())&&url!==base+'/api/myeongdang/top')return route.abort();
    return route.continue();
  });
  await page.goto(base+'/myeongdang#spot='+encodeURIComponent('서울숲'));
  const detail=page.locator('.md-dialog[open]');
  const choice=detail.locator('.md-mywish select');
  await choice.selectOption({label:'가족운'});
  assert.equal(await detail.locator('.md-when').count(),0);
  await detail.locator('.md-prompt button').click();
  await page.fill('#md-birth:enabled','19770101');
  await page.click('.md-start .md-primary');
  await detail.locator('.md-when').waitFor();
  assert.equal(await detail.locator('#md-name').innerText(),'서울숲');
  assert.equal(await choice.inputValue(),'가족운');
  await choice.selectOption({label:'마음 정리'});
  await detail.getByText('이곳 주변 보기',{exact:true}).click();
  await page.waitForSelector('.md-frame .md-row');
  const names=await page.locator('.md-position optgroup option').evaluateAll(items=>items.map(i=>i.value));
  assert.equal(new Set(names).size,150);
  await page.click('.md-frame .md-row');
  assert.equal(await choice.inputValue(),'마음정리');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'내 명당 찾기',exact:true}).click();
  await page.waitForSelector('.md-letter');
  const stats=await page.evaluate(async names=>{
    const delay=()=>new Promise(resolve=>setTimeout(resolve,8));
    const dates=new Set(),dateText=new Set();
    const all=new Set(),land=new Set(),rituals=new Set(),reasons=new Set(),lines=new Set(),vows=new Set(),prompts=new Set(),actions=new Set();
    for(const name of names){
      location.hash='spot='+encodeURIComponent(name);
      for(let waited=0;document.querySelector('dialog[open] #md-name')?.textContent!==name;waited++){
        if(waited>300)throw Error(name+' 상세 누락');
        await delay();
      }
      const root=document.querySelector('dialog[open]');
      const select=root.querySelector('.md-mywish select');
      const byWish=new Set();
      const readings=new Set(),prayers=new Set(),questions=new Set();
      if(select.options.length!==8||root.querySelectorAll('.md-when time').length!==3)throw Error(name+' 소원 또는 날짜 누락');
      land.add(root.querySelector('.md-story>h3 + p').textContent);
      for(const item of select.options){
        select.value=item.value;
        select.dispatchEvent(new Event('change',{bubbles:true}));
        await Promise.resolve();
        if(!root.querySelector('.md-picked small').textContent.includes(item.text))throw Error(name+' 소원 전환 오류');
        const cards=[...root.querySelectorAll('.md-when .md-short-dates li')];
        if(cards.length!==3||cards.some(card=>['time','.md-day-theme','.md-day-reason','.md-day-scene','.md-day-prompt']
          .some(q=>!card.querySelector(q)?.textContent.trim())||/undefined|NaN|대표님|입찰|사업운|낙찰운/.test(card.innerText)))throw Error(name+' 방문일 풀이 오류');
        const ymd=cards.map(card=>card.querySelector('time').dateTime).join();
        byWish.add(ymd);
        dates.add(ymd);
        dateText.add(cards.map(card=>card.querySelector('.md-day-reading').innerText).join());
        const text=root.querySelector('.md-story').innerText;
        if(/대표님|사업운|낙찰운|입찰|발주처|거래처|undefined|null|NaN/.test(text))throw Error(name+' 문구 오류');
        if(root.scrollWidth>root.clientWidth+1)throw Error(name+' 가로 넘침');
        readings.add(root.querySelector('.md-reading-copy').innerText);
        prayers.add(root.querySelector('blockquote').innerText);
        questions.add(root.querySelector('.md-wish-question').innerText);
        const read=selector=>root.querySelector(selector).textContent.replaceAll(name,'').trim();
        rituals.add(read('.md-ritual'));
        reasons.add(read('.md-local-why'));
        lines.add(read('blockquote').split('\n')[0]);
        vows.add(read('blockquote').split('\n')[1]);
        prompts.add(read('.md-wish-question'));
        actions.add(read('.md-afterword'));
        all.add(text);
      }
      if(byWish.size<2)throw Error(name+' 소원에 따른 날짜 변화 없음');
      if(readings.size!==8||prayers.size!==8||questions.size!==8)throw Error(name+' 소원별 중복');
    }
    return {dateCount:dates.size,dateReadings:dateText.size,places:land.size,variants:all.size,rituals:rituals.size,reasons:reasons.size,lines:lines.size,vows:vows.size,prompts:prompts.size,actions:actions.size};
  },names);
  assert(stats.dateCount>1);
  assert.deepEqual(stats,{dateCount:stats.dateCount,dateReadings:1200,places:150,variants:1200,rituals:150,reasons:1200,lines:1200,vows:1200,prompts:1200,actions:1200});
  assert.deepEqual(errors,[]);
  console.log('PASS detail',stats);
}finally{await browser.close()}
