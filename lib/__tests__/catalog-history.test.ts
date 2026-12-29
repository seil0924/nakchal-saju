import {describe,expect,it} from 'vitest';
import {nextChoices} from '../next-reading';
import {receiptProduct,purchasesFor,vaultTitle,yearOverlap} from '../product-access';
import type {VaultItem} from '../vault';

function saved(label:string):VaultItem {
  return {id:'history',label,when:1,unlocked:true,...receiptProduct(label)};
}

describe('예전 주문과 새 상품의 보관함 안내',()=>{
  it('같은 이름의 대표 사주도 원래 3년판과 10년판을 구분한다',()=>{
    const old=saved('대표 사주');
    expect(vaultTitle(old)).toBe('대표 사주');
    expect(purchasesFor('daepyo',[old])).toEqual([]);
    expect(nextChoices('daepyo',undefined,[old])).toContain('decade');
    for(const bought of [saved('10년 재물운과 사업 대운'),saved('대표 사주 10년')]){
      expect(vaultTitle(bought)).toBe('대표 사주 10년');
      expect(purchasesFor('daepyo',[bought])).toEqual([bought]);
      expect(nextChoices('daepyo',undefined,[bought])).not.toContain('decade');
    }
    expect(nextChoices('daepyo',undefined,[],undefined,{catalogVersion:2})).not.toContain('decade');
  });
  it('1인 세트의 구매 기록은 동업자 포함 세트를 가리거나 동업 궁합 열람으로 표시하지 않는다',()=>{
    const single=saved('대표 세트 1인');
    expect(vaultTitle(single)).toBe(single.label);
    expect(purchasesFor('strategy',[single],true)).toEqual([single]);
    expect(purchasesFor('strategy',[single])).toEqual([]);
    expect(purchasesFor('duo',[single])).toEqual([]);
    expect(nextChoices('strategy',undefined,[single],undefined,{solo:true,catalogVersion:2})).toContain('duo');
    for(const pair of [saved('종합 사업가 사주'),saved('대표 세트 동업자 포함')]){
      expect(purchasesFor('duo',[pair])).toEqual([pair]);
      expect(purchasesFor('newyear',[pair])).toEqual([pair]);
      expect(purchasesFor('strategy',[pair],true)).toEqual([pair]);
      expect(purchasesFor('gunghap',[pair])).toEqual([]);
    }
  });
  it.each(['투찰 택일 사주','사업운 캘린더 · 30일','사업운 캘린더 · 연간','후보 날짜 비교','사업 택일 달력'])('%s 구매는 모든 달력에만 적용한다',label=>{
    const r=saved(label);
    for(const key of ['calendar','calendar_year','sajeong','bigyo'] as const)expect(purchasesFor(key,[r])).toEqual([r]);
    expect(purchasesFor('newyear',[r])).toEqual([]);
    expect(yearOverlap('newyear',[r])).toEqual(r);
  });
  it.each(['한 해 사업운','2027년 신년 사업운','연간 사업운 분석'])('%s 구매는 두 해석이 들어 있고 일정표와는 다르다',label=>{
    const r=saved(label);
    expect(purchasesFor('annual',[r])).toEqual([r]);
    expect(purchasesFor('newyear',[r])).toEqual([r]);
    expect(purchasesFor('calendar',[r])).toEqual([]);
  });
});
