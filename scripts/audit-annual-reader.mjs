// 로컬 서버에서 computeReport(input,2)의 2027년 신년운세 JSON으로만 열람 동작을 검사한다.
// CHROMIUM_PATH=/usr/bin/chromium node scripts/audit-annual-reader.mjs http://127.0.0.1:3000 ./annual.json
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=new URL(process.argv[2]);
assert(base.protocol==='http:' && ['127.0.0.1','localhost'].includes(base.hostname));
const sample=JSON.parse(readFileSync(process.argv[3],'utf8'));
assert(sample.sections?.some(s=>s.mk==='丁結' && s.html),'결제 후 신년운세 원문이 필요합니다.');
const reportId='annual-reader-local';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try{
  for(const [width,height,blocked] of [[390,844,false],[320,540,true],[1280,800,false]]){
    const ctx=await browser.newContext({locale:'ko-KR',viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
    if(blocked)await ctx.addInitScript(()=>{
      for(const key of ['localStorage','sessionStorage']){
        Object.defineProperty(window,key,{get(){throw new DOMException('blocked','SecurityError');}});
      }
    });
    await ctx.route('**/*',route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.origin!==base.origin || req.method()!=='GET')return route.abort();
      if(url.pathname==='/api/report/get')return route.fulfill({json:{...sample,cat:'newyear',reportId,level:2,unlocked:true,mine:true,admin:false}});
      if(url.pathname.startsWith('/api/'))return route.abort();
      return route.continue();
    });
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(30000);
    const url=new URL('/report/'+reportId,base).href;
    await p.goto(url,{waitUntil:'domcontentloaded'});
    const menu=p.locator('.yr-index'),size=p.locator('.yr-size'),dialog=p.locator('.yr-contents');
    await menu.waitFor();
    const featured=p.locator('.yr-jump');
    const label=await featured.innerText();
    const picked=label.match(/^(\d+월)/)?.[1];
    assert(picked);
    await featured.click();
    assert((await p.evaluate(()=>document.activeElement.textContent)).startsWith(picked+' · '));
    if(label.includes('신자진'))assert((await p.evaluate(()=>document.activeElement.parentElement.innerText)).includes('신자진'));
    await p.evaluate(()=>document.fonts.ready);
    assert.equal(await p.locator('.bk-chapter').count(),7);
    assert.equal(await p.locator('.bk-chapter button,.bk-menu,.checkout-panel,.yr-contents a').count(),0);
    await menu.click();
    assert.equal(await dialog.locator('.yr-months button').count(),12);
    assert(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    await p.keyboard.press('Escape');
    assert(await menu.evaluate(el=>el===document.activeElement));
    async function jump(name){
      await menu.click();
      await dialog.getByRole('button',{name,exact:true}).click();
      await dialog.waitFor({state:'hidden'});
      const heading=await p.evaluate(()=>{
        const active=document.activeElement,rect=active.getBoundingClientRect();
        const bar=document.querySelector('.yr-tools').getBoundingClientRect();
        return ['H2','H3','SUMMARY'].includes(active.tagName) && rect.top>=bar.bottom && rect.bottom<=innerHeight && active.textContent;
      });
      assert(heading && heading.includes(name),String(name)+' 이동 실패');
      assert.equal(p.url(),url);
    }
    for(const m of width===390?[1,2,3,4,5,6,7,8,9,10,11,12]:[2,5,12])await jump(m+'월');
    const sampleText=p.locator('.bk-original p').first();
    const font=()=>sampleText.evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
    const before=await font();
    await size.click();
    assert((await font())>before);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const cases=await p.locator('[data-year-topics] h3').allTextContents();
    const decisions=cases.filter(s=>/^(계약운|금전운|동업운|사업운) · /.test(s));
    assert.equal(decisions.length,4);
    for(const title of ['새 거래','기존 거래와 재계약','계약서에 서명하기 전','수금과 잔금',...decisions,'내 사주 원국'])await jump(title);
    await menu.click();
    await dialog.getByRole('button',{name:'첫 화면과 PDF 다운로드'}).click();
    assert(await p.evaluate(()=>window.scrollY<2));
    assert(await p.locator('#bk-chart').evaluate(el=>el.open));
    await jump('8월');
    await p.waitForFunction(()=>document.querySelector('.yr-tools>span').textContent==='8월');
    await p.reload({waitUntil:'domcontentloaded'});
    await menu.waitFor();
    const resume=p.locator('.bk-resume');
    if(blocked){
      assert.equal(await resume.count(),0);
      assert.equal(await size.getAttribute('aria-pressed'),'false');
      await p.addStyleTag({content:'html{font-size:20px!important}'});
      await jump('11월');
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }else{
      await resume.waitFor();
      assert.match(await resume.innerText(),/8월/);
      assert.equal(await size.getAttribute('aria-pressed'),'true');
      await resume.click();
      assert(await p.evaluate(()=>document.activeElement.textContent.startsWith('8월 · ')));
    }
    assert.deepEqual(errors,[]);
    console.log(width,'월·주제 이동, 큰 글씨, '+(blocked?'저장 차단':'이어 읽기')+' 통과');
    await ctx.close();
  }
}finally{await browser.close();}
