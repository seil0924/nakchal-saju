import React, {createElement, type ComponentProps} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {useStrategyQuote} from '../../app/_components/useStrategyQuote';
import Checkout from '../../app/_components/Checkout';
import {CAT_INFO, type CatKey} from '../report-categories';
import {purchaseGuide} from '../purchase-guide';
import {MATCHING_PURCHASE, POSSIBLE_PURCHASE, PURCHASE_PENDING} from '../purchase-client';
import {PRICE_SOLO, PRICE_STRATEGY, won} from '../constants';

// 주문서의 정적 문구와 접근성만 확인한다. 브라우저 결제 모듈은 불러오지 않는다.
vi.mock('../../app/_components/useStrategyQuote',()=>({useStrategyQuote:vi.fn()}));
vi.mock('../../app/_components/kcpPay', () => ({preloadKcp:vi.fn(),openKcpPay:vi.fn(),KCP_CLIENT_ENABLED:false}));
vi.mock('react-dom', async importOriginal => ({
  ...await importOriginal<typeof import('react-dom')>(),
  createPortal:(node:React.ReactNode)=>node,
}));
vi.mock('react', async importOriginal => {
  const react = await importOriginal<typeof import('react')>();
  return {...react,useLayoutEffect:react.useEffect};
});

beforeEach(() => {
  vi.mocked(useStrategyQuote).mockImplementation((enabled,recovery,p)=>({quote:enabled&&!recovery?{name:'한 해 사업운',base:p.price,price:p.price,credit:0,parts:[]}:undefined,failed:false,owned:false,retry:vi.fn()}));
  vi.stubGlobal('React', React);
  vi.stubGlobal('document', {body:{}});
});
afterEach(() => { vi.unstubAllGlobals(); });

function order(key:CatKey, overrides:Partial<ComponentProps<typeof Checkout>>={}) {
  const {name,price,gives} = CAT_INFO[key];
  const onPay = vi.fn();
  const result = renderToStaticMarkup(createElement(Checkout,{
    cat:key, reportId:'sample', name,price,details:gives,subject:'신청한 사주',
    buyer:{name:'',phone:'',agree:false},setBuyer:vi.fn(),consent:false,setConsent:vi.fn(),
    busy:false,error:'',recovery:false,onPay,onClose:vi.fn(),onCheck:vi.fn(),...overrides,
  }));
  expect(onPay).not.toHaveBeenCalled();
  return result;
}

