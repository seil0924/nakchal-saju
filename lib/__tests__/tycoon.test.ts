import { describe, it, expect } from 'vitest';
import {
  matchTycoon, tyProfile, TYCOONS, PROFILE,
  TYPE_NAME, TYPE_DESC, TYPE_GOOD, TYPE_RISK, TYPE_MYEONG, TYPE_USER, TYPE_BIZ, TYPE_HOPE, TYPE_WAY,
} from '../tycoon';
import { compute } from '../engine';

describe('matchTycoon — 거장 매칭 로직', () => {
  it('결정론적', () => {
    const c = compute(1980, 5, 15, 14);
    expect(matchTycoon(c)).toEqual(matchTycoon(c));
  });
  it('matched 배열 길이 == count', () => {
    const r = matchTycoon(compute(1975, 11, 3, null));
    expect(r.matched).toHaveLength(r.count);
  });
  it('level 은 count 임계값과 일치 (>=3 twin, ==2 near, else none)', () => {
    const r = matchTycoon(compute(1990, 2, 4, 10));
    const expected = r.count >= 3 ? 'twin' : r.count === 2 ? 'near' : 'none';
    expect(r.level).toBe(expected);
  });
  it('거장 본인 명식으로 매칭하면 twin (자기 특질 전부 일치)', () => {
    const t0 = TYCOONS[0];
    const [y, m, d] = t0.born.split('-').map(Number);
    const r = matchTycoon(compute(y, m, d, null));
    expect(r.count).toBeGreaterThanOrEqual(3);
    expect(r.level).toBe('twin');
  });
  it('반환 구조: pills 문자열, el 0~4, tyDist 5칸', () => {
    const r = matchTycoon(compute(1980, 5, 15, null));
    expect(typeof r.pills).toBe('string');
    expect(r.el).toBeGreaterThanOrEqual(0);
    expect(r.el).toBeLessThan(5);
    expect(r.tyDist).toHaveLength(5);
  });
});

describe('tyProfile — 거장 프로필 조회', () => {
  it('존재하는 키는 프로필, 없는 키는 null', () => {
    const key = Object.keys(PROFILE)[0];
    expect(tyProfile(key)).toBe(PROFILE[key]);
    expect(tyProfile('__없는거장__')).toBeNull();
  });
});

describe('TYPE_* 유형 카피 배열', () => {
  it('모든 유형 배열은 5개(오행 대응)', () => {
    for (const arr of [TYPE_NAME, TYPE_DESC, TYPE_GOOD, TYPE_RISK, TYPE_MYEONG, TYPE_USER, TYPE_BIZ, TYPE_HOPE, TYPE_WAY])
      expect(arr).toHaveLength(5);
  });
});

