// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { passBirth, readBirthPass, withoutBirthParams } from '../birth-pass';

// 브라우저 저장소를 흉내 낸다. scope 는 쿠키가 없으면 손님 칸을 쓴다.
const mem = new Map<string, string>();
const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } };
beforeEach(() => {
  mem.clear();
  (globalThis as any).sessionStorage = storage;
  (globalThis as any).localStorage = storage;
  (globalThis as any).document = { cookie: '' };
});

describe('생년월일을 주소 없이 넘긴다', () => {
  it('넘긴 값은 표시(bp=1)가 있을 때만 읽힌다', () => {
    expect(passBirth({ birth: '1971-07-16', cal: 'solar', leap: false, name: '점검용', time: '09:20' })).toBe(true);
    expect(readBirthPass('?cat=daepyo')).toBeNull();
    expect(readBirthPass('?cat=daepyo&bp=1')).toEqual({ birth: '1971-07-16', cal: 'solar', leap: false, name: '점검용', time: '09:20' });
  });
  it('없는 날짜와 틀린 시각은 넘기지 않는다', () => {
    expect(passBirth({ birth: '1990-02-30', cal: 'solar', leap: false })).toBe(false);
    expect(readBirthPass('?bp=1')).toBeNull();
    passBirth({ birth: '1984-10-15', cal: 'lunar', leap: true, time: '25:00', gender: 'X' });
    expect(readBirthPass('?bp=1')).toEqual({ birth: '1984-10-15', cal: 'lunar', leap: true });
  });
  it('전달이 실패해도 직전 정보가 다른 사람에게 연결되지 않는다', () => {
    passBirth({ birth: '1988-05-21', cal: 'solar', leap: false });
    expect(passBirth({ birth: '1988-02-31', cal: 'solar', leap: false })).toBe(false);
    expect(readBirthPass('?bp=1')).toBeNull();
  });
  it('예전 자리 사주 링크에서도 개인 주소는 지우고 방위만 남긴다', () => {
    expect(withoutBirthParams('/reading', '?cat=ijeon&pa=house&pb=office&dr=2')).toBe('/reading?cat=ijeon&dr=2');
  });
  it('양력에 붙은 윤달 표시는 버린다', () => {
    passBirth({ birth: '1971-07-16', cal: 'solar', leap: true });
    expect(readBirthPass('?bp=1')?.leap).toBe(false);
  });
  it('옛 링크의 생년월일·성함을 주소에서 걷는다', () => {
    expect(withoutBirthParams('/reading', '?cat=balju&cn=한국도로공사&cd=1969-02-15&b=1971-07-16&n=홍길동&cal=solar&leap=0&time=09:20'))
      .toBe('/reading?cat=balju&cn=' + encodeURIComponent('한국도로공사') + '&cd=1969-02-15');
    expect(withoutBirthParams('/reading', '?cat=daepyo&bp=1')).toBeNull();
    expect(withoutBirthParams('/reading', '?b=1971-07-16')).toBe('/reading');
  });
});

// 다시 주소에 생년월일을 싣는 코드가 들어오면 여기서 막는다.
describe('주소에 생년월일을 싣는 코드가 없다', () => {
  const root = path.resolve(__dirname, '../..');
  const files: string[] = [];
  const walk = (d: string) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (!/node_modules|\.next|__tests__/.test(p)) walk(p); } else if (/\.(tsx|ts)$/.test(f) && !/\.test\./.test(f)) files.push(p); } };
  walk(path.join(root, 'app')); walk(path.join(root, 'lib'));
  it('reading 으로 가는 주소에 b= 나 n= 을 붙이지 않는다', () => {
    const bad: string[] = [];
    for (const f of files) {
      if (/birth-pass\.ts$/.test(f)) continue;
      fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        if (f.endsWith('JariMap.tsx') && /\.set\(['"](b|n|pa|pb)['"]/.test(line)) bad.push(path.relative(root, f) + ':' + (i + 1));
        if (!/reading\?|URLSearchParams\(\{/.test(line)) return;
        if (/[?&]b=|'&b='|\bb: *[a-zA-Z_.]*(birth|date)\b|'&n='|\bn: *(self|input|f)\./.test(line)) bad.push(path.relative(root, f) + ':' + (i + 1));
      });
    }
    expect(bad).toEqual([]);
  });
});
