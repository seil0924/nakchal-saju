import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
// supabase 가 끌고 오는 node-fetch 는 서버 묶음마다 URL 표(약 260KB)를 세 벌 싣는다.
// Node 18 이상과 Workers 에는 fetch 가 내장이라 패키지의 브라우저용 파일로 바꿔 끼운다.
const NATIVE_FETCH = path.join(path.dirname(require.resolve('@supabase/node-fetch/package.json')), 'browser.js');

/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },                         // 클릭재킹 방지
  { key: 'X-Content-Type-Options', value: 'nosniff' },                     // MIME 스니핑 방지
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },    // 리퍼러 최소화
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }, // HTTPS 강제
  { key: 'Permissions-Policy', value: 'geolocation=(), microphone=(), camera=(), payment=(self)' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
];

const nextConfig = {
  reactStrictMode: true,
  webpack(config, { isServer }) {
    if (isServer) config.resolve.alias['@supabase/node-fetch'] = NATIVE_FETCH;
    return config;
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};
export default nextConfig;
