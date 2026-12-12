import { describe, it, expect, beforeEach, vi } from 'vitest';

function makeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
    removeItem: (k: string) => { m.delete(k); },
    clear: () => m.clear(),
  };
}

beforeEach(() => {
  (globalThis as any).window = { __NK_SCOPE__: 'userP' };
  (globalThis as any).localStorage = makeStorage();
  vi.resetModules();
});

describe('people — 사람/업체 저장소', () => {
  it('savePerson 저장 후 loadPeople 로 조회', async () => {
    const P = await import('../people');
    const rec = P.savePerson({ kind: 'self', name: '오세일', date: '1993-09-24' });
    expect(rec.id).toBeTruthy();
    const all = P.loadPeople();
    expect(all).toHaveLength(1);
    expect(all[0].name).toBe('오세일');
    expect(all[0].cal).toBe('solar'); // 기본값
  });

  it('peopleOf 는 kind 로 필터', async () => {
    const P = await import('../people');
    P.savePerson({ kind: 'self', name: '대표', date: '1990-01-01' });
    P.savePerson({ kind: 'client', name: '조달청', date: '1961-10-02' });
    expect(P.peopleOf('self').map((p) => p.name)).toEqual(['대표']);
    expect(P.peopleOf('client').map((p) => p.name)).toEqual(['조달청']);
  });

  it('동일 kind+date+name 재저장 시 중복 제거', async () => {
    const P = await import('../people');
    P.savePerson({ kind: 'client', name: '조달청', date: '1961-10-02' });
    P.savePerson({ kind: 'client', name: '조달청', date: '1961-10-02' });
    expect(P.peopleOf('client')).toHaveLength(1);
  });

  it('최근 저장이 앞으로 (unshift)', async () => {
    const P = await import('../people');
    P.savePerson({ kind: 'client', name: 'A', date: '2000-01-01' });
    P.savePerson({ kind: 'client', name: 'B', date: '2000-01-02' });
    expect(P.loadPeople()[0].name).toBe('B');
  });

  it('removePerson 으로 삭제', async () => {
    const P = await import('../people');
    const rec = P.savePerson({ kind: 'self', name: 'X', date: '2000-01-01' });
    P.removePerson(rec.id);
    expect(P.loadPeople()).toHaveLength(0);
  });

  it('60건 상한 유지', async () => {
    const P = await import('../people');
    for (let i = 0; i < 70; i++) P.savePerson({ kind: 'client', name: 'C' + i, date: '2000-01-01' });
    expect(P.loadPeople().length).toBeLessThanOrEqual(60);
  });

  it('window 없으면 빈 배열 (SSR 가드)', async () => {
    delete (globalThis as any).window;
    const P = await import('../people');
    expect(P.loadPeople()).toEqual([]);
  });

  it('migrateLegacy: 레거시 분산 저장(self)을 통합 키로 이관', async () => {
    const scope = await import('../scope');
    localStorage.setItem(scope.scopedKey('nakchal_self_v1'), JSON.stringify([{ name: '대표', birth: '1990-01-01' }]));
    const P = await import('../people');
    expect(P.loadPeople()).toHaveLength(0); // 이관 전
    P.migrateLegacy();
    expect(P.loadPeople().some((p) => p.kind === 'self' && p.name === '대표')).toBe(true);
  });
});

describe('people — 전체 삭제·내보내기·가져오기', () => {
  beforeEach(() => { (globalThis as any).sessionStorage = makeStorage(); });
  it('내보낸 파일을 지운 뒤 다시 가져오면 그대로 돌아온다', async () => {
    const P = await import('../people');
    P.savePerson({ kind: 'self', name: '점검용', date: '1971-07-16', time: '09:20', timeMode: 'Y' });
    P.savePerson({ kind: 'legal', name: '점검법인', date: '2016-02-05' });
    const file = P.exportPeople(new Date('2026-12-08T00:00:00Z'));
    expect(JSON.parse(file).kind).toBe(P.EXPORT_KIND);
    P.clearPeople();
    expect(P.loadPeople()).toHaveLength(0);
    expect(P.importPeople(file)).toBe(2);
    const back = P.loadPeople();
    expect(back.map(p => [p.kind, p.name, p.date, p.time])).toEqual(expect.arrayContaining([['self', '점검용', '1971-07-16', '09:20'], ['legal', '점검법인', '2016-02-05', null]]));
  });
  it('같은 사람은 두 번 넣지 않는다', async () => {
    const P = await import('../people');
    P.savePerson({ kind: 'self', name: '점검용', date: '1971-07-16' });
    const file = P.exportPeople();
    expect(P.importPeople(file)).toBe(0);
    expect(P.loadPeople()).toHaveLength(1);
  });
  it('다른 파일과 틀린 값은 받지 않는다', async () => {
    const P = await import('../people');
    expect(P.importPeople('not json')).toBe(-1);
    expect(P.importPeople(JSON.stringify({ kind: 'other', people: [] }))).toBe(-1);
    const n = P.importPeople(JSON.stringify({ kind: P.EXPORT_KIND, people: [{ kind: 'self', date: '1971-7-16' }, { kind: 'hacker', date: '1971-07-16' }, { kind: 'self', date: '1984-03-09', time: '25:00', name: 'x'.repeat(90) }] }));
    expect(n).toBe(1);
    const p = P.loadPeople()[0];
    expect([p.date, p.time, p.timeMode, p.name.length]).toEqual(['1984-03-09', null, 'N', 40]);
  });
  it('전체 삭제는 주소 없이 넘기던 값도 지운다', async () => {
    const P = await import('../people');
    sessionStorage.setItem('nakchal_birth_pass::userP', '{}');
    P.savePerson({ kind: 'self', name: '', date: '1971-07-16' });
    P.clearPeople();
    expect(P.loadPeople()).toHaveLength(0);
    expect(sessionStorage.getItem('nakchal_birth_pass::userP')).toBeNull();
  });
});

it('전체 삭제 후 홈 카드나 이전 입력으로 생년월일이 되살아나지 않는다', async () => {
  const { clearPeople, migrateLegacy, peopleOf } = await import('../people');
  const { sset, sget } = await import('../scope');
  sset('nakchal_self_v1', JSON.stringify([{ birth: '1980-08-04' }]));
  sset('nv:card:boss', JSON.stringify({ birth: '1984-10-15' }));
  sset('nv:card:who', 'boss');
  localStorage.setItem('nv:card:boss::other', 'other');
  clearPeople();
  migrateLegacy();
  expect(peopleOf('self')).toHaveLength(0);
  expect(sget('nv:card:boss')).toBeNull();
  expect(sget('nv:card:who')).toBeNull();
  expect(localStorage.getItem('nv:card:boss::other')).toBe('other');
});
