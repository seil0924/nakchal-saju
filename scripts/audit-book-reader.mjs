// 격리된 로컬 서버에서 computeReport(input,2)의 상품별 JSON을 열어 탐색을 검사한다.
// CHROMIUM_PATH=/usr/bin/chromium node scripts/audit-book-reader.mjs http://127.0.0.1:3096 <결과 폴더>
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=new URL(process.argv[2]);
assert(base.protocol==='http:' && ['127.0.0.1','localhost'].includes(base.hostname));
const products=['balju','gunghap','daeun','sajeong','ijeon','bigyo','daepyo','strategy','annual','duo','decade','calendar','calendar_year'];
// --preview 모드는 같은 폴더에 computeReport(input,0)을 <상품>-free.json으로 준비한다.
const preview=process.argv.includes('--preview');
const prices={daepyo:3900,duo:3900,decade:5900,annual:9900,strategy:14900,newyear:9900};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try {
 for(const [width,height,blocked] of [[390,844,false],[320,560,true],[1280,800,false]]){
   const ctx=await browser.newContext({locale:'ko-KR',viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
   if(blocked)await ctx.addInitScript(()=>{
     for(const key of ['localStorage','sessionStorage']){
       Object.defineProperty(window,key,{get(){throw new DOMException('blocked','SecurityError');}});
     }
   });
   const page=await ctx.newPage(),errors=[];
   page.setDefaultTimeout(60000);
   page.on('pageerror',e=>errors.push(e.message));
   let fixture;
   await ctx.route('**/*',route=>{
     const req=route.request(),url=new URL(req.url());
     if(url.origin===base.origin && url.pathname==='/api/payment/strategy-quote' && req.method()==='POST')
       return route.fulfill({json:{price:prices.strategy,credit:0,parts:[]}});
     if(url.origin!==base.origin||req.method()!=='GET')return route.abort();
     if(url.pathname==='/api/report/get')return route.fulfill({json:fixture});
     if(url.pathname.startsWith('/api/'))return route.abort();
     return route.continue();
   });
   for(const cat of preview ? [...products,'newyear'] : products){
     const reportId='book-local-'+cat;
     const url=new URL('/report/'+reportId,base).href;
     const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'가로 넘침');
     if(preview){
       const free=JSON.parse(readFileSync(join(process.argv[3],cat+'-free.json'),'utf8'));
       assert.equal(free.level,0);
       fixture={...free,cat,reportId,unlocked:false,mine:true,admin:false};
       await page.goto(url,{waitUntil:'domcontentloaded'});
       const offer=page.locator('#paid-reading-preview');
       const button=offer.locator('.prp-open');
       await button.waitFor();
       await page.evaluate(()=>document.fonts.ready);
       await fit();
       assert.equal(await offer.count(),1);
       assert.equal(await offer.locator('.free-stop').count(),1);
       assert.equal(await offer.locator('[data-personal-questions] li').count(),3,cat+' 질문 세 개');
       if(!['daepyo','sajeong','newyear'].includes(cat)){
         assert.equal(await offer.locator('[data-personal-example]').count(),1,cat+' 개인별 예시 누락');
       }
       const price=(prices[cat]??990).toLocaleString('ko-KR')+'원';
       assert.equal(await offer.locator('.unlock-heading strong').innerText(),price);
       assert.equal((await button.innerText()).split(' ')[0],price);
       await button.click();
       const panel=page.locator('.checkout-panel');
       await panel.waitFor();
       await panel.locator('.paygo').waitFor();
       assert((await panel.innerText()).includes(price));
       await fit();
       assert.deepEqual(errors,[]);
       console.log(width,cat,price,'무료 예시·주문 확인 통과');
       continue;
     }
     const sample=JSON.parse(readFileSync(join(process.argv[3],cat+'.json'),'utf8'));
     assert.equal(sample.level,2);
     if(cat==='balju')assert(sample.sections.some(s=>s.mk==='處' && s.html && !s.html.includes('baljulock')));
     else assert(sample.sections.some(s=>s.html && !s.free));
     fixture={...sample,cat,reportId,level:2,unlocked:true,mine:true,admin:false};
     const index=page.locator('.bk-menu>summary'),nav=page.locator('.bk-menu nav');
     const size=page.locator('.br-size'),resume=page.locator('.bk-resume');
     try{
       await page.goto(url,{waitUntil:'domcontentloaded'});
       await index.waitFor();
       await page.evaluate(()=>document.fonts.ready);
       await fit();
       assert.equal(await page.locator('.bk-menu,.yr-tools,.checkout-panel,.chapter-locked').count(),1);
       assert.equal(await page.locator('.bk-intro .iv-status-line,.bk-top .bk-download,.bk-save .bk-download').count(),3);
       await index.click();
       await nav.locator('[data-place-key="0"]').waitFor();
       assert.equal(await nav.locator('a').count(),0);
       assert.equal(await nav.locator('[data-place-key]:not([data-place-key*="."])').count(),await page.locator('#rep>.bk-chapter').count());
       assert(await nav.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
       await fit();
       await page.keyboard.press('Escape');
       assert(await index.evaluate(e=>e===document.activeElement));
       const paragraph=page.locator('.bk-chapter p').first();
       const font=()=>paragraph.evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
       if(await size.getAttribute('aria-pressed')==='true')await size.click();
       const bridge=page.locator('.bk-original .gbridge').first();
       const before=await font();
       const initialBridge=await bridge.count()?await bridge.evaluate(e=>parseFloat(getComputedStyle(e).fontSize)):0;
       await size.click();
       assert(await font()>before);
       if(initialBridge)assert(await bridge.evaluate(e=>parseFloat(getComputedStyle(e).fontSize))>initialBridge);
       await fit();
       assert(await page.locator('.yearbar .ybchip').evaluateAll(buttons=>buttons.every(button=>{
         const range=document.createRange();
         range.selectNodeContents(button.firstChild);
         return range.getClientRects().length===1 && button.scrollWidth<=button.clientWidth+1;
       })),'연도 선택 글자 잘림');
       async function visit(selector,shortcut){
         await index.click();
         if(shortcut)await page.locator('.br-shortcuts').getByRole('button',{name:shortcut,exact:true}).click();
         const button=nav.locator(selector).first();
         const title=(await button.textContent()).replace(/^\d+장/,'').trim();
         await button.click();
         await nav.waitFor({state:'hidden'});
         assert.equal(page.url(),url);
         const target=await page.evaluate(()=>{
           const node=document.activeElement,r=node.getBoundingClientRect();
           const bar=document.querySelector('.br-tools').getBoundingClientRect();
           return {name:node.textContent,top:r.top,bar:bar.bottom};
         });
         assert(target.name.replace(/\s/g,'').includes(title.replace(/\s/g,'')) && target.top>=target.bar-1 && target.top<height,JSON.stringify({...target,title}));
         return title;
       }
       await visit('[data-place-key="0"]','본문');
       await visit('[data-place-key^="e."]:last-child','부록');
       assert(await page.locator('.bk-extra details[open]').count()>0);
       await index.click();
       await nav.getByRole('button',{name:/첫 화면/}).click();
       assert(await page.evaluate(()=>scrollY<2));
       const topic='[data-place-key*="."]:not([data-place-key^="e."]):not([data-place-key^="q."]):not([data-place-key^="c."])';
       assert(await nav.locator(topic).count()>0,'소제목 없음');
       const label=await visit(topic,'소제목');
       await page.waitForFunction(()=>document.querySelector('.br-tools>span').textContent.endsWith('장'));
       if(width===390||cat==='daepyo'){
         await page.reload({waitUntil:'domcontentloaded'});
         await index.waitFor();
         if(!blocked){
           await resume.waitFor();
           assert((await resume.textContent()).includes(label));
           assert.equal(await size.getAttribute('aria-pressed'),'true');
           await resume.click();
           assert(await page.evaluate(text=>document.activeElement.textContent.replace(/\s/g,'').includes(text.replace(/\s/g,'')),label));
         }else{
           assert.equal(await resume.count(),0);
           assert.equal(await size.getAttribute('aria-pressed'),'false');
           await page.addStyleTag({content:'html{font-size:20px!important}'});
           await visit(topic,'소제목');
           await fit();
         }
       }
       assert.deepEqual(errors,[]);
       console.log(width,cat,'목차·부록·큰 글씨·본문 통과');
     }catch(e){
       console.error(width,cat,errors);
       throw e;
     }
   }
   await ctx.close();
 }
}finally{await browser.close();}
