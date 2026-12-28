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
export type Visit = { visitor: string; session: string; seq: number; channel: Channel };
export type Screen = { kind: Kind; slug?: string };
export const validId = (x: unknown): x is string => typeof x === 'string' && /^[a-f0-9]{32}$/.test(x);
export function parseVisit(x: unknown): Visit | null {
  if (!x || typeof x !== 'object') return null;
  const {visitor, session, seq, channel} = x as Visit;
  if (!validId(visitor) || !validId(session) || !Number.isSafeInteger(seq) || seq < 1 || seq > 1e7) return null;
  if (!isSrc(channel) && !(typeof channel === 'string' && Object.prototype.hasOwnProperty.call(extra, channel))) return null;
  return {visitor, session, seq, channel};
}
export function parseScreen(raw: unknown): Screen | null {
  if (!raw || typeof raw !== 'object') return null;
  const {kind, slug} = raw as Screen;
  if (typeof kind !== 'string' || !isKind(kind)) return null;
  if (['reading','report','home','sajang'].includes(kind)) return {kind};
  if (slug == null) return {kind};
  if (typeof slug !== 'string' || !isViewSlug(slug)) return null;
  return {kind, slug};
}
