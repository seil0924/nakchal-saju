import React, {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import type {OwnerConcern} from '../owner-concern';
import type {CatKey} from '../report-categories';
import type {VaultItem} from '../vault';
import {useReports} from '@/app/_components/ReadingHistory';
import NextReading from '@/app/_components/NextReading';
import * as quoteHook from '@/app/_components/useStrategyQuote';

vi.mock('@/app/_components/ReadingHistory',()=>({useReports:vi.fn()}));

function view(concern:OwnerConcern,needsGender=false) {
  return renderToStaticMarkup(createElement(NextReading,{
    source:'daepyo',id:'private-report-id',token:'private-token',concern,
    tip:{decade:{label:'무신 일주',body:'내게 재물이 오는 경로',needsGender}},
  }));
}
const paid=(cat:CatKey):VaultItem=>({id:'paid',cat,unlocked:true,when:1,label:'기존 구매'});

beforeEach(()=>{
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-20T12:00:00Z'));
  vi.stubGlobal('React',React);
  vi.mocked(useReports).mockReturnValue([]);
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});

describe('구매한 본문 뒤 다음 풀이의 첫 화면',()=>{
  it.each([['daepyo',4900,5000],['annual',6900,3000],['newyear',6900,3000]] as const)('%s 구매 후 1인 세트 구성·자금표와 현재 대표의 차액을 함께 보인다',(source,credit,price)=>{
    const quote=vi.spyOn(quoteHook,'useStrategyQuote').mockReturnValue({
      quote:{name:'대표 세트 1인',base:9900,price,credit,parts:[{cat:source,amount:credit}]},
      failed:false,owned:false,retry:()=>{},
    });
    try{
      const html=renderToStaticMarkup(createElement(NextReading,{source,id:'mine',catalogVersion:2}));
      expect(html).toContain((source==='daepyo'?'대표 사주 10년':'한 해 사업운')+' · 보유 중');
      expect(html).toContain('대표 사주 10년과 한 해 사업운에 90일 자금 계산표');
      expect(html).toContain('가상 거래 예시');
      expect(html).toContain('대표 세트 1인 · 추가 '+price.toLocaleString('ko-KR')+'원');
      expect(html).toContain('최종 금액을 확인');
      expect(html).toContain('href="/reading?cat=strategy&amp;solo=1"');
    }finally{quote.mockRestore();}
  });
  it('두 단품으로 처음 여는 0원 세트와 이미 열어 둔 세트의 경로를 구별한다',()=>{
    const source={id:'mine',source:'annual' as const,catalogVersion:2 as const};
    const value:quoteHook.CheckoutQuote={name:'대표 세트 1인',base:9900,credit:9900,price:0,parts:[{cat:'daepyo',amount:4900},{cat:'annual',amount:5000}]};
    const quote=vi.spyOn(quoteHook,'useStrategyQuote');
    try{
      const base={failed:false,owned:false,retry:()=>{}};
      quote.mockReturnValue({...base,quote:value});
      const fresh=renderToStaticMarkup(createElement(NextReading,source));
      expect(fresh).toContain('추가 0원');
      expect(fresh).toContain('기존 책도 계속 읽을 수 있어요');
      expect(fresh).toContain('href="/reading?cat=strategy&amp;solo=1"');
      quote.mockReturnValue({...base,quote:{...value,hasSet:true}});
      const opened=renderToStaticMarkup(createElement(NextReading,source));
      expect(opened).toContain('추가 결제가 필요 없어요');
      expect(opened).toContain('href="/vault"');
      expect(opened).toContain('href="/find"');
      expect(opened).not.toMatch(/cash-sample|href="\/reading\?cat=strategy/);
      quote.mockReturnValue({...base,failed:true,quote:undefined});
      const failed=renderToStaticMarkup(createElement(NextReading,source));
      expect(failed).toContain('차감할 구매 기록이 확인되지 않았어요');
      expect(failed).toContain('href="/find"');
      expect(failed).not.toMatch(/추가 [\d,]+원/);
    }finally{quote.mockRestore();}
  });
  it('10년판에서 다른 상황과 보유 상품을 구분하고 같은 세트의 구성품은 보관함으로 연결한다',()=>{
    vi.mocked(useReports).mockReturnValue([{...paid('strategy'),solo:true,id:'solo-copy'},paid('calendar')]);
    const html=renderToStaticMarkup(createElement(NextReading,{source:'daepyo',id:'sample',catalogVersion:2,concern:'contracts'}));
    expect(html).toContain('대표 사주 10년 · 보유 중');
    expect(html).toContain('한 해 사업운 · 보유 중');
    expect(html).toContain('사업 택일 달력 · 보유 중');
    expect(html).toContain('대표 세트 1인 · 보유 중');
    expect(html).toContain('href="/report/solo-copy"');
    expect(html).toContain('href="/product/balju"');
    expect(html).not.toContain('href="/reading?cat=strategy');
  });
  it('다른 대표의 세트가 같은 보관함에 있어도 현재 대표의 차감액을 별도로 확인한다',()=>{
    vi.mocked(useReports).mockReturnValue([{...paid('strategy'),solo:true,id:'other-solo'}]);
    const quote=vi.spyOn(quoteHook,'useStrategyQuote').mockReturnValue({
      quote:{name:'대표 세트 1인',base:9900,price:5000,credit:4900,parts:[{cat:'daepyo',amount:4900}]},
      failed:false,owned:false,retry:()=>{},
    });
    try{
      const html=renderToStaticMarkup(createElement(NextReading,{source:'daepyo',id:'mine',catalogVersion:2,concern:'income'}));
      expect(quote).toHaveBeenCalledWith(true,false,expect.objectContaining({reportId:'mine',soloUpgrade:true}));
      expect(html).toContain('href="/report/other-solo"');
      expect(html).toContain('4,900원을 뺀 추가 5,000원');
    }finally{quote.mockRestore();}
  });
  it.each([
    ['contracts','기본 달력','990원'],
    ['expand','2027년 1·2월','6,900원'],
    ['trust','두 사람의 기본 궁합','3,900원'],
    ['continue','올해의 재물운','4,900원'],
  ] as const)('%s에서 기본 풀이와 선택 구매 영역을 분리한다',(concern,free,price)=>{
    const markup=view(concern);
    expect(markup).toContain(free+' 무료로 보기');
    expect(markup).toContain('결제되는 금액은 0원');
    expect(markup.indexOf('after-extra')).toBeGreaterThan(markup.indexOf('after-go'));
    expect(markup).toContain('선택 구매 · 상세 풀이 '+price+' 1회');
    expect(markup).not.toMatch(/private-report-id|private-token|결제창 열기|바로 결제|paygo/);
  });
  it('본문의 절기는 그대로 연결하고 별도 달력의 기간은 오늘부터 30일로 한정한다',()=>{
    const html=renderToStaticMarkup(createElement(NextReading,{
      source:'daepyo',id:'abc',concern:'contracts',dates:[{term:'입하',from:'2027-05-06',star:'정관'}],
    }));
    expect(html).toContain('5월 입하부터는 서명할 조건을');
    expect(html).toContain('오늘부터 30일');
    expect(html).toContain('선택 구매 · 상세 풀이 990원 1회');
  });
  it('이미 알고 있는 성별은 다시 묻지 않고 저장한 성별이 없을 때만 동의를 받는다',()=>{
    expect(view('continue')).not.toContain('next-gender');
    const markup=view('continue',true);
    expect(markup).toContain('next-gender-M');
    expect(markup).toContain('next-gender-F');
    expect(markup).toContain('새 대운 풀이에 저장');
    expect(markup).not.toMatch(/checked|next-partner/);
    expect(view('trust',true)).not.toMatch(/next-gender|checked/);
    expect(view('trust',true)).toContain('동업자의 동의');
  });
  it('어려움을 호소하면 처음부터 추가 결제와 가격을 보이지 않는다',()=>{
    const markup=view('relief');
    expect(markup).toContain('받을 돈 한 건');
    expect(markup).toContain('일주일 무료 풀이');
    expect(markup).not.toMatch(/after-extra|선택 구매|[0-9]원|결제/);
  });
  it('보관함이 로드되기 전에 후속 구매를 먼저 권하지 않는다',()=>{
    vi.mocked(useReports).mockReturnValue(undefined);
    expect(view('contracts')).toBe('');
  });
  it('브라우저가 보관함을 저장하지 못해도 직전에 결제한 책을 다시 팔지 않는다',()=>{
    const render=(continuedFrom:CatKey)=>renderToStaticMarkup(createElement(NextReading,{
      source:'calendar',id:'id',continuedFrom,
    }));
    expect(render('daepyo')).not.toMatch(/대표 사주|내 사업과 돈/);
    expect(render('strategy')).toBe('');
    expect(render('newyear')).not.toContain('한 해 계획');
  });
  it('겹치는 기간과 구입한 상품을 제외하고 모두 샀으면 새 결제 안내도 없다',()=>{
    vi.mocked(useReports).mockReturnValue([paid('strategy'),paid('calendar')]);
    expect(view('trust')).toBe('');
    expect(view('expand')).not.toContain('2027년 신년');
    expect(view('expand')).toBe('');
    vi.mocked(useReports).mockReturnValue([paid('strategy'),paid('calendar'),paid('decade')]);
    expect(view('expand')).toBe('');
  });
});

describe('구매 본문에서 한 질문만 꺼내 이어 읽기',()=>{
  const tip={
    decade:{label:'정사 일주의 재물운',lead:'대운 대신 월지에서 읽은 단서입니다.',question:'무엇부터 넘겨야 할까요?',body:'올해의 재물운 첫 문장'},
    calendar:{label:'목요일',lead:'달력으로 넘어가는 단서입니다.',question:'언제 전달할까요?',body:'이번 주의 할 일'},
  };
  it('구매 내역을 확인한 뒤 한 질문과 한 대목만 열고, 선택 구매 가격은 별도 영역에 둔다',()=>{
    const render=()=>renderToStaticMarkup(createElement(NextReading,{source:'daepyo',id:'abc',tip}));
    const html=render();
    expect(html).toContain(tip.decade.question);
    expect(html).toContain(tip.decade.lead);
    expect(html).toContain(tip.decade.body);
    expect(html).not.toContain(tip.calendar.question);
    expect(html).toMatch(/<details class="after-extra"><summary>선택 구매 · 상세 풀이 4,900원 1회<\/summary>/);
    vi.mocked(useReports).mockReturnValue([paid('decade')]);
    const after=render();
    expect(after).toContain(tip.calendar.question);
    expect(after).toContain(tip.calendar.lead);
    expect(after).not.toContain(tip.decade.body);
    expect(after).not.toContain('4,900원');
  });
  it('책에서 방금 계산한 성별로 이어갈 수 있지만 새 기록에 저장하는 동의는 비워 둔다',()=>{
    const html=renderToStaticMarkup(createElement(NextReading,{
      id:'id',source:'daepyo',tip:{decade:{...tip.decade,needsGender:true}},chosenGender:'F'
    }));
    expect(html).toMatch(/<input type="radio" id="next-gender-F"[^>]*checked/);
    expect(html).not.toMatch(/<input type="checkbox"[^>]*checked/);
    expect(html).toContain('동의합니다');
  });
});
