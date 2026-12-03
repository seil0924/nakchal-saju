import { describe, expect, it } from 'vitest';
import { POST } from '@/app/api/business/route';
import { BUSINESS_TOPICS, isBusinessSheet, type BusinessTopic } from '../business-reading';
import { computeReport } from '../report';
import { relatedSolarDate } from '../reading-input';
import { firstReadingSection } from '../reading-focus';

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
