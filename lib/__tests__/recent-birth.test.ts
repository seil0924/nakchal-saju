import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { recentBirth, rememberBirth } from '../recent-birth';
import { clearPeople, forgetBoss, importPeople, EXPORT_KIND, loadPeople, removePerson, savePerson } from '../people';
import { passBirth, readBirthPass } from '../birth-pass';
import { scopedKey, sset } from '../scope';

function storage() {
  const mem = new Map<string, string>();
  return {
    getItem: (key: string) => mem.get(key) ?? null,
    setItem: (key: string, v: string) => { mem.set(key, v); },
    removeItem: (key: string) => { mem.delete(key); },
  };
}

const me = { birth: '1988-05-21', cal: 'solar', leap: false, time: '09:15', city: '수원', gender: 'M' } as const;
const other = { ...me, birth: '1982-06-10', other: true } as const;

beforeEach(() => {
  vi.stubGlobal('window', { __NK_SCOPE__: 'returning' });
  vi.stubGlobal('localStorage', storage());
  vi.stubGlobal('sessionStorage', storage());
});
afterEach(() => vi.unstubAllGlobals());

describe('저장한 생일 제안', () => {
  it('본인 정보가 없으면 다른 대상의 날짜는 제안하지 않는다', () => {
    for (const kind of ['legal', 'client', 'ally', 'partner'] as const) savePerson({ kind, date: me.birth });
    expect(recentBirth()).toBeNull();
  });
  it('다른 계정의 기록을 제안하지 않는다', () => {
    localStorage.setItem('nakchal_people_v1::another', JSON.stringify([{ kind: 'self', name: '', date: me.birth }]));
    expect(recentBirth()).toBeNull();
  });
  it('대표님 대리 입력이 다음 화면에서도 본인으로 바뀌지 않는다', () => {
    rememberBirth(me);
    sset('nv:card:boss', JSON.stringify(other));
    passBirth(other);
    const transferred = readBirthPass('?bp=1')!;
    expect(transferred).toEqual(other);
    rememberBirth(transferred);
    expect(recentBirth(true)).toEqual(other);
    expect(recentBirth()).toEqual(me);
    expect(loadPeople()).toHaveLength(1);
    forgetBoss();
    expect(recentBirth(true)).toBeNull();
    expect(readBirthPass('?bp=1')).toBeNull();
    expect(recentBirth()).toEqual(me);
  });
  it('날짜만 받는 서비스에서 시각, 도시, 이름, 성별을 덮지 않는다', () => {
    rememberBirth({ ...me, name: '가나다' });
    rememberBirth({ birth: me.birth, cal: me.cal, leap: false }, true);
    expect(recentBirth()).toEqual({ ...me, name: '가나다' });
    expect(loadPeople()).toHaveLength(1);
  });
  it('시간 모름을 직접 선택하면 이전 시각과 도시를 비운다', () => {
    rememberBirth(me);
    rememberBirth({ ...me, time: undefined });
    expect(recentBirth()?.time).toBeUndefined();
    expect(recentBirth()?.city).toBeUndefined();
  });
  it('달력과 윤달 표시가 다르면 같은 날짜 숫자여도 다른 기록이다', () => {
    for (const [cal, leap] of [['solar', false], ['lunar', false], ['lunar', true]] as const) {
      rememberBirth({ birth: '1984-10-15', cal, leap });
    }
    expect(loadPeople()).toHaveLength(3);
    expect(recentBirth()).toMatchObject({ cal: 'lunar', leap: true });
  });
  it('없는 날짜, 미래 생일, 없는 윤달은 제안하지 않는다', () => {
    rememberBirth(me);
    rememberBirth({ ...me, birth: '2023-02-29' });
    rememberBirth({ ...me, birth: '2099-12-31' });
    rememberBirth({ ...me, cal: 'lunar', leap: true, birth: '2024-04-01' });
    expect(recentBirth()).toEqual(me);
    expect(loadPeople()).toHaveLength(1);
  });
  it('오래된 잘못된 입력은 건너뛰고 이전의 정상 기록을 쓴다', () => {
    rememberBirth(me);
    savePerson({ kind: 'self', date: '1994-02-30' });
    expect(recentBirth()).toEqual(me);
  });
  it('한 건을 지우면 동일한 날짜의 전달값과 예전 기록도 지운다', () => {
    sset('nakchal_self_v1', JSON.stringify([me]));
    passBirth(me);
    expect(recentBirth()?.birth).toBe(me.birth);
    removePerson(loadPeople()[0].id);
    expect(recentBirth()).toBeNull();
    expect(readBirthPass('?bp=1')).toBeNull();
    expect(localStorage.getItem(scopedKey('nakchal_self_v1'))).not.toContain(me.birth);
  });
  it('전체 삭제 뒤 재방문해도 정보가 복원되지 않는다', () => {
    rememberBirth(me);
    passBirth(me);
    sset('nv:card:boss', JSON.stringify(other));
    clearPeople();
    expect(recentBirth()).toBeNull();
    expect(recentBirth(true)).toBeNull();
    expect(readBirthPass('?bp=1')).toBeNull();
  });
  it('잘못된 파일로 불가능한 날짜가 제안되지 않는다', () => {
    const people = [{ kind: 'self', date: '1988-02-31' }];
    expect(importPeople(JSON.stringify({ kind: EXPORT_KIND, people }))).toBe(0);
    expect(recentBirth()).toBeNull();
  });
  it('저장하지 않기로 한 선택은 화면을 옮겨도 유지하고 전달값은 한 번만 쓴다', () => {
    passBirth({ ...me, skipSave: true });
    const copy = readBirthPass('?bp=1')!;
    expect(copy.skipSave).toBe(true);
    rememberBirth(copy);
    expect(recentBirth()).toBeNull();
    expect(readBirthPass('?bp=1')).toBeNull();
  });
  it('브라우저가 저장을 차단해도 사용할 수 있다', () => {
    const deny = () => { throw new Error('disabled'); };
    vi.stubGlobal('localStorage', { getItem: deny, setItem: deny });
    vi.stubGlobal('sessionStorage', { getItem: deny, setItem: deny });
    expect(() => rememberBirth(me)).not.toThrow();
    expect(recentBirth()).toBeNull();
    expect(passBirth(me)).toBe(false);
  });
});
