import React, {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import CashRunway from '@/app/_components/CashRunway';
import CashRunwaySample from '@/app/_components/CashRunwaySample';
import NextReading from '@/app/_components/NextReading';
import StrategyPrice from '@/app/_components/StrategyPrice';
import {useReports} from '@/app/_components/ReadingHistory';
import {cashRunway, cashRunwayExample} from '../cash-runway';

vi.mock('@/app/_components/ReadingHistory',()=>({useReports:vi.fn()}));
vi.mock('@/app/_components/ReviewStrip',()=>({default:()=>null}));
beforeEach(()=>{
  vi.stubGlobal('React',React);
  vi.mocked(useReports).mockReturnValue([]);
});
afterEach(()=>{vi.unstubAllGlobals();});

describe('주문 전 90일 자금표 한 장',()=>{
  it('실제 계산기의 가상 거래로 세 기간의 예정·지연 잔액을 모두 표시한다',()=>{
    const html=renderToStaticMarkup(createElement(CashRunwaySample));
    const calculator=renderToStaticMarkup(createElement(CashRunway));
    const result=cashRunway(cashRunwayExample)!;
    expect(result.rows.map(({planned,late})=>[planned/10000,late/10000])).toEqual([[450,-150],[400,150],[500,0]]);
    for(const row of result.rows)for(const value of [row.planned,row.late]){
      expect(calculator).toContain(value.toLocaleString('ko-KR')+'원');
    }
    expect(html).toContain('가상 거래 예시');
    expect(html).toContain('거래처 입금이 한 달 늦어지면 우리 회사에는 얼마가 부족할까요?');
    expect(html).toContain('시작 잔액 300만 원');
    expect(html).toContain('만 원 단위');
    expect(html).toContain('입금이 매번 30일씩 늦어지면');
    expect(html).toContain('30일째 <b>150만 원</b>이 모자라요');
    expect(html.match(/<table>/g)).toHaveLength(1);
    expect(html).not.toMatch(/<input|<button|<details/);
    const rows=[...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map(([,cells])=>
      [...cells.matchAll(/<t[dh][^>]*>([^<]*)<\/t[dh]>/g)].map(([,cell])=>cell));
    expect(rows).toEqual([
      ['기간 말','30일','60일','90일'],
      ['예정 입금','600','250','500'],
      ['지출','450','300','400'],
      ['예정 잔액','450','400','500'],
      ['지연 잔액','-150','150','0'],
    ]);
  });
  it('대표 사주에서 1인 세트로 이동하기 직전에 한 번 보여 주고 상품 비교에도 같은 예시를 쓴다',()=>{
    const sample=renderToStaticMarkup(createElement(CashRunwaySample));
    const next=renderToStaticMarkup(createElement(NextReading,{
      id:'test',source:'daepyo',catalogVersion:2,concern:'income',
    }));
    expect(next.split(sample)).toHaveLength(2);
    expect(next.indexOf(sample)).toBeLessThan(next.indexOf('href="/reading?cat=strategy&amp;solo=1"'));
    const prices=renderToStaticMarkup(createElement(StrategyPrice));
    expect(prices.split(sample)).toHaveLength(2);
    expect(prices.indexOf(sample)).toBeLessThan(prices.indexOf('대표 세트 동업자 포함'));
  });
  it('세트가 있는 기기에서는 다시 열기부터 안내하고 추가 금액을 확인하기 전에는 예시를 숨긴다',()=>{
    vi.mocked(useReports).mockReturnValue([{id:'mine',cat:'strategy',solo:true,unlocked:true,label:'대표 세트 1인',when:1}]);
    const next=renderToStaticMarkup(createElement(NextReading,{id:'test',source:'daepyo',catalogVersion:2,concern:'contracts'}));
    expect(next).toContain('href="/report/mine"');
    expect(next).not.toContain('cash-sample');
  });
  it('형편이 어려운 대표에게는 기존의 무료 안내만 유지한다',()=>{
    const html=renderToStaticMarkup(createElement(NextReading,{id:'test',source:'daepyo',catalogVersion:2,concern:'relief'}));
    expect(html).not.toContain('cash-sample');
    expect(html).not.toContain('/reading?cat=strategy');
  });
});
