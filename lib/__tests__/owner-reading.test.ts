import { firstOffers } from '../owner-reading';
import { expect, it } from 'vitest';
import { computeReport } from '../report';
import { chartFromBirth } from '../engine';
import { interpretChart } from '../saju-interpretation';
import { contracts, ownerScenes } from '../owner-reading';
import { POST } from '../../app/api/card/route';

it('홈에서 시작한 질문이 대표 사주에서 풀리고 금전운과 사업운의 상세 예시는 구매 후에만 보인다', async () => {
  const input = { birth: '1993-09-24', cat: 'daepyo' };
  const card = await (await POST(new Request('https://example.org/api/card', { method: 'POST', body: JSON.stringify(input) }))).json();
  const free = computeReport(input, 0, 2026);
  const paid = computeReport(input, 2, 2026);
  expect(card.boss.question).toContain('견적');
  expect(card.insights.pillars).toEqual(['癸酉', '辛酉', '戊申']);
  expect(card.insights.topics.map(t => t.name)).toEqual(['일하는 방식', '금전운', '사업 기질']);
  expect(card.insights.topics[1].question).toEqual(free.hero.headline);
  expect(card.insights.topics[1].basis).toContain('식상생재');
  expect(card.insights.topics[2].body).toContain('상관');
  for (const scene of ownerScenes(interpretChart(chartFromBirth(input.birth, null)))) {
    for (const detail of [scene.example, scene.check, scene.trial]) expect(JSON.stringify(card)).not.toContain(detail);
  }
  expect(free.sections.find(s => s.mk === '器')?.html).toContain('상관은 익숙한 방식');
  expect(free.sections.find(s => s.mk === '器')?.html).toContain(card.boss.question);
  expect(free.sections.find(s => s.mk === '診')?.html).toContain('식상생재');
  expect(paid.sections.find(s => s.mk === '財')?.html).toContain(free.hero.headline);
  expect(paid.sections.find(s => s.mk === '財')?.html).toContain('기본 수정 1회');
  expect(paid.sections.find(s => s.mk === '方')?.html).toContain('실무 교육');
  expect(JSON.stringify(free)).not.toMatch(/기본 수정 1회|직접 해 달라는 문의/);
});

it('동률인 성향도 빠짐없이 사업과 정산 사례로 이어진다', () => {
  const groups = new Set<string>();
  let ties = 0;
  const dates = Array.from({ length: 28 }, (_, i) => '1980-05-' + String(i + 1).padStart(2, '0'));
  for (const birth of [...dates, '1994-11-03', '1994-11-11']) {
    const a = interpretChart(chartFromBirth(birth, null));
    const scenes = ownerScenes(a);
    if (scenes.length > 1) ties++;
    expect(scenes.map(r => r.group)).toEqual(a.themes.map(t => t.group));
    const report = computeReport({ birth, cat: 'daepyo' }, 2);
    for (const r of scenes) {
      groups.add(r.group);
      expect(report.sections.find(s => s.mk === '財')?.html).toContain(r.check);
      expect(report.sections.find(s => s.mk === '方')?.html).toContain(r.trial);
    }
  }
  expect(groups.size).toBe(5);
  expect(ties).toBeGreaterThan(0);
});

it('홈에서 고른 질문을 구매 전후 같은 리포트 상단과 해당 장에 연결한다', async () => {
  const base = { birth: '1980-08-04', time: '12:00', cat: 'daepyo' };
  const card = await (await POST(new Request('https://example.org/api/card', { method: 'POST', body: JSON.stringify(base) }))).json();
  for (const [focusId, mk, question] of [
    ['card-money', '財', card.insights.topics[1].question],
    ['card-business', '方', card.insights.topics[0].question],
    ['card-contract', '決', card.contract.question],
    ['card-partner', '人', card.partner.question],
  ]) {
    const free = computeReport({ ...base, focusId }, 0);
    const paid = computeReport({ ...base, focus: free.focus }, 2);
    expect(free.hero.headline).toBe(question);
    expect(paid.hero.headline).toBe(question);
    expect(free.focus).toMatchObject({ id: focusId, mk, open: false });
    expect(paid.focus).toMatchObject({ id: focusId, mk, open: true });
  }
});

it('네 가지 카드에서 선택한 주제만 한 문단 발췌하고 후속 사례는 구매 후에 노출한다', () => {
  const groups = new Set<string>();
  for (let day = 1; day <= 28; day++) {
    const birth = '1980-05-' + String(day).padStart(2, '0');
    const chart = chartFromBirth(birth, null);
    const a = interpretChart(chart);
    const scenes = ownerScenes(a);
    scenes.forEach(s => groups.add(s.group));
    for (const [focusId, sectionMk] of [['card-contract','決'], ['card-money','財'], ['card-business','方'], ['card-partner','人']]) {
      const input = { birth, cat: 'daepyo', focusId };
      const free = computeReport(input, 0);
      const premium = computeReport(input, 2);
      const preview = free.purchasePreview!;
      expect(preview.sectionMk).toBe(sectionMk);
      expect(preview.reason).toContain('시주 제외');
      expect(preview.excerpt.length).toBeGreaterThan(15);
      expect(free.sections.find(s => s.mk === sectionMk)?.html).toBe('');
      expect(premium.sections.find(s => s.mk === sectionMk)?.html).toContain(preview.excerpt);
      expect(premium.purchasePreview).toBeNull();
      for (const r of scenes) {
        expect(JSON.stringify(free)).not.toContain(contracts[r.group].ask);
        expect(premium.sections.find(s => s.mk === '決')?.html).toContain(contracts[r.group].ask);
        expect(JSON.stringify(free)).not.toContain(r.trial);
        expect(JSON.stringify(free)).not.toContain(firstOffers[r.group].pitch);
        expect(premium.sections.find(s=>s.mk==='方')?.html).toContain(firstOffers[r.group].pitch);
        expect(JSON.stringify(free)).not.toContain(r.check);
        expect(JSON.stringify(free)).not.toContain(r.example);
      }
    }
  }
  expect(groups.size).toBe(5);
});

it('확장과 채용은 현재 사주 연도부터 세 해를 읽고 별도 결제 없이 대표 사주에 포함한다', () => {
  for (let day=1; day<=28; day++) {
    const base = { birth: '1980-03-'+String(day).padStart(2,'0'), cat: 'daepyo', focusId:'card-growth' };
    const free = computeReport(base,0);
    const paid = computeReport({...base,focus:free.focus},2);
    const chapter = paid.sections.find(s=>s.mk==='士')!;
    expect(free.purchasePreview?.sectionMk).toBe('士');
    expect(paid.book?.advice.preview).toEqual(free.purchasePreview?.advice);
    expect(paid.book?.advice.preview.first).toEqual(free.purchasePreview?.excerpt);
    expect(paid.book?.advice.steps[1]).toContain(paid.rhythm!.years[1].year + '년');
    expect(free.hero.headline).toBe(free.focus?.question);
    expect(free.sections.find(s=>s.mk==='士')?.html).toBe('');
    expect(paid.focus?.open).toBe(true);
    expect(chapter.html).toContain(free.purchasePreview!.excerpt);
    for (const y of paid.rhythm!.years.slice(0,3)) {
      expect(chapter.html).toContain(y.year+'년 '+y.name);
      expect(chapter.html).toContain('천간 '+y.star+' · 지지 본기 '+y.branchStar);
    }
    expect(computeReport({...base,focusId:'card-money'},2).sections.find(s=>s.mk==='士')?.html).toBe(chapter.html);
  }
});
