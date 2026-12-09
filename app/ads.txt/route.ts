// /ads.txt — 애드센스 판매자 확인. 게시자 번호가 없으면 404.
import { adsTxt } from '@/lib/ads';

export const dynamic = 'force-static';

export function GET() {
  const body = adsTxt();
  if (!body) return new Response('Not found', { status: 404 });
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
