import { isPurpose, parseCands, type BigyoPurpose } from './bigyo-input';

const KEY = 'nakchalsaju:date-shortlist';

export function saveDateShortlist(purpose: BigyoPurpose, dates: string[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ purpose, dates: parseCands(dates) }));
  } catch { /* 날짜를 다시 고르는 화면은 브라우저 저장 없이도 열린다. */ }
}

export function takeDateShortlist(purpose: string): string[] {
  if (!isPurpose(purpose)) return [];
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return [];
    const saved = JSON.parse(raw) as { purpose?: unknown; dates?: unknown };
    if (saved?.purpose !== purpose) return [];
    sessionStorage.removeItem(KEY);
    return parseCands(saved.dates);
  } catch {
    return [];
  }
}
