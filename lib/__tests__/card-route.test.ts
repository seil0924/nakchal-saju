import { describe, expect, it } from 'vitest';
import { POST } from '@/app/api/card/route';
import { chartFromBirth } from '../engine';
import { chartFromInput } from '../preview';
import { judgeSajang, TYPES } from '../sajang';
import { TYCOONS } from '../tycoon';
import { monthNow } from '../saeun-ilgan';

const post = (body: unknown) => POST(new Request('http://localhost/api/card', { method: 'POST', body: JSON.stringify(body) }));

describe('홈 대표 카드', () => {
  it('생년월일 하나로 네 칸이 모두 채워진다', async () => {
    const r = await post({ birth: '1971-07-16', cal: 'solar', leap: false });
    expect(r.status).toBe(200);
    const j = await r.json();
    expect(j.pills).toBe('壬寅');
    expect(j.ilgan.slug).toBe('임수');
    expect(Object.values(TYPES).map(t => t.name)).toContain(j.boss.name);
    expect(j.boss.signals).toHaveLength(5);
    expect(j.boss.passed).toBe(j.boss.signals.filter((s: { ok: boolean }) => s.ok).length);
    expect(TYCOONS.map(t => t.name)).toContain(j.twin.name);
    expect(['go', 'mid', 'hold']).toContain(j.today.tone);
    expect(j.year.year).toBe(2027);
    expect(j.year.go + j.year.hold).toBeLessThanOrEqual(12);
    expect(JSON.stringify(j)).not.toMatch(/undefined|NaN/);
  });
  // 입찰하는 대표가 먼저 보는 두 줄: 앞으로 7일 중 가장 편한 평일, 지금 달과 다음 움직일 달.
  it('지금 흐름 두 줄이 채워진다', async () => {
    const j = await (await post({ birth: '1971-07-16', cal: 'solar', leap: false })).json();
    expect(j.week.label).toMatch(/^\d{1,2}월 \d{1,2}일\([월화수목금]\)$/);
    expect(['go', 'mid', 'hold']).toContain(j.week.tone);
    expect(j.month.from).toMatch(/\d{1,2}월 \d{1,2}일$/);
    expect(j.month.head).toMatch(/달$/);
    if (j.month.nextGo) expect(j.month.nextGo.from).toMatch(/\d{1,2}월 \d{1,2}일$/);
  });
  it('오늘이 든 달과 다음 움직일 달을 해가 바뀌어도 잇는다', () => {
    for (let me = 0; me < 10; me++) {
      // 2026-12-01 은 2026년 해월(입동부터 대설 전까지), 2027-01-20 은 아직 2026년 축월이다.
      const a = monthNow(me, '2026-12-01')!;
      expect(a.cur.ganji.endsWith('亥')).toBe(true);
      expect(a.cur.from).toMatch(/^11월 [78]일$/); expect(a.cur.to).toMatch(/^12월 [67]일$/);
      const b = monthNow(me, '2027-01-20')!;
      expect(b.cur.ganji.endsWith('丑')).toBe(true);
      // 열 개 천간이 열 달 안에 한 번씩 돌아오므로 다음 움직일 달은 늘 있다.
      expect(a.nextGo).not.toBeNull();
      expect(a.nextGo!.from).toMatch(/^(12월|2027년 \d{1,2}월) \d{1,2}일$/);
    }
  });
  it('없는 날짜와 빈 값은 거부한다', async () => {
    expect((await post({ birth: '1990-02-30' })).status).toBe(400);
    expect((await post({})).status).toBe(400);
  });
  it('음력 입력도 받는다', async () => {
    const r = await post({ birth: '1984-10-15', cal: 'lunar', leap: true });
    expect(r.status).toBe(200);
  });
  // 카드의 대표 유형은 /sajang 화면과 같은 답을 내야 한다. 서버(engine)와 브라우저(preview)가 따로 세운 명식이 어긋나면 안 된다.
  it('대표 유형이 /sajang 과 같다', () => {
    for (const b of ['1955-02-24', '1971-07-16', '1975-03-15', '1990-02-04', '1984-12-31', '2001-06-06']) {
      const a = judgeSajang(chartFromBirth(b, null, 'solar', false));
      const p = judgeSajang(chartFromInput(b, null, 'solar', false)!);
      expect([b, a.type.name, a.passed]).toEqual([b, p.type.name, p.passed]);
    }
  });
});

describe('복호랑이 대표 카드', () => {
  it('예시도 실제 계산을 거쳐 오행 여덟 글자와 세 주제를 제공한다', async () => {
    const j = await (await post({ birth: '1980-08-04', time: '12:00' })).json();
    expect(j.boss.name).toBe('만들어 파는 대표');
    expect(j.insights.counts).toEqual([0, 1, 2, 4, 1]);
    expect(j.insights.pillars).toHaveLength(4);
    expect(j.insights.basis).toContain('여덟');
    expect(j.partner.question).toContain('수정 요청');
    expect(j.partner.tip).toContain('한 분');
    expect(j.insights.topics.every((t: { body: string }) => t.body.length > 0)).toBe(true);
    expect(JSON.stringify(j)).not.toMatch(/1980-08-04|12:00|undefined|NaN/);
  });

  it.each([null, '', undefined])('시간이 없으면 세 기둥 여섯 글자만 센다 (%s)', async time => {
    const j = await (await post({ birth: '1980-08-04', time })).json();
    expect(j.insights.pillars).toHaveLength(3);
    expect(j.insights.counts.reduce((a: number, b: number) => a + b, 0)).toBe(6);
    expect(j.insights.basis).toContain('여섯');
  });

  it('음력 윤달과 시각을 모두 반영한다', async () => {
    const j = await (await post({ birth: '1984-10-15', time: '00:00', cal: 'lunar', leap: true })).json();
    expect(j.insights.counts).toEqual(chartFromBirth('1984-10-15', '00:00', 'lunar', true).dist);
  });

  it.each(['24:00', '12:61', '9:1', 1200])('잘못된 시각 %s 은 거절한다', async time => {
    expect((await post({ birth: '1980-08-04', time })).status).toBe(400);
  });

  it('미래 날짜와 존재하지 않는 윤달은 거절한다', async () => {
    expect((await post({ birth: '2099-01-01' })).status).toBe(400);
    expect((await post({ birth: '1984-01-01', cal: 'lunar', leap: true })).status).toBe(400);
  });
});
