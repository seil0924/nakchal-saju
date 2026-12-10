// 입찰 마감일까지 넣을 날(2026-12-09).
// 마감일은 발주처가 정한다. 대표님이 고를 수 있는 건 '오늘부터 마감까지 며칠 중 언제 넣을까'뿐이다.
// 그래서 카드에 마감일을 넣으면 그 사이 평일을 하루씩 보여 주고 가장 편한 날을 짚는다.
// 날마다의 판정은 /api/card 가 내려 준 30일치(lib/today-ilgan daySignal)를 그대로 쓴다. 여기는 엔진을 부르지 않는다(브라우저에서 돈다).
import type { Tone } from './ilgan';

export type WinDay = { ymd: string; label: string; short: string; tone: Tone; weekend: boolean; holiday: string | null; hours: number };
export type Bid = { id: string; name: string; deadline: string };
export type BidView = {
  bid: Bid; dday: number; days: WinDay[]; open: WinDay[]; best: WinDay[];
  beyond: boolean;   // 마감일이 받아 둔 30일보다 멀다
  compare: string[]; // 유료 '후보 날짜 비교'로 넘길 날(순위 위에서 셋)
  line: string;
};

export const BID_KEY = 'nv:bids';
export const BID_MAX = 8;
const RANK: Record<Tone, number> = { go: 0, mid: 1, hold: 2 };

export function daysBetween(a: string, b: string): number {
  const t = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 86400000);
}

// 오늘(today)부터 마감일까지. 평일·공휴일 아닌 날 가운데 넣기 편한 날 → 맞는 시진 많은 날 → 이른 날 순으로 둘을 고른다.
export function bidView(bid: Bid, days: WinDay[], today: string): BidView {
  const dday = daysBetween(today, bid.deadline);
  const win = days.filter(d => d.ymd >= today && d.ymd <= bid.deadline);
  const last = days[days.length - 1]?.ymd ?? today;
  const beyond = bid.deadline > last;
  const open = win.filter(d => !d.weekend && !d.holiday);
  const ranked = [...open].sort((a, b) => (RANK[a.tone] - RANK[b.tone]) || (b.hours - a.hours) || a.ymd.localeCompare(b.ymd));
  const best = ranked.filter((d, i, arr) => i === 0 || d.tone === arr[0].tone).slice(0, 2);
  // 미루는 날은 비교에 넣지 않는다. 그런 날밖에 없으면 남은 날로 채운다.
  const light = ranked.filter(d => d.tone !== 'hold');
  const compare = (light.length >= 2 ? light : ranked).slice(0, 3).map(d => d.ymd).sort();
  const say = (ds: WinDay[]) => ds.map(d => d.ymd === today ? `오늘 ${d.label}` : d.label).join(', ');
  let line: string;
  if (dday < 0) line = '마감이 지났습니다.';
  else if (!open.length) line = '마감까지 남은 평일이 없습니다. 주말·공휴일에 넣어야 한다면 날보다 서류를 한 번 더 확인하세요.';
  else if (best[0].tone === 'go') line = `${say(best)}이 가장 편합니다.`;
  else if (best[0].tone === 'mid') line = `넣기 편한 날은 없고, ${say(best)}이 무난합니다.`;
  else line = '남은 평일이 모두 무거운 편입니다. 날을 고르기보다 금액과 서류를 한 번 더 확인하는 쪽을 권합니다.';
  if (beyond && dday >= 0) line += ' 30일 넘는 날은 아직 보이지 않습니다.';
  return { bid, dday, days: win, open, best, beyond, compare, line };
}

export function readBids(raw: string | null, today: string): Bid[] {
  try {
    const a = JSON.parse(raw || '[]');
    if (!Array.isArray(a)) return [];
    return a.filter((b): b is Bid => b && typeof b.id === 'string' && typeof b.name === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.deadline))
      .filter(b => b.deadline >= today)
      .sort((x, y) => x.deadline.localeCompare(y.deadline))
      .slice(0, BID_MAX);
  } catch { return []; }
}

export function bidError(name: string, deadline: string, today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return '마감일을 골라 주세요.';
  if (deadline < today) return '이미 지난 날짜입니다.';
  if (daysBetween(today, deadline) > 120) return '넉 달 안의 마감일만 넣을 수 있습니다.';
  if (name.length > 40) return '공고 이름은 40자까지 적어 주세요.';
  return null;
}
