export type QuoteNumbers = { fee: number; cost: number; hours: number; extra: number };

// 원 단위 표시 직전까지 반올림하지 않는다. 음수일 때 추가 시간이 손실을 줄인 것처럼 보이지 않게 한다.
export function compareQuote({ fee, cost, hours, extra }: QuoteNumbers) {
  if (![fee, cost, hours, extra].every(n => Number.isSafeInteger(n) && n >= 0) ||
      fee > 99999999999 || cost > 99999999999 || hours < 1 || hours > 9999 || extra > 9999) return null;
  const remaining = fee - cost;
  const planned = Math.round(remaining / hours);
  const actual = Math.round(remaining / (hours + extra));
  const additional = remaining > 0 ? Math.ceil(remaining * extra / hours) : null;
  return { remaining, planned, actual, additional };
}
