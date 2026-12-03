import { describe, expect, it } from 'vitest';
import { POST } from '@/app/api/business/route';
import { BUSINESS_TOPICS, isBusinessSheet, type BusinessTopic } from '../business-reading';
import { computeReport } from '../report';
import { relatedSolarDate } from '../reading-input';
import { firstReadingSection } from '../reading-focus';
import { PARTNER_EXCERPT, PARTNER_QUESTIONS, type Partnership } from '../partnership-reading';

const birth = '1968-06-12';
const request = (data: object) => POST(new Request('http://localhost/api/business', {
  method: 'POST', body: JSON.stringify({ birth, cal: 'solar', leap: false, topic: 'annual', ...data }),
}));

describe('대표님 사업운 한 장', () => {
  it('세 질문의 답은 다르고 같은 대표의 강점은 일치한다', async () => {
    const sheets = await Promise.all(Object.keys(BUSINESS_TOPICS).map(async topic => (await request({ topic })).json()));
    expect(sheets.every(isBusinessSheet)).toBe(true);
    expect(new Set(sheets.map(s => s.answer)).size).toBe(3);
    expect(new Set(sheets.map(s => s.strong)).size).toBe(1);
    expect(sheets.every(s => !('birth' in s))).toBe(true);
  });
  it('음력 윤달과 양력 환산일의 결과가 일치한다', async () => {
    const lunar = '1984-10-15';
    const first = await request({ birth: lunar, cal: 'lunar', leap: true });
    expect(first.status).toBe(200);
    const second = await request({ birth: relatedSolarDate(lunar, 'lunar', true) });
    expect(await first.json()).toEqual(await second.json());
  });
  it('없는 윤달과 정의되지 않은 질문을 거부한다', async () => {
    expect((await request({ birth: '1984-09-15', cal: 'lunar', leap: true })).status).toBe(400);
    expect((await request({ topic: '__proto__' })).status).toBe(400);
  });
  it('같은 대표 유형이라도 공정 조정과 먼저 실행하는 기질을 구별해 풀이한다', async () => {
    const sheets = await Promise.all(['1968-05-15', '1971-07-16'].map(async sample =>
      (await request({ birth: sample, topic: 'partner' })).json()));
    expect(sheets.every(isBusinessSheet)).toBe(true);
    expect(sheets[0].name).toBe(sheets[1].name);
    expect(sheets.map(s => s.partnership.focusId)).toEqual(['partner-change', 'partner-handover']);
    for (const field of ['detail', 'action', 'basis'] as const) {
      expect(sheets[0].partnership[field]).not.toBe(sheets[1].partnership[field]);
    }
    expect(sheets[0].answer).not.toBe(sheets[1].answer);
    const { partnership, ...savedBeforeChange } = sheets[0];
    expect(isBusinessSheet(savedBeforeChange)).toBe(true);
    expect(isBusinessSheet({ ...savedBeforeChange, partnership: { ...partnership, focusId: 'other' } })).toBe(false);
  });
  it.each([
    [{ partner: '1964-11-04' }, '同'], [{ ally: '1998-04-17' }, '協'],
  ] as const)('맞춤 후속 질문을 상대에 맞는 궁합 본문까지 이어 준다', async (dates, mk) => {
    const { partnership } = await (await request({ birth: '1968-05-15', topic: 'partner' })).json() as { partnership: Partnership };
    const input = { birth: '1968-05-15', cat: 'gunghap', focusId: partnership.focusId, ...dates };
    const free = computeReport(input, 0);
    expect(free.focus).toEqual({ id: partnership.focusId, question: PARTNER_QUESTIONS[partnership.focusId], mk, open: false });
    const full = computeReport({ ...input, focus: free.focus }, 2);
    const first = full.sections[firstReadingSection(full.sections, full.focus)];
    expect(full.focus).toEqual({ ...free.focus, open: true });
    expect(first.mk).toBe(mk);
    if (mk === '協') expect(first.html).toContain(PARTNER_EXCERPT);
  });
  it.each([
    ['annual', {}, '曆年'], ['schedule', {}, '曆詳'],
    ['partner', { partner: '1964-11-04' }, '同'], ['partner', { ally: '1998-04-12' }, '協'],
  ] as const)('%s 질문이 무료 결과와 상세 풀이의 같은 장으로 이어진다', (key, dates, mk) => {
    const topic = BUSINESS_TOPICS[key as BusinessTopic];
    const input = { name: '대표', birth, cat: topic.cat, focusId: key, ...dates };
    const free = computeReport(input, 0);
    expect(free.focus).toMatchObject({ question: topic.question, mk, open: false });
    const full = computeReport({ ...input, focus: free.focus }, 2);
    expect(full.focus?.open).toBe(true);
    expect(full.sections[firstReadingSection(full.sections, full.focus)].mk).toBe(mk);
  });
});
