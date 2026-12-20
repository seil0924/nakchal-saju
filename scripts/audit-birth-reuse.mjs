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
    if(!await page.isVisible('.tiger-time input')) await page.click('.birth-extras');
    await page.fill('.tiger-time input', '09:15');
    await page.selectOption('.birth-city select', { label: '수원' });
    await page.click('button.bc-go[type=submit]');
    await page.waitForSelector('.concern-change select');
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
      // 작은 화면에서 글자 크기를 키워도 네 메뉴를 구별하고 누를 수 있어야 한다.
      await page.setViewportSize({width:320, height:568});
      const enlarged = await page.addStyleTag({content:'html {font-size:15px !important}'});
      const tabs = page.locator('.btab a');
      assert.deepEqual(await tabs.allInnerTexts(), ['홈','사주 보기','보관함','전체 메뉴']);
      assert.equal(await tabs.nth(2).getAttribute('aria-label'), '내 사주 보관함');
      const positions = await page.locator('.btab a > span').evaluateAll(nodes =>
        nodes.map(node => { const {left,right}=node.getBoundingClientRect(); return {left,right}; }));
      assert(positions.every((pos,i)=>i===0 || pos.left-positions[i-1].right>=5), '확대된 하단 메뉴가 붙음');
      await enlarged.evaluate(el => el.remove());
      await page.setViewportSize({ width, height: 800 });
    }
    assert.match(await page.innerText('.concern-list'), /올해 계약[\s\S]*새 사업을 시작/);
    assert.equal(await page.locator('.concern-list button').count(),7);
    await page.click('[data-concern=income]');
    assert.match(await page.innerText('.concern-prompt'), /돈이 안 남아요/);
    await page.click('.tiger-form-title button');
    await page.click('.tiger-controls .tiger-link');
    await page.waitForSelector('.concern-change select');
    await visit('/');
    await open();
    await page.waitForSelector('.bc-date-input');
    assert.equal(await page.locator('.saved-birth').count(), 0);
    assert.equal(await page.locator('.owner-stage [aria-pressed=true]').count(),0);
    await page.click('button.bc-go[type=submit]');
    assert(await page.isVisible('.owner-stage [role=alert]'));
    await page.click('[data-stage=starting]');
    assert(await page.locator('.owner-stage').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    const cardResult=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/card' && r.ok());
    await fill(born);
    const original=(await (await cardResult).json()).examples['card-money'].advice;
    assert.match(await page.innerText('.tiger-flower'),/예비창업자/);
    const tips = new Set(), questions = new Set();
    for (let i = 1; i <= 7; i++) {
      await page.selectOption('.concern-change select',{index:i-1});
      assert(await page.isVisible('.tiger-panel h4 + p'));
      assert.match(await page.innerText('.concern-clue strong'), /절기/);
      tips.add(await page.innerText('.concern-clue p'));
      questions.add(await page.innerText('.simple-paid h2'));
      assert.equal(tips.size, i, '주제를 바꿔도 첫 제안이 같음');
      assert.equal(questions.size, i, '주제를 바꿔도 후속 질문이 같음');
      assert(await page.locator('.simple-owner').evaluate(e=>e.scrollWidth <= e.clientWidth+1), '구매 안내가 잘림');
      assert(await page.locator('.simple-owner').evaluate(e=>!!(e.compareDocumentPosition(document.querySelector('.bc-acts')) & Node.DOCUMENT_POSITION_FOLLOWING)));
      await page.click('.tiger-actions button[aria-controls]');
      assert.doesNotMatch(await page.innerText('.tiger-panel'), /[0-9]원|결제|구매/);
      assert.match(await page.innerText('.simple-stop'),/여기까지 무료 풀이/);
      assert.match(await page.innerText('.tiger-next header'), /유료 · 대표 사주[\s\S]*3,900원 한 번만/);
      assert.doesNotMatch(await page.innerText('.tiger-next'), /무료/);
      assert.match(await page.innerText('.tiger-next .tiger-follow'), /3,900원 결제 전 확인하기/);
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
    assert.equal(await page.getAttribute('[data-stage=running]','aria-pressed'),'true');
    await fill(boss);
    assert.match(await page.innerText('.tiger-flower'),/현직 대표/);
    assert(await page.isVisible('.concern-clue p'));
    assert.equal(await page.locator('.checkout-panel').count(), 0);
    const followUp = await page.innerText('.simple-paid h2');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.click('.tiger-follow');
    await page.waitForSelector('.checkout-panel');
    assert((await page.innerText('.checkout-panel')).includes(followUp));
    assert.match(await page.innerText('.checkout-panel'),/현직 대표/);
    assert.equal(await page.locator('.checkout-panel').evaluate(el=>getComputedStyle(el).animationName),'none');
    await page.click('button.paygo');
    await page.waitForFunction(()=>document.activeElement?.id==='by-name');
    assert(await page.isVisible('#checkout-error'));
    assert.match(await page.innerText('.checkout-panel'), /1982년/);
    assert.equal(await page.inputValue('#by-name'), '');
    assert.equal(await page.locator('#rd-name').count(), 0);
    assert(!posts.includes('/api/report'), '미리보기만으로 리포트 생성');
    await page.goBack();
    await page.waitForSelector('.checkout-panel',{state:'detached'});
    assert(await page.isVisible('.concern-change select'));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.click('.tiger-follow');
    await page.click('.order-subject button');
    await page.waitForSelector('.bc-date-input');
    assert.equal(await page.inputValue('.bc-date-input'), boss.replaceAll('-', ''));
    await page.click('.tiger-form-title button');
    assert(await page.isVisible('.concern-change select'));
    // 상품 페이지에서 직접 시작하는 사용자 경로도 유지한다.
    await visit('/reading?cat=daepyo&q=card-money');
    await page.click('[data-stage=starting]');
    await use();
    assert.match(await page.innerText('.rd-carry'), /1988년/);
    await page.fill('#rd-name', '대리입력');
    await page.press('#rd-name', 'Enter');
    await page.getByText('무료 결과 확인하기 →', { exact: true }).click();
    await page.waitForSelector('#owner-answer');
    assert.doesNotMatch(await page.innerText('#owner-answer'), /[0-9]원/);
    assert.equal(await page.locator('.checkout-panel').count(), 0);
    const offer=page.locator('#paid-reading-preview');
    assert.match(await offer.innerText(),/여기까지 무료/);
    assert.equal(await offer.locator('.unlock-advice p').innerText(),original.first);
    const moneyQuestion = await offer.locator('h3').innerText();
    assert.equal(moneyQuestion,original.question);
    assert.equal(await offer.locator('.prp-open').count(),1);
    await offer.locator('summary').last().click();
    assert.deepEqual(await offer.locator('ol li').allTextContents(),['타고난 기질','사업운','금전운','대운과 재물의 시기','계약운','동업운','닮은 사업가','올해부터 3년']);
    await offer.locator('summary').last().click();
    assert.equal(await page.locator('.checkout-panel').count(), 0);
    await page.click('#owner-answer a');
    await page.click('#paid-reading-preview .prp-open');
    await page.waitForSelector('.checkout-panel');
    assert.match(await page.innerText('.checkout-panel'), /3,900원/);
    assert((await page.innerText('.checkout-panel')).includes(moneyQuestion));
    assert.match(await page.innerText('.checkout-panel'),/예비창업자/);
    assert.equal(await page.inputValue('#by-name'), '대리입력');
    for (const check of await page.locator('.checkout-panel input[type=checkbox]').all()) await check.check();
    await page.keyboard.press('Escape');
    await page.waitForSelector('.checkout-panel', { state: 'hidden' });
    await page.click('#paid-reading-preview .prp-open');
    await page.waitForSelector('.checkout-panel');
    assert.equal(await page.locator('.checkout-panel input:checked').count(), 0);
    await page.click('.checkout-back');
    const action=offer.locator('.prp-open');
    assert.match(await action.innerText(), /3,900원 결제 전 확인/);
    assert.equal(await page.locator('.stickycta').count(),0);
    await page.setViewportSize({ width, height:480 });
    await action.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    for (const edge of ['left', 'center', 'right']) {
      const before = await action.boundingBox();
      assert(before.x >= 0 && before.x + before.width <= width);
      const offset = edge === 'left' ? 8 : edge === 'right' ? before.width - 8 : before.width / 2;
      await page.mouse.move(before.x + offset, before.y + before.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(250);
      const held = await action.boundingBox();
      await page.mouse.up();
      assert(Math.abs(held.x - before.x) < 1, '눌렀을 때 구매 버튼 위치가 바뀜');
      await page.waitForSelector('.checkout-panel');
      await page.keyboard.press('Escape');
      await page.waitForSelector('.checkout-panel', { state: 'hidden' });
    }
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    assert.equal(await page.locator('.stickycta').count(),0);
    await page.setViewportSize({ width, height: 800 });
    // 대표 사주에서 직접 고른 고민도 같은 생일과 상황이면 홈에서 읽은 질문으로 이어진다.
    await visit('/reading?cat=daepyo');
    await page.click('[data-stage=starting]');
    await page.selectOption('.rd-concern select','income');
    await use();
    await page.fill('#rd-name','대리입력');
    await page.press('#rd-name', 'Enter');
    await page.getByText('무료 결과 확인하기 →',{exact:true}).click();
    await page.waitForSelector('.basic-reading .concern-answer');
    assert(tips.has(await page.innerText('.basic-reading .concern-clue p')));
    assert(questions.has(await page.innerText('#paid-reading-preview h3')));
    await visit('/ceo');
    await page.click('[data-stage=running]');
    assert.match(await suggestion(), /1988년/);
    assert(!posts.includes('/api/twin'));
    await use();
    await page.waitForSelector('.tw-reveal');
    await page.click('#ceo-offer .tiger-follow');
    await page.waitForSelector('.checkout-panel');
    assert.match(await page.innerText('.checkout-panel'), /1988년/);
    assert.match(await page.innerText('.checkout-panel'), /현직 대표/);
    await page.click('.checkout-back');
    assert(await page.isVisible('.tw-reveal'));
    await visit('/reading?cat=daepyo');
    assert.match(await suggestion(), /1988년/);
    await use();
    assert.match(await page.innerText('.rd-carry'), /09:15 · 수원/);
    await visit('/sajang');
    await page.click('[data-stage=starting]');
    await use();
    await page.waitForSelector('.sj-cta');
    const follow = await page.innerText('#sj-followup-title');
    await page.click('.sj-cta');
    await page.waitForSelector('.rd-carry');
    await page.waitForSelector('[data-stage=starting][aria-pressed=true]');
    assert((await page.innerText('.rd-hook')).includes(follow));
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
