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

describe('기본 게시자 번호', () => {
  it('환경 변수가 없으면 낙찰사주 게시자 번호로 켜진다', async () => {
    const { ADSENSE_CLIENT, adsOn } = await import('./ads');
    if (process.env.NEXT_PUBLIC_ADSENSE_CLIENT) return;
    expect(ADSENSE_CLIENT).toBe('ca-pub-7324825776777220');
    expect(adsOn()).toBe(true);
    expect(adsTxt()).toBe('google.com, pub-7324825776777220, DIRECT, f08c47fec0942fa0\n');
  });
});
