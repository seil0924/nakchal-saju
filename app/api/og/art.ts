// 공유 이미지 생성 시 외부 폰트 서버에 의존하지 않는다. next/og는 WOFF2를 지원하지 않는다.
// 글꼴은 public/og-fonts 에 둔다. Cloudflare 워커에서는 디스크를 못 읽어서
// (워커에 묶인 파일이 아니다) 정적 파일 바인딩(ASSETS)으로 받는다 (2026-12-13).
// Vercel·로컬 next 에서는 그대로 디스크에서 읽는다.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

type AssetsBinding = { fetch(input: string): Promise<Response> };

async function publicFile(path: string): Promise<Buffer> {
  // OpenNext 가 요청마다 심어 두는 Cloudflare 문맥 (getCloudflareContext 와 같은 자리).
  // 패키지를 직접 가져오면 workers-types 가 tsc 를 깨서 심볼로 읽는다.
  const ctx = (globalThis as Record<symbol, { env?: { ASSETS?: AssetsBinding } } | undefined>)[
    Symbol.for('__cloudflare-context__')
  ];
  const assets = ctx?.env?.ASSETS;
  if (assets) {
    const res = await assets.fetch('https://assets.local' + path);
    if (res.ok) return Buffer.from(await res.arrayBuffer());
  }
  return readFile(join(process.cwd(), 'public', path));
}

async function loadArt() {
  const [jua, hanja, tiger] = await Promise.all([
    publicFile('/og-fonts/jua.woff'),
    publicFile('/og-fonts/hanja.woff'),
    publicFile('/brand/pwa-512.png'),
  ]);
  return {
    fonts: [{ name: 'Jua', data: jua }, { name: 'Noto', data: hanja }],
    tiger: 'data:image/png;base64,' + tiger.toString('base64'),
  };
}

let assets: ReturnType<typeof loadArt> | undefined;
export const shareArt = () => assets ??= (loadArt().catch((e) => { assets = undefined; throw e; }));

// 글자 수가 긴 칼럼 제목도 카드 안에 둔다.
export function shortLine(value: string, max: number) {
  const chars = Array.from(value.trim().replace(/\s+/g, ' '));
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : chars.join('');
}
