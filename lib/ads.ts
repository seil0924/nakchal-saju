// 애드센스 설정(2026-12-09).
// 게시자 번호는 공개 값이라(ads.txt 에 그대로 실린다) 기본값으로 박아 둔다. 2026-12-06 계정 검토 제출.
// 스크립트와 ads.txt 는 게시자 번호만 있으면 켜진다. 사이트 검토에도 이 둘이 필요하다.
// 광고 칸(data-ad-slot)은 애드센스 승인 뒤 만든 광고 단위 번호를 NEXT_PUBLIC_ADSENSE_SLOT_TOOL 에 넣어야 그려진다.
// 광고를 통째로 끄려면 NEXT_PUBLIC_ADSENSE_CLIENT=off.
const DEFAULT_CLIENT = 'ca-pub-7324825776777220';
const RAW_CLIENT = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? '').trim();
export const ADSENSE_CLIENT = RAW_CLIENT === 'off' ? '' : (RAW_CLIENT || DEFAULT_CLIENT);
export const ADSENSE_SLOT_TOOL = (process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL ?? '').trim();

export function adsOn(): boolean {
  return /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT);
}

// ads.txt 한 줄. ca-pub- 를 뺀 숫자 앞에 pub- 를 붙인다.
export function adsTxt(client: string = ADSENSE_CLIENT): string | null {
  const m = /^ca-pub-(\d{10,20})$/.exec(client.trim());
  return m ? `google.com, pub-${m[1]}, DIRECT, f08c47fec0942fa0\n` : null;
}
