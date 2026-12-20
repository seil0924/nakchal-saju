import { describe, expect, it } from 'vitest';
import { chartFromBirth } from '../engine';
import { quoteExample } from '../quote-example';
import { normalizeQuoteValue, quoteInput, quotePractice, trades } from '../quote-practice';

const original = quoteExample(chartFromBirth('1993-09-24',null));
const first = quoteInput(original,null);

describe('견적 계산 부록',()=>{
  it('시작할 때는 명식별 사례와 월지 조언을 쓰고, 기본 숫자로 합의 문장을 만든다',()=>{
    expect(original).toMatchObject({group:'식상',monthStar:'상관',job:'첫 시안과 세 번의 수정'});
    expect(first).toEqual({fee:'300000',cost:'60000',hours:'2',extra:'3'});
    expect(quotePractice(first,original.scope)).toMatchObject({
      remaining:240000, planned:120000, actual:48000, additional:360000, total:660000,
      agreement:'시안 추가 수정 3시간에 360,000원을 더해 총 660,000원으로 진행해도 될까요?',
    });
  });

  it('다섯 명식 예시 모두 원래 거래에 맞는 작업 이름과 금액을 쓴다',()=>{
    const scopes = new Set<string>();
    for (let day=1; day<=28; day++) {
      const example = quoteExample(chartFromBirth('1994-11-'+String(day).padStart(2,'0'),null));
      const result = quotePractice(quoteInput(example,null),example.scope);
      expect(result?.agreement).toContain(example.scope);
      expect(result?.total).toBeGreaterThan(example.fee);
      scopes.add(example.scope);
    }
    expect(scopes.size).toBe(5);
  });

  it('업종별 가상 거래는 각각 다른 추가 작업과 시간당 금액, 원 단위 합계를 보여 준다',()=>{
    const expected = [
      {remaining:960000,planned:40000,actual:34286,additional:160000,total:2560000},
      {remaining:360000,planned:30000,actual:24000,additional:90000,total:1690000},
      {remaining:720000,planned:60000,actual:45000,additional:240000,total:1140000},
      {remaining:240000,planned:40000,actual:30000,additional:80000,total:500000},
    ];
    expect(trades).toHaveLength(expected.length);
    expect(new Set(trades.map(t=>t.scope)).size).toBe(trades.length);
    for(const [i,trade] of trades.entries()) {
      const result = quotePractice(quoteInput(trade,null),trade.scope);
      expect(result).toMatchObject(expected[i]);
      expect(result?.agreement).toContain(trade.scope);
      expect(result?.agreement).toContain(expected[i].total.toLocaleString('ko-KR')+'원');
    }
  });

  it('한 칸을 고친 뒤에는 업종을 바꿔도 네 값 모두 유지하고 선택한 작업 이름만 합의 문장에 쓴다',()=>{
    const edited = {...first,fee:normalizeQuoteValue(' ４２０，０００ ')};
    for(const trade of trades) {
      const input = quoteInput(trade,edited);
      expect(input).toEqual({fee:'420000',cost:'60000',hours:'2',extra:'3'});
      const result = quotePractice(input,trade.scope);
      expect(result).toMatchObject({additional:540000,total:960000});
      expect(result?.agreement).toContain(trade.scope);
      expect(result?.agreement).not.toContain(original.scope);
      expect(Number(quoteInput(trade,null).fee)).toBe(trade.fee);
    }
    expect(quoteInput(original,edited)).toEqual(edited);
    expect(quoteInput(original,null)).toEqual(first);
  });

  it('추가 시간이 없거나 직접비가 너무 크면 추가비나 합계가 정해진 것처럼 말하지 않는다',()=>{
    for (const changed of [{extra:'0'},{cost:'300000'},{cost:'400000'}]) {
      const result = quotePractice({...first,...changed},original.scope);
      expect(result?.agreement).not.toMatch(/[\d,]+원/);
      if (changed.extra==='0') expect(result).toMatchObject({additional:0,total:300000});
      else expect(result).toMatchObject({additional:null,total:null});
    }
  });

  it('복사한 원·시간 표기는 읽되 만원이나 다른 단위를 임의로 해석하지 않는다',()=>{
    expect(normalizeQuoteValue('₩ 1,020,000원')).toBe('1020000');
    expect(normalizeQuoteValue('３ 시간','시간')).toBe('3');
    for(const value of ['30만원','30시간','3.5원']) {
      expect(quotePractice({...first,fee:normalizeQuoteValue(value)})).toBeNull();
    }
    expect(quotePractice({...first,hours:normalizeQuoteValue('3원','시간')})).toBeNull();
  });

  it('소수나 비어 있는 값으로 합의 문장을 만들지 않고, 추가비만 원 단위로 올림한다',()=>{
    for(const changed of [{fee:''},{cost:'-1'},{hours:'0'},{hours:'3.5'},{extra:'10000'},{fee:'100000000000'}]){
      const input=quoteInput(trades[1],{...first,...changed});
      expect(quotePractice(input,trades[1].scope)).toBeNull();
    }
    const rounded=quotePractice({fee:'100',cost:'0',hours:'3',extra:'1'});
    expect(rounded?.agreement).toContain('34원을 더해 총 134원');
    const max=quotePractice({fee:'99999999999',cost:'0',hours:'1',extra:'9999'});
    expect(max?.total).toBe(999999999990000);
  });
});