describe('주문 확인과 재결제 방지 화면', () => {
  it.each([[4900,5000],[6900,3000],[9900,0]])('1인 세트 %i원 차감 뒤 최종 %i원만 안내한다',(credit,price)=>{
    vi.mocked(useStrategyQuote).mockReturnValueOnce({quote:{name:'대표 세트 1인',base:9900,price,credit,
      parts:credit===9900?[{cat:'daepyo',amount:4900},{cat:'annual',amount:5000}]:[{cat:credit===4900?'daepyo':'annual',amount:credit}]},
      failed:false,owned:false,retry:vi.fn()});
    const html=order('strategy',{price:9900});
    expect(html).toContain('기본 금액 <span>9,900원');
    expect(html).toContain('−'+credit.toLocaleString('ko-KR')+'원');
    expect(html).toContain('최종 결제금액</b><b>'+price.toLocaleString('ko-KR')+'원');
    if(price)expect(html).toContain(price.toLocaleString('ko-KR')+'원 카드 결제창 열기');
    else expect(html).not.toContain('카드 결제창 열기');
  });
  it('같은 대표의 세트 보유 확인 후 주문 양식 대신 보관함과 복원으로 연결한다',()=>{
    vi.mocked(useStrategyQuote).mockReturnValueOnce({quote:{name:'대표 세트 1인',base:9900,price:0,credit:9900,
      parts:[{cat:'solo',amount:9900}],hasSet:true},failed:false,owned:false,retry:vi.fn()});
    const html=order('strategy',{price:9900});
    expect(html).toContain('이미 구매한 대표 세트');
    expect(html).toContain('href="/vault"');
    expect(html).toContain('href="/find"');
    expect(html).not.toMatch(/<form|카드 결제창 열기|id="by-name"/);
  });
  it('성별을 고르기 전에 선택한 고민과 주요 구매 혜택이 모두 보인다',()=>{
    const title='매출은 있는데 돈이 안 남아요';
    const html=order('daepyo',{needsGender:true,selectedConcern:title});
    const visible=html.split('<details')[0];
    for(const text of [title,'나머지 여섯 고민','첫 3년','이후 7년','사업 수첩','견적 계산기','PDF 저장','무료 범위']) {
      expect(visible).toContain(text);
    }
    expect(html).toContain('대운을 읽는 방향과 시작 시기');
    expect(html).not.toContain('id="by-name"');
    const back=order('daepyo',{needsGender:true,initialGender:'F',selectedConcern:title});
    expect(back).toContain('value="F"');
    expect(back).toContain('최종 결제금액');
    expect(back).toContain('id="by-name"');
    expect(back).not.toMatch(/type="checkbox"[^>]*checked/);
  });
  it.each(['calendar','daepyo','decade','newyear','duo','annual','strategy'] as const)('%s의 무료 범위, 구매 후 추가 내용, 카드 결제 금액과 복구 경로', key => {
    const html = order(key);
    expect(html).toContain('<b>무료 범위</b> '+purchaseGuide[key].free);
    expect(html).toContain('<b>구매 후 추가</b> '+purchaseGuide[key].benefit);
    if(purchaseGuide[key].limit)expect(html).toContain(purchaseGuide[key].limit);
    expect(html).toContain('한 번만 결제 · 부가세 포함 · 자동 갱신 없음');
    expect(html).toContain(won(CAT_INFO[key].price)+' 카드 결제창 열기');
    expect(html).toContain('다음 화면에서 카드를 승인해야 결제됩니다.');
    expect(html).toContain('승인 즉시 풀이가 열립니다.');
    expect(html).toContain('내 사주 보관함');
    for (const id of ['by-name','by-phone','by-agree','by-terms']) expect(html).toContain('id="'+id+'"');
    expect(html.match(/\[필수\]/g)).toHaveLength(2);
    expect(html).not.toContain('checked=""');
  });

  it('종합 차감 내역과 최종 결제액을 분리하고 전액 적용 시 카드 안내를 내보내지 않는다',()=>{
    vi.mocked(useStrategyQuote).mockReturnValueOnce({quote:{name:'대표 세트 동업자 포함',base:PRICE_STRATEGY,price:9000,credit:3900,parts:[{cat:'daepyo',amount:3900}]},failed:false,owned:false,retry:vi.fn()});
    const partial=order('strategy');
    expect(partial).toContain('9,000원 카드 결제창 열기');
    expect(partial).toContain('−3,900원');
    vi.mocked(useStrategyQuote).mockReturnValueOnce({quote:{name:'대표 세트 동업자 포함',base:PRICE_STRATEGY,price:0,credit:PRICE_STRATEGY,parts:[]},failed:false,owned:false,retry:vi.fn()});
    const full=order('strategy');
    expect(full).toContain('0원 · 풀이 열기');
    expect(full).not.toMatch(/카드 결제창 열기|승인 즉시|카드 승인 후/);
    vi.mocked(useStrategyQuote).mockReturnValueOnce({quote:undefined,failed:true,owned:false,retry:vi.fn()});
    const failed=order('strategy');
    expect(failed).toContain('금액 다시 확인하기');
    expect(failed).not.toContain('카드 결제창 열기');
  });
  it('동업자가 없는 1인 세트에 맞는 차액과 목차를 안내한다',()=>{
    vi.mocked(useStrategyQuote).mockReturnValueOnce({quote:{name:'대표 세트 1인',base:PRICE_SOLO,price:5000,credit:4900,parts:[{cat:'daepyo',amount:4900}]},failed:false,owned:false,retry:vi.fn()});
    const solo=order('strategy',{price:PRICE_SOLO,name:'대표 세트 1인'});
    expect(solo).toContain('5,000원 카드 결제창 열기');
    expect(solo).toContain('동업자 생년월일은 필요 없어요.');
    expect(solo).not.toContain('첫 입금이 한 달 늦어지면, 둘 중 누가');
    vi.mocked(useStrategyQuote).mockReturnValueOnce({quote:{name:'대표 세트 동업자 포함',base:PRICE_STRATEGY,price:3000,credit:PRICE_SOLO,parts:[{cat:'solo',amount:PRICE_SOLO}]},failed:false,owned:false,retry:vi.fn()});
    const duo=order('strategy');
    expect(duo).toContain('대표 세트 1인');
    expect(duo).toContain('3,000원 카드 결제창 열기');
  });
  it('성별이 없으면 성별을 선택한 뒤에만 결제할 수 있다',()=>{
    const html=order('daepyo',{needsGender:true});
    expect(html).toContain('10년 대운을 볼 분의 성별');
    expect(html).not.toContain('카드 결제창 열기');
  });
  it('발주처 전체권을 전액 차감하면 카드 대신 이용 방법을 알려 준다',()=>{
    vi.mocked(useStrategyQuote).mockReturnValueOnce({quote:{name:'발주처 궁합 전체',base:6900,price:0,credit:6900,parts:[{cat:'balju',amount:6900}]},failed:false,owned:false,retry:vi.fn()});
    const html=order('balju',{sku:'baljuPass',price:6900});
    expect(html).toContain('0원 · 발주처 전체권 열기');
    expect(html).toContain('발주처 목록에서 한 곳씩 열 수 있어요.');
    expect(html).not.toContain('카드 결제창 열기');
  });

  it('같은 입력의 기존 구매가 있으면 새 결제를 받지 않고 보관함과 구매 기록을 안내한다', () => {
    const html = order('duo',{error:MATCHING_PURCHASE,recovery:true});
    expect(html).toContain('href="/vault"');
    expect(html).toContain('href="/find"');
    expect(html).toContain(MATCHING_PURCHASE);
    expect(html).not.toContain('결제 상태 다시 확인');
    expect(html).not.toContain('카드 결제창 열기');
    expect(html).not.toContain('<form');
  });

  it.each(['calendar','daepyo','strategy','duo'] as const)('%s의 유사 주문은 보관함을 먼저 안내하고 추가 확인 전 결제 버튼을 숨긴다', key => {
    const html = order(key,{error:POSSIBLE_PURCHASE});
    expect(html).toContain(POSSIBLE_PURCHASE);
    expect(html).toContain('href="/vault"');
    expect(html.match(/href="\/find"/g)).toHaveLength(1);
    expect(html).toContain('id="by-other"');
    expect(html).toContain('새로 구매합니다.');
    expect(html).not.toContain('checked=""');
    expect(html).not.toContain('카드 결제창 열기');
    expect(html).not.toContain('결제 상태 다시 확인');
    expect(html.includes('무료로 대운을 보세요.')).toBe(key==='daepyo'||key==='strategy');
  });

  it('승인 확인 중에는 이전 주문 금액을 그대로 보여주고, 상태만 다시 확인한다', () => {
    const html = order('duo',{price:5900,recovery:true,error:PURCHASE_PENDING});
    expect(html).toContain('5,900원');
    expect(html).not.toContain('3,900원');
    expect(html).toContain('결제 상태 다시 확인');
    expect(html).not.toContain('카드 결제창 열기');
  });

  it.each([0,-1,NaN,Infinity])('잘못된 주문 금액 %s에서는 카드 결제를 표시하지 않는다',price => {
    const html = order('decade',{price,reportId:undefined});
    expect(html).toContain('결제 금액을 확인할 수 없습니다.');
    expect(html).not.toContain('카드 결제창 열기');
  });
});
