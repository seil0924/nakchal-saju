// 로컬 전용. 저장한 생일을 확인하고 무료 결과에서 구매 확인 창까지만 이동한다.
// npm i --no-save playwright && npx playwright install chromium
// node scripts/audit-birth-reuse.mjs http://127.0.0.1:3000
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = new URL(process.argv[2] || 'http://127.0.0.1:3000');
assert(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const born = '1988-05-21';
const boss = '1982-06-10';

async function exercise(width) {
  const context = await browser.newContext({
    viewport: { width, height: 800 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  const posts = [];
  page.on('pageerror', e => errors.push(e.message));
  await context.route('**/*', route => {
    const req = route.request();
    const target = new URL(req.url());
    if ([born, boss, born.replaceAll('-', ''), boss.replaceAll('-', '')].some(v => target.href.includes(v))) errors.push('URL에 생일이 포함됨');
    if (target.origin !== url.origin) return route.abort();
    if (target.pathname.startsWith('/api/payment/')) {
      errors.push('결제 요청 발생');
      return route.abort();
    }
    if (req.method() === 'POST') posts.push(target.pathname);
    return route.continue();
  });
  async function visit(path) {
    await page.goto(new URL(path, url).href, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle');
  }
  async function fill(date) {
    await page.fill('.bc-date-input', date.replaceAll('-', ''));
    await page.fill('.tiger-time input', '09:15');
    await page.selectOption('.birth-city select', { label: '수원' });
    await page.click('button.bc-go[type=submit]');
    await page.waitForSelector('.tiger-tabs');
  }
  const open = () => page.click('.tiger-controls .tiger-go');
  const use = () => page.click('.saved-birth-actions button:first-child');
  const suggestion = () => page.innerText('.saved-birth:visible');
  try {
    await visit('/');
    if (width === 390) {
      // 인앱 브라우저의 주소창과 기기 탐색 막대가 차지하는 높이를 제외한 화면.
      for (const [w, h] of [[405, 528], [320, 480], [360, 640]]) {
        await page.setViewportSize({ width: w, height: h });
        const bottom = await page.locator('.btab').boundingBox();
        const example = await page.locator('.tiger-controls .tiger-link').boundingBox();
        assert(example.y + example.height <= bottom.y, '하단 메뉴가 시작 영역을 가림');
        assert(await page.locator('.tiger-poster').evaluate(img =>
          Math.abs(img.clientHeight - img.clientWidth * img.naturalHeight / img.naturalWidth) <= 2
        ), '호랑이 비율이 원본과 다름');
      }
      await page.setViewportSize({ width, height: 800 });
    }
    await page.click('.tiger-controls .tiger-link');
    await page.waitForSelector('.tiger-tabs');
    await visit('/');
    await open();
    await page.waitForSelector('.bc-date-input');
    assert.equal(await page.locator('.saved-birth').count(), 0);
    await fill(born);
    for (let i = 1; i <= 4; i++) {
      await page.click('.tiger-tabs button:nth-child(' + i + ')');
      await page.click('.tiger-actions .tiger-go');
      assert.doesNotMatch(await page.innerText('.tiger-panel'), /[0-9]원|결제|구매/);
      assert.match(await page.innerText('.tiger-next'), /3,900원/);
      assert.doesNotMatch(await page.innerText('.tiger-next'), /무료/);
      assert.equal(await page.locator('.checkout-panel').count(), 0);
      await page.locator('.tiger-next').evaluate(el => el.scrollIntoView({ block: 'center' }));
      const portrait = await page.locator('.tiger-identity').boundingBox();
      const offer = await page.locator('.tiger-next').boundingBox();
      assert(portrait.y + portrait.height <= offer.y + 1, '호랑이와 구매 안내가 겹침');
    }
    posts.length = 0;
    await visit('/');
    await open();
    assert.match(await suggestion(), /1988년/);
    assert(!posts.includes('/api/card'));
    await page.click('.saved-birth-edit');
    assert.equal(await page.inputValue('.tiger-time input'), '09:15');
    await page.click('.bc-who button:last-child');
    assert.equal(await page.inputValue('.bc-date-input'), '');
    await fill(boss);
    await page.click('.tiger-actions .tiger-go');
    await page.click('.tiger-follow');
    assert.match(await page.innerText('.rd-carry'), /1982년/);
    await page.fill('#rd-name', '대리입력');
    await page.press('#rd-name', 'Enter');
    await page.getByText('무료 결과 확인하기 →', { exact: true }).click();
    await page.waitForSelector('#owner-answer');
    assert.doesNotMatch(await page.innerText('#owner-answer'), /[0-9]원/);
    assert.equal(await page.locator('.checkout-panel').count(), 0);
    await page.locator('.sec.locked .hd').first().click();
    assert.equal(await page.locator('.checkout-panel').count(), 0);
    await page.click('#owner-answer a');
    await page.click('#paid-reading-preview .prp-open');
    await page.waitForSelector('.checkout-panel');
    assert.match(await page.innerText('.checkout-panel'), /3,900원/);
    assert.equal(await page.inputValue('#by-name'), '');
    for (const check of await page.locator('.checkout-panel input[type=checkbox]').all()) await check.check();
    await page.keyboard.press('Escape');
    await page.waitForSelector('.checkout-panel', { state: 'hidden' });
    await page.click('#paid-reading-preview .prp-open');
    await page.waitForSelector('.checkout-panel');
    assert.equal(await page.locator('.checkout-panel input:checked').count(), 0);
    await page.click('.checkout-back');
    const sticky = page.locator('.stickycta');
    const total = page.locator('.chapter-total');
    assert.equal(await page.locator('.sec.locked .tlink').count(), 1);
    assert.match(await total.innerText(), /6장 구매 확인 · 3,900원/);
    await total.evaluate(el => el.scrollIntoView({block: 'center', behavior: 'instant'}));
    await sticky.waitFor({ state: 'hidden' });
    await total.click();
    await page.waitForSelector('.checkout-panel');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.checkout-panel', { state: 'hidden' });
    // 고정 안내는 미리보기를 지나서 목차 끝의 합계가 보이기 전까지만 나온다.
    await page.setViewportSize({ width, height: 480 });
    await page.locator('.prp-open').evaluate(el => window.scrollBy(0, el.getBoundingClientRect().bottom + 15));
    await sticky.waitFor({ state: 'visible' });
    for (const edge of ['left', 'center', 'right']) {
      const before = await sticky.boundingBox();
      assert(before.x >= 0 && before.x + before.width <= width);
      const offset = edge === 'left' ? 8 : edge === 'right' ? before.width - 8 : before.width / 2;
      await page.mouse.move(before.x + offset, before.y + before.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(250);
      const held = await sticky.boundingBox();
      await page.mouse.up();
      assert(Math.abs(held.x - before.x) < 1, '눌렀을 때 구매 버튼 위치가 바뀜');
      await page.waitForSelector('.checkout-panel');
      await page.keyboard.press('Escape');
      await page.waitForSelector('.checkout-panel', { state: 'hidden' });
    }
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await sticky.waitFor({ state: 'hidden' });
    await page.setViewportSize({ width, height: 800 });
    await visit('/ceo');
    assert.match(await suggestion(), /1988년/);
    assert(!posts.includes('/api/twin'));
    await use();
    await page.waitForSelector('.tw-reveal');
    await visit('/reading?cat=daepyo');
    assert.match(await suggestion(), /1988년/);
    await use();
    assert.match(await page.innerText('.rd-carry'), /09:15 · 수원/);
    await visit('/jari');
    await use();
    for (const row of await page.locator('.jr-pbtns').all()) await row.locator('button').first().click();
    const link = page.locator('.jr-cta.pay');
    const query = new URL(await link.getAttribute('href'), url).searchParams;
    assert.equal(query.get('bp'), '1');
    for (const key of ['pa', 'pb', 'b', 'n', 'time', 'gender']) assert(!query.has(key));
    await link.click();
    assert.match(await page.innerText('.rd-carry'), /1988년/);
    await visit('/manse#saved');
    await page.getByRole('button', { name: '우리 대표님 생일 지우기' }).click();
    await page.getByRole('button', { name: born + ' 지우기' }).click();
    await page.waitForSelector('.ms-devlist', { state: 'hidden' });
    await visit('/reading?cat=daepyo&bp=1');
    await page.waitForSelector('.rd-birth-digits');
    assert.equal(await page.inputValue('.rd-birth-digits'), '');
    assert.equal(await page.locator('.saved-birth:visible').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS', width);
  } finally {
    await context.close();
  }
}
try {
  for (const w of [390, 320, 1440]) await exercise(w);
} finally {
  await browser.close();
}
