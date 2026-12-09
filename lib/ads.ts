// 애드센스 설정(2026-12-09). 값이 비어 있으면 광고 코드는 한 줄도 나가지 않는다.
// Vercel 환경 변수에 NEXT_PUBLIC_ADSENSE_CLIENT(ca-pub-…)를 넣어야 스크립트, 광고 칸, ads.txt가 켜진다.
// 칸 번호(data-ad-slot)는 애드센스에서 만든 광고 단위 번호다. 없으면 그 칸은 그리지 않는다.
export const ADSENSE_CLIENT = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? '').trim();
export const ADSENSE_SLOT_TOOL = (process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL ?? '').trim();

export function adsOn(): boolean {
  return /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT);
}

// ads.txt 한 줄. ca-pub- 를 뺀 숫자 앞에 pub- 를 붙인다.
export function adsTxt(client: string = ADSENSE_CLIENT): string | null {
  const m = /^ca-pub-(\d{10,20})$/.exec(client.trim());
  return m ? `google.com, pub-${m[1]}, DIRECT, f08c47fec0942fa0\n` : null;
}
