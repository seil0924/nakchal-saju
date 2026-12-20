import { describe, it, expect } from 'vitest';
import { sellableCats, canSellCat, CAT_INFO, isDeep, deepKeys, hasProductInputs } from '../report-categories';

// 카테고리 없이 들어온 리포트를 결제 시점에 팔 때, "무엇을 팔아도 되는가"를 정하는 곳.
// 값이 없는 상품을 팔면 돈은 받고 빈 화면을 주게 된다.
const 대표만 = {};
const 법인있음 = { legal: '2016-02-05' };
const 발주처있음 = { client: '1998-03-02' };
const 다있음 = { gender:'F', legal: '2016-02-05', client: '1998-03-02', partner: '1980-05-05', ally: '2005-03-10', cands: ['2027-01-14', '2027-01-26'], jari: { door: 0, desk: 1 } };

describe('sellableCats — 값이 있는 것만 판다', () => {
  it('생년월일만 있으면 추가 입력이 필요없는 상품만 나온다', () => {
    const keys = sellableCats(대표만).map(c => c.key);
    expect(keys).toContain('daepyo');
    expect(keys).toContain('sajeong');
    expect(keys).not.toContain('daeun');   // 법인 설립일 필요
    expect(keys).not.toContain('balju');   // 발주처 설립일 필요
    expect(keys).not.toContain('gunghap'); // 상대 날짜 필요
  });

  it('법인 설립일이 있으면 회사 대운이 열린다', () => {
    expect(sellableCats(법인있음).map(c => c.key)).toContain('daeun');
  });

  it('발주처 설립일이 있으면 발주처 사주가 열린다', () => {
    expect(sellableCats(발주처있음).map(c => c.key)).toContain('balju');
  });
  it('동업자 또는 협정 회사 한 쪽의 날짜만 있어도 궁합을 선택할 수 있다', () => {
    expect(canSellCat('gunghap', { partner: '1979-09-21' })).toBe(true);
    expect(canSellCat('gunghap', { ally: '2007-05-31' })).toBe(true);
    expect(canSellCat('gunghap', { partner: '1979-02-30' })).toBe(false);
  });
  it('자리 사주는 이사 방향이나 출입문과 책상 방향이 필요하다', () => {
    expect(canSellCat('ijeon', 대표만)).toBe(false);
    expect(canSellCat('ijeon', { jari: { door: 0 } })).toBe(false);
    expect(canSellCat('ijeon', { jari: { door: 0, desk: 9 } })).toBe(false);
    expect(canSellCat('ijeon', { jari: { deg: 361 } })).toBe(false);
    expect(canSellCat('ijeon', { jari: { deg: 0 } })).toBe(true);
    expect(canSellCat('ijeon', { jari: { door: 0, desk: 7 } })).toBe(true);
  });

  it('전용 연도별 상품은 기존 통합 리포트에서 제외하고 개인 대운은 두 성별만 허용한다', () => {
    for(const key of ['decade','newyear'] as const) {
      expect(isDeep(key)).toBe(false);
      expect(canSellCat(key,다있음)).toBe(false);
      expect(hasProductInputs(key,다있음)).toBe(true);
    }
    expect(CAT_INFO.decade.needs).toEqual(['gender']);
    for(const gender of ['M','F'])expect(hasProductInputs('decade',{gender})).toBe(true);
    for(const gender of [undefined,null,'','male','X','f'])expect(hasProductInputs('decade',{gender})).toBe(false);
    expect(hasProductInputs('newyear',{})).toBe(true);
  });
  it('전용 입력을 쓰는 심층 상품은 기존 통합 리포트에서 결제할 수 없다', () => {
    expect(sellableCats(다있음).map(c=>c.key).sort()).toEqual(['daepyo','sajeong','balju','gunghap','daeun','calendar','calendar_year','ijeon','bigyo'].sort());
    for(const k of deepKeys)expect(canSellCat(k,다있음)).toBe(false);
  });
});

describe('canSellCat — 결제 직전 서버 검증', () => {
  it('필요한 입력이 없으면 거절한다 — 빈 화면을 팔지 않기 위해', () => {
    expect(canSellCat('daeun', 대표만)).toBe(false);
    expect(canSellCat('balju', 대표만)).toBe(false);
  });
  it('입력이 갖춰지면 통과한다', () => {
    expect(canSellCat('daeun', 법인있음)).toBe(true);
  });
  it('카테고리 키가 아니면 거절한다 — 폼을 우회한 값이 들어온다', () => {
    for (const bad of ['', 'free', 'admin', null, undefined, 1, {}]) {
      expect(canSellCat(bad as any, 다있음)).toBe(false);
    }
  });
});
