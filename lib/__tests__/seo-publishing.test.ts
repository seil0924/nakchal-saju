import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as directory } from '../../app/llms.txt/route';
import { GET as summaries } from '../../app/llms-full.txt/route';
import sitemap from '../../app/sitemap';
import { getAllColumns } from '../column';

vi.mock('../reviews-db', () => ({ listPublicReviews: vi.fn(async () => ({ rows: [] })) }));
afterEach(() => vi.useRealTimers());

describe('공개 검색 문서', () => {
  it('AI 안내의 칼럼 수는 예약 발행 전후의 공개 목록과 일치한다', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-02T08:59:00+09:00'));
    const before = getAllColumns();
    expect(await directory().text()).toContain(`칼럼 ${before.length}편`);
    vi.setSystemTime(new Date('2026-12-02T09:01:00+09:00'));
    const after = getAllColumns();
    expect(after.length).toBe(before.length + 1);
    expect(await directory().text()).toContain(`칼럼 ${after.length}편`);
    expect(await summaries().text()).toContain('칼럼 전체 본문은 각 항목의 원문 링크에서 확인');
  });

  it('내용이 그대로면 사이트맵 재생성만으로 수정일이 바뀌지 않는다', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T12:00:00+09:00'));
    const first = await sitemap();
    vi.setSystemTime(new Date('2026-12-21T13:00:00+09:00'));
    expect(await sitemap()).toEqual(first);
    expect(first.find(x => x.url.endsWith('/product/daepyo'))?.lastModified).toBeUndefined();
    const changed = first.find(x => x.url.endsWith('/column/hoesa-saju-gijunil'));
    expect(changed?.lastModified).toBe('2026-12-21');
  });
});

describe('오전과 오후의 발행 경계', () => {
  it.each(['2026-12-21T09:00','2026-12-21T18:00','2027-01-01T09:00','2027-01-01T18:00','2027-01-25T09:00'])(
    '%s 한국시간에 목록·원문·피드·검색 문서가 함께 바뀐다', async slot => {
      const { GET: feed } = await import('../../app/rss.xml/route');
      const { GET: latest } = await import('../../app/api/recent/route');
      const { getColumn } = await import('../column');
      const at = slot+':00+09:00';
      vi.useFakeTimers();
      vi.setSystemTime(new Date(at));
      const posts = getAllColumns();
      const {slug,title,publishedAt} = posts[0];
      const path = '/column/'+slug;
      expect(publishedAt).toBe(at);
      expect(getColumn(slug)?.html).toBeTruthy();
      expect((await latest().json()).items[0].slug).toBe(slug);
      expect((await sitemap()).some(x=>x.url.endsWith(path))).toBe(true);
      expect(await summaries().text()).toContain(title);
      const rss=(await (await feed()).text()).split('<item>')[1];
      expect(rss).toContain(path);
      expect(rss).toContain('<pubDate>'+new Date(at).toUTCString()+'</pubDate>');
      vi.setSystemTime(Date.parse(at)-1);
      expect(getAllColumns()).toHaveLength(posts.length-1);
      expect(getColumn(slug)).toBeNull();
      expect((await sitemap()).some(x=>x.url.endsWith(path))).toBe(false);
      expect(await summaries().text()).not.toContain(path+'\n');
      expect(await (await feed()).text()).not.toContain(path+'</link>');
    },30000);
});
