import Link from 'next/link';
import { ogCard } from '@/lib/og';

import type { Metadata } from 'next';
import { getAllColumns } from '@/lib/column';
import SiteTop from '@/app/_components/SiteTop';
import ColumnList from './ColumnList';
import './column.css';

export const dynamic = 'force-dynamic';
const CARD = { seal: '筆', k: '사장님을 위한 이야기', t: '낙찰사주 칼럼', s: '계약운과 금전운, 대표의 마음을 읽는 이야기' };

const baseMetadata: Metadata = {
  title: '사장님 사주 칼럼 | 계약운·금전운·동업운·입찰',
  description: '견적을 보내도 답이 없고 매출이 늘어도 돈이 남지 않을 때, 사주명리로 짚어보는 계약운·재물운·동업운과 사업 현장의 이야기입니다.',
  alternates: { canonical: '/column', types: { 'application/rss+xml': [{ url: '/rss.xml', title: '낙찰사주 칼럼' }] } },
  openGraph: {
    title: '사장님을 위한 사주 칼럼',
    description: '사업과 돈, 사람 때문에 고민이 깊어지는 날 읽는 사주 이야기',
    type: 'website', locale: 'ko_KR', siteName: '낙찰사주', images: ogCard(CARD),
  },
};

export function generateMetadata({searchParams}:{
  searchParams:Record<string,string|string[]|undefined>
}):Metadata {
  if (searchParams.q || searchParams.topic) {
    return {...baseMetadata,robots:{index:false,follow:true}};
  }
  const page=Number(searchParams.page);
  if(!Number.isSafeInteger(page) || page<2) return baseMetadata;
  return {
    ...baseMetadata,
    title:`사장님 사주 칼럼 · ${page}페이지`,
    alternates:{...baseMetadata.alternates,canonical:'/column?page='+page},
  };
}

export default function ColumnIndex() {
  const posts = getAllColumns();
  return (
    <div className="app home5 colpage">
      <SiteTop />
      <main id="main-content" tabIndex={-1}>
      <div className="colhead">
        <h1>사장님 사주 칼럼</h1>
      </div>

      {posts.length === 0 ? (
        <div className="colempty">아직 발행된 칼럼이 없습니다. 곧 첫 글로 찾아뵙겠습니다.</div>
      ) : (
        <ColumnList posts={posts.map(({slug,publishedAt,title,description,tags,readingMin})=>({slug,publishedAt,title,description,tags,readingMin}))}/>
      )}

      </main>
      <div className="foot">
        <div className="crule" />
        <div className="colo">士</div>
        명리 기반 참고 정보입니다 · 투찰금액 산정 근거가 아닙니다<br />
        <Link href="/terms">이용약관</Link> · <Link href="/privacy">개인정보처리방침</Link> · <Link href="/refund">청약철회·환불</Link>
      </div>
    </div>
  );
}
