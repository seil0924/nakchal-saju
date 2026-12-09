import { describe, it, expect } from 'vitest';
import { adminToken, isAdminToken, isAdminKey } from '@/lib/admin-key';

describe('관리자 열쇠 (lib/admin-key)', () => {
  const KEY = 'correct-horse-battery-staple';
  it('맞는 열쇠만 통과한다', async () => {
    expect(await isAdminKey(KEY, KEY)).toBe(true);
    expect(await isAdminKey(KEY + 'x', KEY)).toBe(false);
    expect(await isAdminKey('', KEY)).toBe(false);
  });
  it('열쇠가 없거나 짧으면 아무도 관리자가 아니다', async () => {
    expect(await isAdminKey('', undefined)).toBe(false);
    expect(await adminToken(undefined)).toBe(null);
    expect(await adminToken('short')).toBe(null);
    expect(await isAdminToken('anything', undefined)).toBe(false);
  });
  it('쿠키 값은 열쇠 자체가 아니다', async () => {
    const t = await adminToken(KEY);
    expect(t).not.toContain(KEY);
    expect(await isAdminToken(t, KEY)).toBe(true);
    expect(await isAdminToken(t, KEY + '2')).toBe(false);
  });
});
