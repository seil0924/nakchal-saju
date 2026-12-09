import { describe, it, expect } from 'vitest';
import { adsTxt } from './ads';
import { isPublicPath, needsLogin } from '../middleware';

describe('ads.txt', () => {
  it('게시자 번호로 한 줄을 만든다', () => {
    expect(adsTxt('ca-pub-1234567890123456')).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
  });
  it('비었거나 모양이 틀리면 만들지 않는다', () => {
    expect(adsTxt('')).toBeNull();
    expect(adsTxt('pub-1234567890123456')).toBeNull();
    expect(adsTxt('ca-pub-abc')).toBeNull();
  });
  it('/ads.txt 는 로그인 없이 열린다', () => {
    expect(isPublicPath('/ads.txt')).toBe(true);
    expect(needsLogin('/ads.txt')).toBe(false);
  });
});
