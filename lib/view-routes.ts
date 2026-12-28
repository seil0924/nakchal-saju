// 클라이언트, 저장 API, 관리자 집계가 같은 목록을 쓴다.
export const VIEW_LABEL = {
  home: '홈', product: '상품 상세', reading: '무료 입력 화면', report: '리포트 결과 화면',
  tool: '도구·안내', fortune: '운세', ceo: '닮은 CEO', column: '칼럼', balju: '발주처',
  glossary: '용어사전', why: '고민별 안내', saju: '일간·오행 안내',
  region: '지역별 안내', industry: '업종별 안내', taekil: '택일',
  today: '오늘의 투찰 운세', saeobunse: '사업운', sajang: '나의 대표 유형',
  guide: '이용안내', landing: '주제별 안내', en: '영문', zh: '중문',
};
export type Kind = keyof typeof VIEW_LABEL;
export const isKind = (k: string): k is Kind => Object.prototype.hasOwnProperty.call(VIEW_LABEL, k);
export const isViewSlug = (s: string) => /^[\w가-힣.-]{1,80}$/.test(s) && s !== '.' && s !== '..';

export function viewFor(pathname: string): { kind: Kind; slug?: string } | null {
  const parts = pathname.split(/[?#]/, 1)[0].split('/').filter(Boolean);
  if (!parts.length) return { kind: 'home' };
  const [root, sub] = parts;
  if (['admin', 'api', 'auth', '_next'].includes(root)) return null;
  // 개인 리포트·초대 링크는 번호, 이름, 인원 등을 수집하지 않는다.
  if (root === 'report') return { kind: 'report' };
  if (root === 'ceo' && sub === 'invite') return { kind: 'ceo', slug: 'invite' };
  if (parts.length === 1) {
    if (isKind(root)) return { kind: root };
    // 단독 메뉴는 추가될 때마다 목록에 등록할 필요가 없다. 404는 호출부에서 제외한다.
    return isViewSlug(root) ? { kind: 'tool', slug: root } : null;
  }
  // 공개 콘텐츠의 경로만 상세 분류한다. 새 동적 경로는 테스트에서 확인한다.
  if (!isKind(root) || ['home', 'reading', 'sajang', 'tool'].includes(root)) return null;
  const maxParts = root === 'saeobunse' || root === 'taekil' ? 3 : 2;
  if (parts.length > maxParts) return null;
  try {
    const slug = parts.slice(1).map(decodeURIComponent).join('-');
    return isViewSlug(slug) ? { kind: root, slug } : null;
  } catch {
    return null;
  }
}
