// 조회 기록 한 줄(kind·slug)을 사람이 읽는 화면 이름과 주소로 바꾼다.
// 슬러그만 찍혀 있으면 '어느 글이 읽혔는지'를 알 수 없었다(2026-10-28).
import { getAllColumns } from '@/lib/column';
import { glossaryBySlug } from '@/lib/glossary';
import { SRC_LABEL, isSrc } from '@/lib/track-src';

import { VIEW_LABEL, isKind } from '@/lib/view-routes';

const TOOLS: Record<string, string> = {
  myeongdang: '개운명당 지도', business: '대표님 사업운 한 장', manse: '무료 만세력',
  calendar: '운세 달력', compatibility: '무료 궁합', about: '서비스 소개', bokchae: '복채',
  contact: '문의하기', faq: '자주 묻는 질문', find: '구매 내역 찾기', full: '대표 사주 리포트',
  gosa: '고사', hoesa: '회사 사주', jari: '자리 사주', login: '로그인', method: '계산 방법',
  more: '전체 메뉴', mypage: '마이페이지', pricing: '이용안내·요금', privacy: '개인정보처리방침',
  refund: '환불 안내', review: '이용 후기', ritual: '기 모으기', samples: '리포트 예시',
  terms: '이용약관', thanks: '구매 내용 확인', vault: '내 사주 보관함', guide: '이용안내 (기존 합산)',
};

let colTitle: Map<string, string> | null = null;
const columnTitle = (slug: string) => {
  if (!colTitle) colTitle = new Map(getAllColumns().map(c => [c.slug, c.title]));
  return colTitle.get(slug);
};

const enc = (s: string) => encodeURIComponent(s);

export function pageOf(kind: string, slug: string | null): { name: string; href: string | null } {
  const k = isKind(kind) ? VIEW_LABEL[kind] : kind;
  if (!slug) {
    const bare: Record<string, string> = { home: '/', ceo: '/ceo', balju: '/balju', reading: '/reading', today: '/today', sajang: '/sajang', saeobunse: '/saeobunse', why: '/why', taekil: '/taekil', glossary: '/glossary', column: '/column' };
    return { name: k, href: bare[kind] ?? null };
  }
  if (kind === 'ceo' && slug === 'invite') return { name: '닮은 CEO 초대장', href: null };
  switch (kind) {
    case 'column': return { name: `칼럼 · ${columnTitle(slug) ?? slug}`, href: `/column/${slug}` };
    case 'glossary': return { name: `용어 · ${glossaryBySlug(slug)?.term ?? slug}`, href: `/glossary/${enc(slug)}` };
    case 'tool': return { name: Object.prototype.hasOwnProperty.call(TOOLS, slug) ? TOOLS[slug] : `/${slug}`, href: slug === 'guide' ? null : `/${enc(slug)}` };
    case 'fortune': {
      const name = slug === 'today' ? '오늘의 운세' : slug === 'zodiac' ? '띠별 운세' : `${slug}년 운세`;
      return { name, href: `/fortune/${enc(slug)}` };
    }
    case 'taekil': {
      const match = /^(.+)-(\d{4})$/.exec(slug);
      return match ? { name: `택일 · ${match[1]} ${match[2]}년`, href: `/taekil/${enc(match[1])}/${match[2]}` }
        : { name: `택일 · ${slug}`, href: `/taekil/${enc(slug)}` };
    }
    case 'saeobunse': {
      // '2027-을목' 은 /saeobunse/2027/을목, '2027' 은 /saeobunse/2027
      const [y, il] = slug.split('-');
      return { name: `사업운 · ${y}년${il ? ' ' + il + ' 일간' : ''}`, href: `/saeobunse/${y}${il ? '/' + enc(il) : ''}` };
    }
    case 'today': return { name: `오늘의 투찰 운세 · ${slug} 일간`, href: `/today/${enc(slug)}` };
    default: return { name: `${k} · ${slug}`, href: `/${kind}/${enc(slug)}` };
  }
}

export function srcName(src: string): string {
  if (src === 'unknown') return '알 수 없음';
  return isSrc(src) ? SRC_LABEL[src] : src;
}

// '네이버 5 · 직접 방문 2' 처럼 많은 순으로 잇는다.
export function srcLine(by: Record<string, number>): string {
  return Object.entries(by).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${srcName(s)} ${n}`).join(' · ');
}
