import React, {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import Pricing from '@/app/pricing/page';
import {choiceLabels,productChoice,type ChoiceKey} from '../product-choice';
import {won} from '../constants';

vi.mock('@/app/_components/ReviewStrip',()=>({default:()=>null}));
beforeEach(()=>{vi.stubGlobal('React',React);});
afterEach(()=>{vi.unstubAllGlobals();});

describe('고민에 맞는 상품과 동일 기준 비교',()=>{
  it('가격표에서 여덟 개의 사용 목적과 세 핵심 상품의 열세 기준을 모두 읽을 수 있다',()=>{
    const html=renderToStaticMarkup(createElement(Pricing));
    const finder=html.slice(html.indexOf('id="finder"'),html.indexOf('id="compare"'));
    expect(Object.keys(choiceLabels)).toHaveLength(8);
    for(const key of Object.keys(choiceLabels) as ChoiceKey[]){
      const {label,name,price}=productChoice(key,[]);
      for(const word of [label,name,won(price)])expect(finder).toContain(word);
    }
    const table=html.slice(html.indexOf('id="compare"'),html.indexOf('id="prices"'));
    expect(table.match(/scope="row"/g)).toHaveLength(13);
    expect(table.match(/<td>/g)).toHaveLength(39);
    for(const word of ['10년 대운','사업 수첩','질문 48개','90일 자금 계산표','PDF 저장','5,000원','3,000원'])expect(table).toContain(word);
  });
  it('열람 가능한 책을 먼저 안내하고 여러 기록이 있으면 사용자가 직접 고른다',()=>{
    const paid={cat:'strategy' as const,id:'example',label:'대표 세트 1인',when:1,unlocked:true,solo:true,catalogVersion:2 as const};
    expect(productChoice('daepyo',[paid]).reopen).toBe('/report/example');
    expect(productChoice('annual',[paid,{...paid,id:'another'}]).reopen).toBe('/vault');
    expect(productChoice('duo',[paid]).reopen).toBeUndefined();
    expect(productChoice('solo',[{...paid,unlocked:false}]).reopen).toBeUndefined();
  });
});
