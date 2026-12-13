import DeviceSummary from './DeviceSummary';
import BrandMark from '@/app/_components/BrandMark';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { authEnabled, currentUserRole } from '@/lib/supabase/server';
import LogoutButton from './LogoutButton';
import SiteTop from '@/app/_components/SiteTop';

export const metadata = { title: '마이페이지' };

const Gear = () => (<svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1l2-1.5-2-3.5-2.4 1a7 7 0 0 0-1.7-1l-.3-2.5h-4l-.3 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.5 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.5 2.4-1a7 7 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.5-2-1.5a7 7 0 0 0 .1-1z" /></svg>);

export default async function MyPage() {
  let name = '대표님', email = '', provider = '', admin = false;
  if (authEnabled()) {
    const { user, role, profile } = await currentUserRole() as any;
    if (!user) redirect('/login');
    name = (profile?.name ? profile.name + ' 대표님' : '대표님');
    email = profile?.email ?? user.email ?? '';
    provider = user.app_metadata?.provider ?? '';
    admin = role === 'admin';
  } else {
    name = '대표님'; email = '데모 모드 (로그인 미설정)'; provider = '';
  }
  const provKo: Record<string, string> = { kakao: '카카오', naver: '네이버', google: '구글' };
  return (
    <div className="app home">
      <SiteTop />
      <div style={{ padding: '0 16px 24px' }}>
        <div className="profcard" style={{ marginTop: 14 }}>
          <a href="/#home" aria-label="낙찰사주 홈"><BrandMark size={64} /></a>
          <div>
            <h1 className="pn">{name}{provider && <span className={'provbadge ' + provider}>{provKo[provider] ?? provider}</span>}</h1>
            <div className="ps">{email || '회사 정보 미입력'}</div>
          </div>
        </div>
        <DeviceSummary />

        <div className="sechd"><span className="t"><span className="b" />내 정보</span></div>
        <div className="setrow">
          <Link href="/reading?cat=daepyo">대표 사주 정보<span className="r">입력·수정 ›</span></Link>
          <Link href="/hoesa">회사(법인) 정보<span className="r">설립일·상호 ›</span></Link>
          <Link href="/vault">보관함 · 내 사주 보관함<span className="r">›</span></Link>
        </div>

        {admin && (
          <>
            <div className="sechd"><span className="t"><span className="b" />운영</span></div>
            <div className="setrow">
              <Link href="/admin" style={{ color: 'var(--navy)' }}>관리자 페이지<span className="r">운영자 ›</span></Link>
            </div>
          </>
        )}

        <div className="sechd"><span className="t"><span className="b" />고객</span></div>
        <div className="setrow">
          <Link href="/terms">이용약관 · 면책<span className="r">›</span></Link>
          <Link href="/privacy">개인정보 처리방침<span className="r">›</span></Link>
          <Link href="/refund">청약철회·환불 안내<span className="r">›</span></Link>
          <Link href="/contact">이메일 문의<span className="r">고객센터 ›</span></Link>
          <LogoutButton />
        </div>
      </div>
    </div>
  );
}
