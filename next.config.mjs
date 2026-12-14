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
  // App Router 에서는 안 쓰는 font-manifest(430KB)가 Cloudflare 워커에 통째로 실린다.
  // 무료 워커 한도(압축 3MB)를 넘겨서 끈다 (2026-12-09). 글꼴은 layout 의 <link> 로 그대로 받는다.
  optimizeFonts: false,
  // PDF 는 브라우저에서 만든다 (lib/report-pdf.ts). 단추 컴포넌트가 서버에서도 그려지면서 pdfkit 브라우저 묶음(2.5MB)이
  // 서버 쪽에도 끌려 들어와 워커 한도를 넘긴다. 서버 묶음에서는 빈 모듈로 바꾼다 (누를 때만 부르니 서버에서는 안 쓴다).
  webpack(config, { isServer }) {
    if (isServer) {
      config.resolve.alias = { ...config.resolve.alias, 'pdfkit/js/pdfkit.standalone': false, [new URL('./lib/report-pdf.ts', import.meta.url).pathname]: false };
    }
    return config;
  },
  async redirects() {
    return [{ source: "/tiger.html", destination: "/", permanent: false }];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};
export default nextConfig;
