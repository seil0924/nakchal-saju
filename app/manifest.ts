import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '낙찰사주 | 사장님을 위한 사업 운세',
    short_name: '낙찰사주',
    description: '복호랑이와 함께 보는 사업운, 금전운, 계약운과 동업운.',
    start_url: '/?utm_source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    lang: 'ko',
    categories: ['business', 'productivity', 'lifestyle'],
    icons: [
      { src: '/brand/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/brand/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/brand/pwa-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: '오늘의 투찰 택일', short_name: '투찰 택일', url: '/reading?cat=sajeong' },
      { name: '택일: 좋은 날 고르기', short_name: '택일', url: '/taekil' },
      { name: '보관함', short_name: '보관함', url: '/vault' },
    ],
  };
}

