import { afterEach, describe, expect, it, vi } from 'vitest';
import { bidCheckReading } from '../bid-check';
import { chartFromBirth } from '../engine';
import { BID_CHECK, firstReadingSection } from '../reading-focus';
import { computeReport } from '../report';
import { saveReport, getReport, createOrder, confirmOrder, unlockLevel } from '../store';

const input = { birth: '1971-07-16', cat: 'sajeong', focusId: BID_CHECK.id };
const chart = chartFromBirth(input.birth, null);
afterEach(() => vi.useRealTimers());

describe('사정률의 입찰 점검 질문', () => {
  it.each([
    ['재입찰', '지난 공고와 달라진 조건'],
    ['기술평가 중심', '평가 항목을 뒷받침할 자료'],
    ['저가경쟁 심함', '합계를 맞추며 빠뜨린 비용'],
    ['첫 도전', '제출 뒤 남는 접수 기록'],
    ['수의계약', '말로 맞춘 일의 범위'],
  ])('%s의 무료 답과 유료 첫 문단은 같은 점검을 다룬다', (condition, title) => {
    const data = { ...input, situation: '관급 공사 · ' + condition };
    const free = computeReport(data, 0);
    const paid = computeReport({ ...data, focus: free.focus }, 1);
    expect(free.focus).toMatchObject({ ...BID_CHECK, open: false, answer: expect.any(String) });
    expect(free.purchasePreview).toMatchObject({ question: BID_CHECK.question, sectionMk: BID_CHECK.mk, excerptTitle: title });
    expect(free.purchasePreview!.reason).toContain(condition);
    expect(free.sections[firstReadingSection(free.sections, free.focus)].mk).toBe('率');
    expect(free.sections.find(s => s.mk === BID_CHECK.mk)!.html).toBe('');
    const chapter = paid.sections[firstReadingSection(paid.sections, paid.focus)];
    expect(chapter.mk).toBe(BID_CHECK.mk);
    expect(chapter.html).toContain(`<h3>${title}</h3><p>${free.purchasePreview!.excerpt}</p>`);
    const lastStep = chapter.html.match(/<h3>제출 직전에<\/h3><p>([^<]+)<\/p>/)![1];
    expect(JSON.stringify(free)).not.toContain(lastStep);
    expect(chapter.html.indexOf(lastStep)).toBeLessThan(chapter.html.indexOf('class="choil"'));
    expect(paid.focus).toEqual({ ...free.focus, open: true });
    expect(paid.purchasePreview).toBeNull();
  });

  it('상황을 생략하면 명식에 따라 먼저 볼 항목을 고르고, 고른 상황 안에서도 성향 풀이가 달라진다', () => {
    const answers = new Set<string>(), habits = new Set<string>();
    for (let d = 1; d <= 28; d++) {
      const c = chartFromBirth(`1971-07-${String(d).padStart(2, '0')}`, null);
      answers.add(bidCheckReading(c, '').answer);
      habits.add(bidCheckReading(c, '재입찰').preview.next[1]);
    }
    expect(answers.size).toBe(5);
    expect(habits.size).toBe(5);
    expect(bidCheckReading(chart, '아직 미정')).toEqual(bidCheckReading(chart, ''));
    expect(bidCheckReading(chart, '재입찰이 걱정됨')).toEqual(bidCheckReading(chart, ''));
  });

  it('한국 날짜가 달라진 뒤 구매하거나 보관함을 열어도 처음의 점검을 먼저 읽는다', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T14:58:00Z'));
    const data = { ...input, birth: '1979-06-01', cal: 'lunar', leap: true, time: null } as const;
    const free = computeReport(data, 0);
    const { id } = await saveReport({ ...data, focus: free.focus });
    const { paymentId } = await createOrder(id, 990, 2);
    vi.setSystemTime(new Date('2027-01-01T00:00:00Z'));
    await confirmOrder(paymentId, 990);
    const restored = computeReport((await getReport(id))!, await unlockLevel(id));
    expect(restored.focus).toEqual({ ...free.focus, open: true });
    expect(restored.sections[firstReadingSection(restored.sections, restored.focus)].html).toContain(free.purchasePreview!.excerpt);
    expect(restored.purchasePreview).toBeNull();
  });

  it('날짜를 묻던 리포트의 질문과 길일별 시진 본문을 보존한다', () => {
    const legacy = { ...input, focusId: 'preview' };
    const free = computeReport(legacy, 0);
    expect(free.focus?.question).toContain('어느 시간대');
    const paid = computeReport({ ...legacy, focus: free.focus }, 2);
    expect(paid.focus?.question).toBe(free.focus?.question);
    const chapter = paid.sections[firstReadingSection(paid.sections, paid.focus)];
    expect(chapter.html).toContain('길일마다 유리한 시진');
    expect(chapter.html).not.toContain('성향에 맞는 확인 습관');
  });
});
