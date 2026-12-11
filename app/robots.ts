import type { MetadataRoute } from 'next';
const BASE = 'https://nakchalsaju.com';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // 공개 페이지와 검색·공유용 OG 이미지를 수집할 수 있도록 허용한다.
      {
        userAgent: '*',
        allow: ['/', '/api/og$', '/api/og?'],
        disallow: ['/api/', '/admin', '/mypage', '/vault', '/login', '/report/'],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  };
}
