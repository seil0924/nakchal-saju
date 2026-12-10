// Cloudflare Workers 용 빌드.
// 1) next build
// 2) OG 이미지 라우트의 추적 목록에 글꼴과 wasm 을 채운다.
//    Windows 에서는 next 가 @vercel/og 의 ttf·wasm 을 추적 목록에 넣지 않아
//    어댑터가 글꼴을 찾지 못하고 멈춘다. Linux 에서는 이미 들어 있어 아무 일도 하지 않는다.
// 3) opennextjs-cloudflare build --skipNextBuild
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, copyFileSync } from 'node:fs';
import path from 'node:path';

const run = (cmd) => execSync(cmd, { stdio: 'inherit' });
const OG_EXTRA = ['noto-sans-v27-latin-regular.ttf', 'resvg.wasm', 'yoga.wasm'];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.nft.json')) out.push(p);
  }
  return out;
}

// 어댑터가 쓰는 standalone 출력을 같이 만든다(어댑터가 next build 를 부를 때와 같은 환경 변수).
if (!process.argv.includes('--skip-next')) {
  execSync('npx next build', { stdio: 'inherit', env: { ...process.env, NEXT_PRIVATE_STANDALONE: 'true' } });
}

let patched = 0;
const traces = [...walk('.next/server'), ...(existsSync('.next/standalone/.next/server') ? walk('.next/standalone/.next/server') : [])];
for (const file of traces) {
  const trace = JSON.parse(readFileSync(file, 'utf8'));
  const node = trace.files.find((p) => p.endsWith('@vercel/og/index.node.js'));
  if (!node) continue;
  const base = node.slice(0, -'index.node.js'.length);
  const missing = OG_EXTRA.map((f) => base + f).filter((p) => !trace.files.includes(p));
  if (!missing.length) continue;
  trace.files.push(...missing);
  writeFileSync(file, JSON.stringify(trace));
  patched++;
}
// 어댑터는 .next/standalone 에서 파일을 가져간다. 거기에도 없으면 채운다.
const OG_DIR = 'node_modules/next/dist/compiled/@vercel/og';
const STANDALONE_OG = path.join('.next/standalone', OG_DIR);
if (existsSync(STANDALONE_OG)) {
  for (const f of OG_EXTRA) {
    const to = path.join(STANDALONE_OG, f);
    if (!existsSync(to)) copyFileSync(path.join(OG_DIR, f), to);
  }
}
console.log(`[cf-build] OG 추적 목록 보정: ${patched}개`);

run('npx opennextjs-cloudflare build --skipNextBuild');
