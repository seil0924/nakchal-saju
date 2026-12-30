import React, { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import Pricing from '../../app/pricing/page';
import Faq from '../../app/faq/page';
import MoreClient from '../../app/more/MoreClient';
import {CARD_START,GROUPS} from '../nav';
import {FAQ_GROUPS} from '../faq';
import Product from '../../app/product/[slug]/page';
import Samples from '../../app/samples/page';
import ServiceShelf from '../../app/_components/ServiceShelf';
import { CAT_INFO, catOfMk, catPrice, catUI, productOfMk, type CatKey } from '../report-categories';
import { PRODUCT_PAGES, productComparison, productPageByKey } from '../product-pages';
import { PRODUCT_GUIDES, productOffers } from '../product-guide';
import { coverKey,listings,shelf } from '../offer-menu';
import { purchaseGuide } from '../purchase-guide';
import { PRICE_BALJU_PASS, STRATEGY_SEPARATE_TOTAL, won } from '../constants';

// React 18 정적 렌더에서는 비동기 서버 컴포넌트를 직접 렌더할 수 없어 전달 상품을 검사한다.
// 실제 후기 목록과 비공개·빈 목록 렌더는 review-product.test.ts에서 따로 검사한다.
vi.mock('@/app/_components/ReviewStrip',()=>({
  default:({products}:{products:string[]})=>createElement('div',{'data-review-products':products.join(',')}),
}));
beforeAll(() => { vi.stubGlobal('React', React); });
afterAll(() => { vi.unstubAllGlobals(); });

describe('처음 방문한 고객의 이동 경로', () => {
  it('이용안내·FAQ·전체 메뉴에서 실제 홈의 고민별 무료 풀이로 이동한다', () => {
    const pricing = renderToStaticMarkup(createElement(Pricing));
    const faq = renderToStaticMarkup(createElement(Faq));
    const menu = renderToStaticMarkup(createElement(MoreClient,{initial:{loggedIn:false}}));
    for (const html of [pricing,faq,menu]) {
      expect(html).toContain('id="main-content"');
      expect(html).toContain('홈에서 지금 내 상황에 맞는 고민을 누르세요');
      expect(html).toContain('href="'+CARD_START.href+'"');
      expect(html).toContain(CARD_START.label);
      expect(html).not.toContain('대표 카드부터 뽑아');
    }
    const items = FAQ_GROUPS.flatMap(g=>g.items);
    expect(new Set(items.map(item=>item.id)).size).toBe(items.length);
    expect(items.find(item=>item.id==='first')?.a).toMatch(/예비창업자.*현직 대표.*생년월일.*다른 고민 보기/);
  });

  it('신년운세, 공통 일간 사업운, 개인별 2027년 사업운의 세 가지 진입을 구분한다', () => {
    const nav = GROUPS.flatMap(g=>g.items);
    const urls = nav.map(item=>item.href);
    expect(new Set(urls).size).toBe(urls.length);
    for (const slug of ['calendar','daepyo','annual','strategy','gunghap']) expect(urls).toContain('/product/'+slug);
    expect(nav.find(item=>item.href==='/product/annual')?.sub).toMatch(/2027년.*열두 달/);
    expect(urls).not.toContain('/product/decade');
    expect(nav.find(item=>item.href==='/saeobunse/2027')?.sub).toContain('생년월일 없이');
    expect(urls).toContain('/fortune/2027');
  });
});

describe('주문하는 상품과 소개하는 상품이 같은지 확인한다', () => {
  it.each([
    ['calendar',990], ['daepyo',4900], ['decade',4900], ['newyear',6900],
    ['duo',3900], ['annual',6900], ['strategy',12900],
  ] as const)('%s 상세 화면과 신청 주소, 무료·유료 구분, 검색 가격', (key, price) => {
    const page = productPageByKey(key)!;
    expect(page.href).toBe('/reading?cat='+key+(key==='strategy'?'&solo=1':''));
    expect(PRODUCT_GUIDES[key].prepare.join(' ')).toMatch(/성함.*생년월일/);
    expect(catPrice(key)).toBe(price);
    const html = renderToStaticMarkup(createElement(Product,{params:{slug:page.slug}}));
    for(const product of key==='strategy'?['solo','strategy']:[coverKey(key)])
      expect(html).toContain('data-review-products="'+product+'"');
    expect(html).toContain('href="'+page.href.replace('&','&amp;')+'"');
    expect(html).toContain(PRODUCT_GUIDES[key].startLabel);
    if(key!=='strategy') expect(html).toContain(purchaseGuide[key].benefit);
    expect(html).toContain('무료 · 0원');
    if(key==='strategy') expect(html).toContain('1인 9,900원 · 동업자 포함 12,900원');
    else expect(html).toContain('유료 · '+won(price)+' 한 번 결제');
    expect(html).toContain('"price":'+price+',"priceCurrency":"KRW"');
    expect(html).toContain('id="example"');
    expect(html).toContain('id="purchase"');
    expect(html).toContain('id="scope"');
  });

  it('가격표에서 모든 상품과 패스를 한 번씩 찾을 수 있다', () => {
    const html = renderToStaticMarkup(createElement(Pricing));
    const rows = [...html.matchAll(/<dt>([^<]+)<\/dt><dd class="guide-price">([^<]+)/g)].map(m=>[m[1],m[2]]);
    expect(rows).toHaveLength(12);
    expect(new Set(rows.map(pair=>pair[0])).size).toBe(12);
    for (const {name,price} of Object.values(listings)) expect(rows).toContainEqual([name,won(price)]);
    expect(rows).toContainEqual(['발주처 궁합 전체',won(PRICE_BALJU_PASS)]);
    expect(html).toContain('href="/reading?cat=strategy&amp;solo=1"');
    expect(html).toContain('href="/reading?cat=strategy"');
    for (const id of ['paid-services','prices','prices-owner','prices-deep','single-products','steps','free-paid','reopen']) {
      expect(html).toContain('id="'+id+'"');
    }
    expect(STRATEGY_SEPARATE_TOTAL).toBe(15700);
    for (const word of ['11,800원','1,900원 절약','15,700원','2,800원 절약','0원이면 카드 결제 없이','추가 2,910원','7곳 이상']) expect(html).toContain(word);
    expect(html).not.toMatch(/별도 상품입니다|14,900원|17,700원/);
  });

  it('가격을 누르면 결제 대신 상품 소개가 열리고, 홈의 대표 사주 링크도 유지된다', () => {
    const html = renderToStaticMarkup(createElement(ServiceShelf));
    const links = [...html.matchAll(/href="\/product\/([^"]+)"/g)].map(m=>m[1]);
    expect(links).toEqual(['daepyo','annual','strategy','calendar','balju','gunghap','daeun','jari']);
    expect(html).toContain('href="/myeongdang"');
    expect(shelf).toHaveLength(9);
    expect(html).toContain('href="/pricing#prices"');
    expect(html).not.toContain('<details');
    const home = renderToStaticMarkup(createElement(ServiceShelf,{compact:true}));
    expect(home).toContain('href="/product/daepyo"');
    expect(home).not.toContain('href="/product/calendar"');
    expect(home).toContain('href="/product/strategy"');
    expect(home).toContain('12,900원');
    expect(home).toContain('9,900원부터');
  });

  it('상품·요금표·FAQ가 종합의 중복 구매 방지와 기존 구매 차감 조건을 같은 기준으로 안내한다', () => {
    for(const render of [createElement(Product,{params:{slug:'strategy'}}),createElement(Pricing),createElement(Faq)]) {
      const html = renderToStaticMarkup(render);
      for(const term of ['9,900원','12,900원','15,700원','5,000원','0원이면 카드 결제 없이','동업자 심층 궁합은 상대도 같아야 해요','상품별로 한 번씩','차감 한도','href="/find"'])expect(html).toContain(term);
      expect(html).not.toMatch(/19,900원|차감되지 않|차감 없음/);
    }
    for(const slug of ['daepyo','annual','duo']){
      const html=renderToStaticMarkup(createElement(Product,{params:{slug}}));
      expect(html).toContain('대표 세트 구성과 차감 조건 보기');
      expect(html).toMatch(/href="\/product\/strategy#strategy-credit"[^>]*>대표 세트 구성과 차감 조건 보기/);
    }
  });

  it('대표 사주에서 세트 구매 안내로 이어지고 가격표와 세트 소개에는 같은 자금표를 한 번만 싣는다',()=>{
    const product=(slug:string)=>renderToStaticMarkup(createElement(Product,{params:{slug}}));
    const owner=product('daepyo');
    expect(owner.match(/class="cash-sample"/g)).toHaveLength(1);
    const scope=owner.slice(owner.indexOf('id="scope"'),owner.indexOf('id="prepare"'));
    expect(scope).toContain('대표 사주 단품에는 포함되지 않아요');
    expect(scope).toContain('앞으로 90일의 입금과 지출');
    expect(scope).toContain('가상 거래 예시');
    expect(scope.indexOf('class="cash-sample"')).toBeLessThan(scope.indexOf('href="/product/strategy#strategy-credit"'));
    for(const slug of ['annual','duo','calendar'])expect(product(slug)).not.toContain('class="cash-sample"');
    const pricing=renderToStaticMarkup(createElement(Pricing));
    expect(pricing).toContain('30일째 예정 잔액은 450만 원');
    expect(pricing).toContain('150만 원이 부족해요.');
    expect(pricing).toContain('href="#prices-deep">세트별 차감 조건과 90일 자금표 예시 보기');
    for(const [html,panel] of [[product('strategy'),'purchase'],[pricing,'prices-deep']]){
      expect(html.match(/class="cash-sample"/g)).toHaveLength(1);
      expect(html.match(/id="strategy-credit"/g)).toHaveLength(1);
      const target=html.slice(html.indexOf('id="strategy-credit"'),html.indexOf('class="cash-sample"'));
      expect(html.indexOf('id="'+panel+'"')).toBeLessThan(html.indexOf('id="strategy-credit"'));
      expect(target).toContain('data-open-on-link="strategy-credit prices-deep"');
      expect(target).toContain('이미 산 풀이가 있다면 얼마를 더 내나요?');
      expect(target).toMatch(/대표 사주 10년 4,900원 구매<\/span><b>추가 5,000원/);
      expect(target).toMatch(/한 해 사업운 6,900원 구매<\/span><b>추가 3,000원/);
      expect(target).toContain('실제 추가 금액은 기존 구매 내역에 따라 달라요');
      expect(target).not.toContain(' open=""');
      expect(html).toContain('거래처 입금이 한 달 늦어지면 우리 회사에는 얼마가 부족할까요?');
    }
  });

  it('기본 상품과 발주처 한 곳·패스 가격을 섞어 표시하지 않는다', () => {
    for (const {key} of PRODUCT_PAGES) {
      const offers = productOffers(key);
      expect(offers.map(o=>o.price)).toEqual(key==='balju' ? [990,6900] : key==='strategy'?[9900,12900]:key==='gunghap'||key==='duo'?[990,3900]:[CAT_INFO[key].price]);
      expect(PRODUCT_GUIDES[key].sample.free.lines.length).toBeGreaterThan(0);
      expect(PRODUCT_GUIDES[key].sample.paid.lines.length).toBeGreaterThan(0);
      expect(purchaseGuide[key].free).toBeTruthy();
    }
    const html = renderToStaticMarkup(createElement(Product,{params:{slug:'balju'}}));
    expect(html).toContain('"price":990,');
    expect(html).toContain('"price":6900,');
    expect(html).toContain('한 곳과 전체 중 하나만 고르세요');
  });
});

describe('2027년 고정판과 10년 재물운', () => {
  it.each([
    ['decade',['財序','財今','財一','財二','財三','財四','財五','財六','財七','財八','財九','財轉','財結'],'gender'],
    ['newyear',['丁序','丁命','丁春','丁夏','丁秋','丁冬','丁結'],null],
  ] as const)('%s의 장이 다른 상품과 섞이지 않는다', (key,mks,required) => {
    expect(CAT_INFO[key].mks).toEqual(mks);
    expect(catUI(key)).toMatchObject({requires:required,yearBar:false,legal:'hidden',gauge:false});
    for (const mk of mks) {
      expect(catOfMk(mk)).toBe(key);
      expect(productOfMk(mk)?.price).toBe(CAT_INFO[key].price);
      expect(CAT_INFO.strategy.mks).not.toContain(mk);
    }
  });

  it('무료와 추가되는 기간, 대운 시각을 모를 때의 한계까지 알려준다', () => {
    expect(purchaseGuide.newyear.free).toContain('2027년 1~2월');
    expect(purchaseGuide.newyear.benefit).toContain('3~12월');
    expect(purchaseGuide.newyear.limit).toMatch(/2027년.*12개월/);
    expect(purchaseGuide.decade.free).toContain('입춘 기준 올해');
    expect(purchaseGuide.decade.benefit).toContain('10년의 흐름');
    expect(purchaseGuide.decade.limit).toMatch(/성별.*출생 시각.*추정/);
    expect(purchaseGuide.decade.limit).toContain('따로 결제하지 않아도');
    expect(PRODUCT_GUIDES.newyear.scope).toMatch(/무료 신년운세.*공통 운세.*12월.*내 사주 원국/);
    expect(purchaseGuide.strategy.benefit).toContain('대표 사주 10년');
    expect(purchaseGuide.daepyo.benefit).toContain('일곱 고민');
  });

  it.each([
    ['newyear','annual'], ['decade','daepyo'], ['duo','gunghap'],
    ['calendar','calendar_year'], ['strategy','annual'], ['daeun','decade'],
  ] as const)('%s에서 %s까지 실제 비교 링크와 설명이 서로 일치한다', (source: CatKey,target: CatKey) => {
    const from = productPageByKey(source)!, to = productPageByKey(target)!;
    const compare = productComparison(from)!;
    expect(compare.target).toBe(to);
    expect(compare.href).toBe('/samples?product='+from.slug+'&compare='+to.slug+'#compare-report');
    expect(productComparison(to,from)?.difference).toBe(compare.difference);
    const html = renderToStaticMarkup(createElement(Samples,{searchParams:{product:from.slug,compare:to.slug}}));
    expect(html).toContain(compare.difference);
    expect(html.match(/class="sample-compare-card"/g)).toHaveLength(2);
  });
});
