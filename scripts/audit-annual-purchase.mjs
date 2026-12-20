// 실결제·DB 설정이 없는 로컬 개발 서버에서만 사용. 주문, 데모 승인, 보관함 복원, PDF까지 대조한다.
// CHROMIUM_PATH=/usr/bin/chromium node scripts/audit-annual-purchase.mjs http://127.0.0.1:3092
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';

const base=new URL(process.argv[2]);
assert(base.protocol==='http:'&&['localhost','127.0.0.1'].includes(base.hostname));
const check=await fetch(new URL('/api/payment/mock-confirm',base),{method:'POST',headers:{'content-type':'application/json'},body:'{}',redirect:'error'});
assert.equal(check.status,400,'결제 설정이 없는 별도 개발 서버가 필요합니다');
assert.equal((await check.json()).error,'order_not_found');
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
  for(const [width,birth,known] of [[390,'1993-09-24',true],[320,'1972-03-21',false],[1280,'1981-12-16',true]]){
    const ctx=await browser.newContext({locale:'ko-KR',timezoneId:'Asia/Seoul',viewport:{width,height:width===320?610:844},serviceWorkers:'block',reducedMotion:'reduce',acceptDownloads:true});
    const p=await ctx.newPage(),errors=[],orders=[],submitted=[],approvals=[];
    p.setDefaultTimeout(90000);
    p.on('pageerror',e=>errors.push(e.message));
    await ctx.route('**/*',async r=>{
      const req=r.request(),url=new URL(req.url());
      if(url.origin!==base.origin)return r.abort();
      if(url.pathname.includes('/payment/kcp')){errors.push('외부 카드사 경로');return r.abort();}
      if(url.href.includes(birth))errors.push('주소에 생일 노출');
      if(req.method()==='POST'){
        if(url.pathname==='/api/report')submitted.push(req.postDataJSON());
        if(url.pathname==='/api/payment/mock-confirm')approvals.push(url.pathname);
        if(url.pathname==='/api/payment/prepare'){
          const resp=await r.fetch({timeout:80000});
          const order=await resp.json();
          orders.push(order.amount);
          return r.fulfill({response:resp});
        }
      }
      return r.continue();
    });
    const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'가로 넘침');
    const download=async()=>{
      const start=p.waitForEvent('download');
      await p.click('.bk-save .bk-download');
      const file=await start;
      assert.equal(await file.failure(),null);
      const pdf=await readFile(await file.path());
      assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
      assert(pdf.length>100000);
      assert.equal((pdf.toString('latin1').match(/\(part-\d+\) \[\d+ 0 R \/XYZ/g)||[]).length,21);
    };
    try {
      await p.goto(new URL('/fortune/2027',base).href,{waitUntil:'networkidle'});
      for(const [i,x] of birth.split('-').entries()){
        await p.locator('select[aria-label="'+['연도','월','일'][i]+'"]').selectOption(String(Number(x)));
      }
      if(known){
        await p.locator('.ny-options summary').click();
        await p.locator('.ny-options input').fill('08:45');
        await p.locator('.ny-options select').selectOption({label:'서울'});
        await p.locator('.ny-options button').nth(width===390?1:2).click();
      }
      await p.click('.ft-go');
      await p.waitForSelector('#my-month-preview');
      const preview=await p.locator('#my-month-preview').innerText();
      const month=preview.match(/(\d+)월 \d+일/)?.[1];
      assert(month);
      await fit();
      assert.equal(await p.locator('.ny-months li').count(),12);
      await p.click('#reading-offer .ro-go');
      const panel=p.locator('.checkout-panel');
      await panel.waitFor();
      const text=await panel.innerText();
      assert(text.includes('9,900원') && text.includes('1~12월'));
      assert.equal(await panel.locator('input:checked').count(),0);
      assert.deepEqual([orders,approvals,submitted],[[],[],[]]);
      assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      console.log(width,'무료 12개월, 개인 예시와 주문 정보 확인');
      await p.fill('#by-name','시연'+Date.now().toString(36));
      await p.fill('#by-phone','01000000017');
      for(const input of await panel.locator('input[type=checkbox]').all())await input.check();
      await p.click('button.paygo');
      await p.waitForSelector('.paid-book');
      assert.deepEqual(orders,[9900]);
      assert.equal(approvals.length,1);
      assert.equal(submitted.length,1);
      assert.equal(submitted[0].cat,'newyear');
      assert.equal(submitted[0].birth,birth);
      assert.equal(submitted[0].time||null,known?'08:45':null);
      if(known)assert.equal(submitted[0].city,'서울');
      const original=await p.locator('.bk-original').allInnerTexts();
      assert.equal(original.length,7);
      if(!known)assert(original[1].includes('성별을 선택하지 않아') && !original.join('').includes('시지 '));
      if(width===390)assert(original[5].includes('신자진 수국')&&original[5].includes('자오충'));
      assert.equal(await p.locator('.checkout-panel,.bk-chapter .ro-go,.chapter-locked').count(),0);
      await p.click('.yr-jump');
      assert((await p.evaluate(()=>document.activeElement.textContent)).startsWith(month+'월 · '));
      await fit();
      await download();
      console.log(width,'모의 승인과 본문, PDF 확인');
      await p.goto(new URL('/vault',base).href);
      await p.waitForSelector('.li:has-text("결제 완료")');
      const owned=p.locator('.li:has-text("결제 완료")');
      assert.equal(await owned.count(),1);
      await owned.first().click();
      await p.waitForSelector('.paid-book .bk-original');
      assert.deepEqual(await p.locator('.bk-original').allInnerTexts(),original);
      await download();
      assert.equal(approvals.length,1);
      assert.equal(orders.length,1);
      assert.deepEqual(errors,[]);
      console.log(width,'보관함에서 같은 원문 재열람, 재다운로드 통과');
    } catch(e) {
      console.error(width,'경로',new URL(p.url()).pathname.split('/')[1],'오류',errors,orders,'승인 수',approvals.length);
      throw e;
    } finally{await ctx.close();}
  }
}finally{await browser.close();}
