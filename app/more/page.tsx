// 19 · 더보기. 로그인을 걷어낸 뒤(2026-12-09) 사람마다 다를 것이 없어 정적으로 굳힌다
import MoreClient from './MoreClient';

// 제목이 없어서 홈과 똑같이 나갔다 — 구글이 홈의 사본으로 볼 여지를 열어 둔 셈이다.
export const metadata = {
  title: '전체 메뉴',
  description: '낙찰사주의 모든 상품과 자료: 회사 사주, 투찰 택일, 발주처 궁합, 칼럼, 용어사전, 이용안내를 한 곳에서.',
  alternates: { canonical: '/more' },
};

export default function More() {
  return <MoreClient />;
}