describe('TYCOONS 데이터 무결성', () => {
  it('모든 거장은 필수 필드 + 유효 생일(YYYY-MM-DD)', () => {
    expect(TYCOONS.length).toBeGreaterThan(0);
    for (const t of TYCOONS) {
      expect(t.name).toBeTruthy();
      expect(t.en).toBeTruthy();
      expect(t.born).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

// 거장 상세 페이지의 '그 자리에서 견주기'(2026-10-21)
describe('compareTycoon', () => {
  it('여섯 부호를 겹침/다름으로 돌려주고, 겹친 수와 순위가 맞는다', async () => {
    const { compareTycoon, TYCOONS } = await import('../tycoon');
    const { compute } = await import('../engine');
    const c = compute(1971, 7, 16, null);
    const r = compareTycoon(c, TYCOONS[0].name)!;
    expect(r.rows.length).toBe(6);
    expect(r.count).toBe(r.rows.filter(x => x.same).length);
    expect(r.rank).toBeGreaterThanOrEqual(1);
    expect(r.rank).toBeLessThanOrEqual(r.total);
    expect(r.total).toBe(TYCOONS.length);
  });
  it('자기 자신과 견주면 여섯 개가 다 겹치고 1등이다', async () => {
    const { compareTycoon, TYCOONS } = await import('../tycoon');
    const { compute } = await import('../engine');
    const t = TYCOONS[3]; const [y, m, d] = t.born.split('-').map(Number);
    const r = compareTycoon(compute(y, m, d, null), t.name)!;
    expect(r.count).toBe(6);
    expect(r.rank).toBe(1);
  });
  it('없는 이름이면 null', async () => {
    const { compareTycoon } = await import('../tycoon');
    const { compute } = await import('../engine');
    expect(compareTycoon(compute(1971, 7, 16, null), '없는사람')).toBeNull();
  });
});

describe('사업가 테스트', () => {
  it('시주를 제외하고 여섯 글자끼리 비교하되 원래 명식은 유지한다', async () => {
    const { threePillars, shortlist, isKorean, compareTycoon } = await import('../tycoon');
    for (let d=1;d<=28;d++) {
      const chart = compute(1987, 5, d, 10);
      const orig = [...chart.dist];
      const c = threePillars(chart);
      expect(c.dist.reduce((a,b)=>a+b)).toBe(6);
      expect(chart.dist).toEqual(orig);
      const picks = shortlist(chart);
      expect(picks.all[0]).toMatchObject(matchTycoon(c));
      expect(picks.korea[0]).toMatchObject(matchTycoon(c,isKorean));
      expect(picks.korea.every(m=>isKorean(m.tycoon))).toBe(true);
      expect(picks.global.every(m=>!isKorean(m.tycoon))).toBe(true);
      for (const list of [picks.all,picks.korea,picks.global]) {
        expect(new Set(list.map(m=>m.name)).size).toBe(3);
        expect(list[0].count).toBeGreaterThanOrEqual(list[1].count);
        for (const item of list) {
          expect(item.rows.filter(r=>r.same)).toHaveLength(item.count);
          expect(item.matched).toHaveLength(item.count);
          if (item.count===picks.all[0].count) expect(item.rank).toBe(1);
        }
      }
      expect(picks.all[1]).toMatchObject(compareTycoon(c,picks.all[1].name)!);
      expect(shortlist(c,picks.all[2].slug).challenge).toEqual(picks.all[2]);
    }
  });
  it('동률 오행을 모두 표시하고 신살 없음끼리는 일치로 세지 않는다', async () => {
    const { shortlist } = await import('../tycoon');
    const chart = compute(1980, 3, 4, null);
    const tie = shortlist({...chart, dist:[2,2,1,1,0]}).all[0];
    expect(tie.rows.find(r=>r.key==='strong')?.me).toBe('木·火');
    expect(tie.rows.find(r=>r.key==='weak')?.me).toBe('水');
    for (const t of TYCOONS) {
      const [y,m,d] = t.born.split('-').map(Number);
      const item=shortlist(compute(y,m,d,null),t.name).challenge!;
      const last=item.rows[5];
      expect(last.same).toBe(last.me!=='없음');
    }
  });
  it('홈과 같은 명식을 비교하고 없는 날짜나 잘못된 윤달을 거절한다', async () => {
    const { POST } = await import('../../app/api/twin/route');
    const { POST: home } = await import('../../app/api/card/route');
    const request = (body: unknown) => new Request('http://localhost/api/twin', {method:'POST',body:JSON.stringify(body)});
    for (const params of [{birth:'2001-02-29'},{birth:'2100-01-01'},{cal:'etc'},{time:'25:00'},{leap:true},{cal:'lunar',leap:true,birth:'1980-01-01'}]) {
      expect((await POST(request({birth:'1980-10-20',...params}))).status).toBe(400);
    }
    for (const time of ['00:01','12:34','23:58']) {
      const input={birth:'1988-08-20',city:'여수',time};
      const card=await (await home(request(input))).json();
      const twin=await (await POST(request(input))).json();
      expect(twin.picks.all[0].name).toBe(card.twin.name);
      expect(twin.myDist.reduce((a:number,b:number)=>a+b)).toBe(6);
      expect(twin.vs).toBeNull();
    }
  });
});
