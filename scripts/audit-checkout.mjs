// 로컬 전용. 주문 생성과 결제 준비는 브라우저에서 가로채고 오류 응답만 재현한다.
// npm i --no-save playwright && npx playwright install chromium
// node scripts/audit-checkout.mjs http://127.0.0.1:3000
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const url = new URL(process.argv[2] || 'http://127.0.0.1:3000');
assert(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const name = '주문검사', phone = '010-0000-0000';
const card = '19880521';

async function exercise(width, height, outcome = 'already_paid') {
  const context = await browser.newContext({
    viewport: {width, height}, locale:'ko-KR', timezoneId:'Asia/Seoul', reducedMotion:'reduce', serviceWorkers:'block',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  const token = 'checkout-dummy-token-local-only';
  let orders = 0, prepares = 0, quotes = 0;
  const credit = width === 390 ? 3900 : 0;
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  page.on('pageerror', () => errors.push('페이지 오류'));
  page.on('console', message => {
    if (message.text().includes(token)) errors.push('브라우저 콘솔에 복구값 노출');
  });
  await context.route('**/*', async route => {
    const req = route.request();
    const { origin, pathname } = new URL(req.url());
    if (req.url().includes(token)) errors.push('주소에 복구값 노출');
    if ((origin !== url.origin || !['/api/payment/prepare','/api/payment/strategy-quote'].includes(pathname)) && req.postData()?.includes(token)) {
      errors.push('견적과 결제 준비 외 요청에 복구값 포함');
    }
    if (origin !== url.origin) return route.abort();
    if (pathname.startsWith('/_vercel/')) return route.fulfill({ body:'', contentType:'text/javascript' });
    if (pathname === '/api/report' && req.method() === 'POST') {
      orders++;
      if(req.postDataJSON().gender!=='F')errors.push('10년 대운 계산에 필요한 성별 누락');
      return route.fulfill({json:{reportId:'test-order', token, level:0}});
    }
    if (pathname === '/api/payment/strategy-quote' && req.method() === 'POST') {
      quotes++;
      const body=req.postDataJSON();
      if(body.t!==token||body.cat!=='daepyo'||body.gender!=='F')errors.push('견적과 리포트 불일치');
      if(body.buyerName||body.buyerPhone)errors.push('견적에 불필요한 구매자 정보 전달');
      return route.fulfill({json:{name:'대표 사주 10년',base:4900,credit,price:4900-credit,parts:credit?[{cat:'daepyo',amount:credit}]:[]}});
    }
    if (pathname === '/api/payment/prepare' && req.method() === 'POST') {
      prepares++;
      const body = req.postDataJSON();
      if(body.strategyAmount!==4900-credit||body.gender!=='F')errors.push('최종 결제액이나 성별 누락');
      if (body.agree !== true) errors.push('동의 없이 결제 요청');
      if (body.t !== token) errors.push('주문 복구값이 다름');
      if (prepares === 1) {
        await pending;
        return route.fulfill({status:400, json:{message:'결제창을 열지 못했습니다.'}});
      }
      return route.fulfill({status:409, json:{error:outcome}});
    }
    if (pathname.startsWith('/api/payment')) {
      errors.push('예상 밖 결제 경로 ' + pathname);
      return route.abort();
    }
    if (pathname.startsWith('/api/') && pathname !== '/api/card') return route.fulfill({json:{}});
    return route.continue();
  });
  const panel = page.getByRole('dialog', {name:'주문 내용 확인'});
  const pay = page.locator('button.paygo');
  const open = async () => { await page.click('.tiger-follow'); await panel.waitFor(); };
  const gender = async () => {
    assert(!await pay.isVisible(), '성별 반영 전 주문 가능');
    await panel.locator('input[name=checkoutGender][value=F]').check();
    await pay.waitFor();
  };
  const active = selector => page.waitForFunction(s => document.activeElement?.matches(s), selector);
  async function checkLayout() {
    assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), '가로 스크롤 발생');
    for (const selector of ['.checkout-top button','.order-subject button','.consent','.buyer-row input','.paygo','.checkout-back']) {
      const sizes = await panel.locator(selector).evaluateAll(els => els.map(el => el.getBoundingClientRect().height));
      assert(sizes.length && sizes.every(size => size >= 44), selector + ' 누를 영역이 작음');
    }
  }
  async function expectError(id) {
    await pay.click();
    await active('#' + id);
    assert.equal(await page.getAttribute('#' + id, 'aria-invalid'), 'true');
    assert.match(await page.getAttribute('#' + id, 'aria-describedby'), /checkout-error/);
    const field = await page.locator('#' + id).boundingBox();
    const message = await page.locator('#checkout-error').boundingBox();
    const header = await page.locator('.checkout-top').boundingBox();
    assert(field.y >= header.y + header.height - 1 && message.y + message.height <= height + 1, id + ' 오류가 가려짐');
    assert.equal(orders + prepares, 0);
  }
  try {
    await page.goto(url.origin, {waitUntil:'networkidle', timeout:90000});
    await page.click('.h6-picker [data-concern=contracts]');
    await page.click('[data-stage=running]');
    await page.fill('.bc-date-input',card);
    await page.click('button.bc-go[type=submit]');
    await page.waitForSelector('.concern-change select');
    const path = page.locator('.reading-path button');
    assert.match(await path.innerText(), /4,900원 상세 풀이 안내/);
    if (width >= 336 && height > 500) {
      await page.locator('.concern-answer summary').first().click();
      await page.locator('.personal-excerpt').evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
      assert(await path.evaluate(el => {
        const rect = el.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom < innerHeight && el.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
      }), '본문을 읽을 때 상세 풀이 안내가 가려짐');
    }
    await path.click();
    await active('.simple-stop');
    assert.match(await page.innerText('.simple-stop'),/성별에 따라/);
    assert(await page.locator('.simple-paid header strong').evaluate(el => {
      const r=el.getBoundingClientRect();
      return r.top>=0 && r.bottom<=innerHeight && el.textContent.includes('4,900원');
    }), '성별 안내 다음에 최종 상품 가격이 보이지 않음');
    assert.equal(await page.locator('.reading-dates time').count(), 2);
    assert(!await panel.isVisible(), '안내만 눌렀는데 주문창이 열림');
    assert.equal(orders + prepares, 0);
    await open();
    await active('.checkout-panel');
    assert(await page.locator('.shell').evaluate(el => el.inert));
    assert.match(await panel.innerText(), /현직 대표.*1988년/);
    await gender();
    await panel.focus();
    assert.match(await panel.innerText(), /한 번만 결제 · 부가세 포함 · 자동 갱신 없음/);
    assert.match(await panel.locator('#checkout-product').innerText(), /대표 사주[\s\S]*4,900원/);
    assert.match(await panel.locator('.checkout-help').innerText(), /구매 기록 확인 후 카드 결제창/);
    assert.match(await panel.locator('.checkout-access').innerText(), /승인 즉시[\s\S]*내 사주 보관함/);
    assert.match(await pay.innerText(), /4,900원 카드 결제창 열기/);
    assert.equal(await panel.locator('input[type=checkbox]:checked').count(), 0);
    await page.keyboard.press('Shift+Tab');
    await active('.checkout-find');
    await page.keyboard.press('Tab');
    await active('.checkout-top button');
    await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden'});
    await active('.tiger-follow');
    assert(!await page.locator('.shell').evaluate(el => el.inert));
    await open();
    assert(await panel.locator('input[name=checkoutGender][value=F]').isChecked(), '주문을 다시 열었을 때 성별 유지');
    assert.match(await panel.locator('.order-concern').innerText(),/올해 계약이 잘 안 됩니다/);
    assert.match(await panel.locator('.order-includes').innerText(),/나머지 여섯 고민[\s\S]*12개월 사업 수첩/);
    await panel.locator('summary').click();
    assert(await panel.locator('details li').first().isVisible());
    await checkLayout();
    await panel.locator('summary').click();
    if (width <= 390) {
      const zoom = await page.addStyleTag({content:'html {font-size:15px!important}'});
      await checkLayout();
      await zoom.evaluate(el => el.remove());
    }
    await expectError('by-name');
    await page.fill('#by-name',name);
    await page.keyboard.press('Enter');
    await active('#by-phone');
    if (width === 390) {
      // 일부 인앱 브라우저는 키보드가 올라와도 레이아웃 높이는 그대로 둔다.
      await page.evaluate(() => {
        Object.defineProperty(visualViewport, 'height', {configurable:true, value:350});
        visualViewport.dispatchEvent(new Event('resize'));
      });
      const field = await page.locator('#by-phone').boundingBox();
      const heading = await panel.locator('.checkout-top').boundingBox();
      assert(field.y >= heading.y + heading.height && field.y + field.height <= 350, '키보드가 번호 입력칸을 가림');
      await page.evaluate(() => {
        delete visualViewport.height;
        visualViewport.dispatchEvent(new Event('resize'));
      });
    }
    await page.fill('#by-phone','010-1');
    await expectError('by-phone');
    await page.fill('#by-phone',phone);
    await page.keyboard.press('Enter');
    await active('#by-agree');
    await expectError('by-agree');
    await page.check('#by-agree');
    await expectError('by-terms');
    await page.check('#by-terms');
    assert.deepEqual(await panel.locator('.legal-link').evaluateAll(els => els.map(el => el.getAttribute('href'))),
      ['/terms','/privacy','/refund']);
    assert(await panel.locator('.legal-link').evaluateAll(els => els.every(el => el.target === '_blank' && el.rel.includes('noopener'))));
    await page.goBack();
    await panel.waitFor({state:'hidden'});
    await open();
    assert(await panel.locator('input[name=checkoutGender][value=F]').isChecked(), '뒤로가기 후 성별 유지');
    assert.equal(await page.inputValue('#by-name'), name);
    assert.equal(await page.inputValue('#by-phone'), phone);
    assert.equal(await panel.locator('input[type=checkbox]:checked').count(), 0);
    await page.check('#by-agree');
    await page.check('#by-terms');
    await page.press('#by-phone','Enter');
    await active('#by-agree');
    assert.equal(orders + prepares, 0, '입력 완료만으로 결제 요청 발생');
    await pay.click();
    if(credit){
      await page.getByText('1,000원 카드 결제창 열기',{exact:true}).waitFor();
      assert.equal(prepares,0,'가격이 바뀌었는데 추가 확인 없이 결제 요청');
      assert.equal(quotes,1);
      assert.equal(await panel.locator('input[type=checkbox]:checked').count(),0);
      await page.check('#by-agree');
      await page.check('#by-terms');
      await pay.click();
    }
    await page.waitForSelector('.paygo:disabled');
    await page.keyboard.press('Escape');
    assert(await panel.isVisible());
    release();
    await active('.checkout-notice');
    assert.match(await panel.innerText(), /결제창을 열지 못했습니다/);
    assert.equal(prepares, 1);
    await pay.click();
    await page.getByRole('dialog', {name:'결제 내역 확인'}).waitFor();
    await active('.checkout-notice');
    const notice = await page.innerText('.checkout-notice');
    if (outcome === 'matching_purchase') {
      assert.match(notice, /같은 정보로 이미 구매/);
      assert.equal(await page.innerText('.purchase-actions a[href="/vault"]'), '내 사주 보관함 열기');
      assert.equal(await page.innerText('.purchase-actions a[href="/find"]'), '구매 기록 찾기');
      assert.equal(await page.locator('.checkout-panel .purchase-actions button').count(), 0);
    } else {
      assert.match(notice, outcome === 'payment_pending' ? /중복 결제/ : /이미 구매한/);
      assert.equal(await page.innerText('.checkout-panel .purchase-actions button'), '결제 상태 다시 확인');
    }
    assert.match(await page.innerText('.checkout-panel .purchase-actions a:last-child'), /문의/);
    assert.equal(await page.locator('.checkout-panel input,button.paygo,.order-subject button').count(), 0);
    assert.equal(await page.locator('.checkout-panel a[href="/find"]').count(), 1);
    assert.equal(orders, 1);
    assert.equal(prepares, 2);
    const location = await page.evaluate(() => [document.URL, JSON.stringify(history.state)].join(' '));
    for (const value of [name,phone,card,token]) assert(!location.includes(value) && !location.includes(encodeURIComponent(value)));
    await page.click('.checkout-back');
    await page.waitForSelector('.checkout-panel',{state:'hidden'});
    assert.deepEqual(errors, []);
    console.log('checkout OK', width, height, outcome);
  } finally {
    release();
    await context.close();
  }
}

try {
  await exercise(320,480);
  await exercise(390,800,'payment_pending');
  await exercise(412,760,'matching_purchase');
  await exercise(1280,800);
} finally {
  await browser.close();
}
