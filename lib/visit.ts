import { isAction, validPost, type Action } from './blog-events';
import { isSrc, srcOf, SRC_LABEL, type Src } from './track-src';
import { isKind, isViewSlug, type Kind } from './view-routes';

export const VISIT_KIND = 'visit_v1';
export const LIFE = 30 * 86400000;
export const IDLE = 30 * 60000;
const extra = { naver_cafe: '네이버 카페', naver_blog: '네이버 블로그', naver_search: '네이버 검색' };
export type Channel = Src | keyof typeof extra;
export const CHANNEL: Record<Channel, string> = { ...SRC_LABEL, ...extra };
export function channelOf(ref: string, search: string): Channel {
  const p = new URLSearchParams(search);
  const source = p.get('utm_source')?.toLowerCase().trim() || '';
  const medium = p.get('utm_medium')?.toLowerCase() || '';
  let host = '';
  try { host = new URL(ref).hostname; } catch {}
  if (srcOf(ref,search) !== 'naver') return srcOf(ref,search);
  const hint = source && source !== 'naver' ? source : (source && /^(cafe|blog|search)$/.test(medium) ? medium : host);
  for (const tag of ['cafe','blog','search'] as const) {
    const domain = tag + '.naver.com';
    if (hint === domain || hint.endsWith('.' + domain) ||
        (source && [tag,'naver'+tag,'naver_'+tag,'naver-'+tag].includes(hint))) return `naver_${tag}`;
  }
  return 'naver';
}
export type BlogOrigin = { post?: string; via?: Channel };
export type Visit = BlogOrigin & { visitor: string; session: string; seq: number; channel: Channel };
export type Device = 'mobile' | 'desktop' | 'tablet';
export type Screen = {
  kind: Kind; slug?: string; action?: Action;
  release?: 'v3' | 'v4'; first?: boolean; device?: Device; milestones?: 2; setGuide?: true;
  reading?: string; stage?: 'running' | 'starting';
};
export const validId = (x: unknown): x is string => typeof x === 'string' && /^[a-f0-9]{32}$/.test(x);
export function parseVisit(x: unknown): Visit | null {
  if (!x || typeof x !== 'object') return null;
  const {visitor, session, seq, channel, post, via} = x as Visit;
  if (!validId(visitor) || !validId(session) || !Number.isSafeInteger(seq) || seq < 1 || seq > 1e7) return null;
  if (!isSrc(channel) && !(typeof channel === 'string' && Object.prototype.hasOwnProperty.call(extra, channel))) return null;
  if (post !== undefined && (channel !== 'naver_blog' || !validPost(post))) return null;
  if (via !== undefined && (channel !== 'naver_blog' || typeof via !== 'string' || !Object.prototype.hasOwnProperty.call(CHANNEL,via))) return null;
  return {visitor, session, seq, channel, ...(post && {post}), ...(via && {via})};
}
export function parseScreen(raw: unknown): Screen | null {
  if (!raw || typeof raw !== 'object') return null;
  const {kind, slug, action, release, first, device, reading, stage, milestones, setGuide} = raw as Screen;
  const version = release === 'v3' || release === 'v4' ? { release } : {};
  const entry = {
    ...version, ...(first === true && {first}), ...(milestones === 2 && {milestones}), ...(setGuide === true && {setGuide}),
    ...((device === 'mobile' || device === 'desktop' || device === 'tablet') && {device}),
  };
  if (typeof kind !== 'string' || !isKind(kind)) return null;
  if (action !== undefined) {
    if (!isAction(action)) return null;
    const owner = validId(reading)
      ? {reading, ...((stage === 'starting' || stage === 'running') && {stage})} : {};
    return {kind, ...(kind==='tool' && slug==='myeongdang' && {slug}), action, ...version, ...owner};
  }
  if (['reading','report','home','sajang'].includes(kind)) return {kind,...entry};
  if (slug == null) return {kind,...entry};
  if (typeof slug !== 'string' || !isViewSlug(slug)) return null;
  return {kind, slug,...entry};
}
