'use client';
import { TigerLoader } from '@/app/_components/TigerMotion';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CAT_INFO } from '@/lib/report-categories';
import { listVault, myReports, type VaultItem } from '@/lib/vault';
import { sget } from '@/lib/scope';
import { savedBusiness } from '@/lib/business-device';
import SiteTop from '@/app/_components/SiteTop';
import SupportLinks from '@/app/_components/SupportLinks';
import '@/app/_components/checkout.css';
import Mascot from '@/app/_components/Mascot';

const KIND_LABEL: Record<string, string> = { self: '대표 사주', legal: '법인', client: '발주처', partner: '동업 상대', ally: '상대 회사' };
type Saved = { kind: string; name: string; date: string };

export default function Vault() {
  const [items, setItems] = useState<VaultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState(false);
  const [saved, setSaved] = useState<Saved[]>([]);

  useEffect(() => {
    // 리포트 기록: 이 기기 + 서버(로그인 시) 병합
    const local = listVault();
    setBusiness(!!savedBusiness());
    setItems(local);
    let active = true;
    myReports().then(all => { if (active) { setItems(all); setLoading(false); } });
    // 저장된 대상
    try { const s = sget('nakchal_saved_targets_v1'); if (s) setSaved(JSON.parse(s)); } catch {}
    return ()=>{ active=false; };
  }, []);


  return (
    <div className="app home easy-vault">
      <SiteTop />
      <div className="hero"><h1>내 사주 보관함</h1>
        <div style={{ color: 'var(--krds-color-light-gray-60)', fontSize: 'var(--krds-pc-font-size-body-xsmall)', marginTop: 8, fontWeight: 'var(--krds-font-weight-regular)' }}>이 기기에서 열어본 풀이를 다시 읽어보세요.</div>
      </div>

      {[true,false].map(paid => {
        const group = items.filter(i=>i.unlocked===paid);
        if (!group.length) return null;
        return <section key={String(paid)} aria-label={paid?'결제한 풀이':'무료 풀이'}>
          <div className="sechd"><span className="t"><span className="b" />{paid?'결제한 풀이':'무료 풀이'}</span><span className="m">{group.length}건</span></div>
          {group.map(it => (
            <Link key={it.id} className="li" href={`/report/${encodeURIComponent(it.id)}`}>
              <div className="t"><b>{it.cat ? CAT_INFO[it.cat].name : it.label}</b>
                {it.cat && it.label!==CAT_INFO[it.cat].name && <span>{it.label}</span>}
                <span>{paid ? '결제 완료 · 추가 결제 없음' : '기본 풀이 · 무료'}</span>
              </div>
              <div className="r">다시 보기 ›</div>
            </Link>
          ))}
        </section>;
      })}

      <div className="purchase-notice vault-recovery"><h2>결제한 사주가 안 보이나요?</h2><p>다른 기기에서 결제했거나 브라우저 기록을 지웠다면, 결제할 때 입력한 성함과 휴대폰 번호로 다시 찾을 수 있습니다.</p><div className="purchase-actions"><Link href="/find">결제한 사주 다시 찾기 →</Link></div></div>
      {business && <div className="purchase-notice"><h2>대표님 사업운 한 장</h2><div className="purchase-actions"><Link href="/business#saved">저장한 무료 사업운 다시 보기 →</Link></div></div>}
      {loading && items.length === 0 && <TigerLoader label="보관한 풀이를 확인하고 있어요" />}
      {!loading && !business && items.length === 0 && (
        <div className="emptybox">
          <Mascot art="opportunity" width={240} className="center pagepic" decorative />
          <div className="ebtit">이 기기에 보관된 풀이가 없습니다</div>
          <div className="ebtx">이미 결제하셨다면 위의 결제한 사주 다시 찾기를 이용해주세요.<br />처음이라면 무료 풀이부터 시작할 수 있습니다.</div>
          <Link className="ebcta" href="/#card">새로운 무료 풀이 시작하기 <span>→</span></Link>
        </div>
      )}
      {saved.length > 0 && <div className="sechd" style={{ marginTop: 16 }}><span className="t"><span className="b" />저장된 사주·대상</span></div>}
      {saved.map((s, i) => (
        <div key={i} className="li" style={{ cursor: 'default' }}>
          <div className="t"><b>{s.name}</b><span>{KIND_LABEL[s.kind] || s.kind} · {s.date}</span></div>
          <div className="r" style={{ background: 'var(--krds-color-light-gray-5)', color: '#8a6a2a' }}>저장됨</div>
        </div>
      ))}
      <SupportLinks />
      <div className="balnote">결제 내역은 있는데 풀이가 열리지 않으면 <Link href="/contact">문의하기</Link>를 이용해주세요.</div>

    </div>
  );
}
