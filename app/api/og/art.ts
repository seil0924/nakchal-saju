// 공유 이미지 생성 시 외부 폰트 서버에 의존하지 않는다. next/og는 WOFF2를 지원하지 않는다.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

async function loadArt() {
  const [jua, hanja, tiger] = await Promise.all([
    readFile(join(process.cwd(), 'app/api/og/assets/jua.woff')),
    readFile(join(process.cwd(), 'app/api/og/assets/hanja.woff')),
    readFile(join(process.cwd(), 'public/brand/pwa-512.png')),
  ]);
  return {
    fonts: [{ name: 'Jua', data: jua }, { name: 'Noto', data: hanja }],
    tiger: 'data:image/png;base64,' + tiger.toString('base64'),
  };
}

let assets: ReturnType<typeof loadArt> | undefined;
export const shareArt = () => assets ??= loadArt();

// 글자 수가 긴 칼럼 제목도 카드 안에 둔다.
export function shortLine(value: string, max: number) {
  const chars = Array.from(value.trim().replace(/\s+/g, ' '));
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : chars.join('');
}
