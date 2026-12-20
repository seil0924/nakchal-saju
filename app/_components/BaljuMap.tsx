'use client';
import SavedBirth from '@/app/_components/SavedBirth';
import { rememberBirth } from '@/lib/recent-birth';
// 발주처 관계지도.
// 명식이 없으면 99곳이 오행 방위를 떠다니고 가운데가 비어 있다 — 그 빈자리가 입력 동기다.
// 명식이 있으면 상위 20곳만 남기고, 가장 가까운 5곳은 잠근다(점수는 공개, 정체만 가림).
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CLIENTS } from '@/lib/clients';
import { chartFromInput } from '@/lib/preview';
import DateSelect from '@/app/_components/DateSelect';
import {
  rankBalju, splitForMap, dominantOh,
  OH_COLOR, OH_TEXT, OH_HANJA, OH_NAME,
} from '@/lib/balju-map';

const VB = 460, C = 230;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

type Me = { gan: number; ji: number; name: string };

// 입력 전 — 오행 다섯 방위. 노드마다 주기·지연·진폭을 달리해 규칙적으로 안 보이게 한다.
function driftNodes() {
  return CLIENTS.map((c, i) => {
    const year = Number(c.date.slice(0, 4));
    const oh = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4][((year - 4) % 10 + 10) % 10];
    return { name: c.name, core: !!c.core, oh, i };
  }).map((n, k, arr) => {
    const grp = arr.filter(x => x.oh === n.oh);
    const idx = grp.indexOf(n);
    const base = -Math.PI / 2 + n.oh * 2 * Math.PI / 5;
    const ring = 104 + (idx % 5) * 26;
    const a = base + ((idx / Math.max(1, grp.length)) - 0.5) * 1.02;
    return {
      ...n,
      x: C + ring * Math.cos(a),
      y: C + ring * Math.sin(a),
      dur: 6.2 + ((k * 7) % 9) * 0.55,
      delay: ((k * 13) % 20) * 0.35,
      amp: 3.5 + ((k * 5) % 4) * 1.4,
    };
  });
}

export default function BaljuMap() {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  // 생년월일은 이 화면에서 바로 받는다(2026-10-23). 예전엔 입력 화면으로 보냈고, 거기서 [발주처 고르기]가
  // 다시 이 화면으로 보내 둘이 맴돌았다(대표 지적).
  const [bd, setBd] = useState('');
  const fillMe = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(bd)) return;
    const c = chartFromInput(bd, null, 'solar', false);
    if (c) {
      rememberBirth({ birth: bd, cal: 'solar', leap: false }, true);
      setMe({ gan: c.dGan, ji: c.dZhi, name: '대표님' });
    }
  };

  const drift = useMemo(() => driftNodes(), []);
  const fit = useMemo(() => {
    if (!me) return null;
    const ranked = rankBalju({ gan: me.gan, ji: me.ji });
    const { locked, free, top } = splitForMap(ranked);
    return { locked, free, top, dom: dominantOh(free) };
  }, [me]);

  // 서버·첫 페인트에서는 지도를 비워 둔다(레이아웃만 잡아 깜빡임 방지).
  if (!ready) return <div className="bmap-wrap" aria-hidden="true" />;

  if (!fit) {
    return (
      <div className="bmap-wrap">
        <div className="bmap">
          <svg viewBox={`0 0 ${VB} ${VB}`} role="img" aria-label="발주처 성좌도">
            {[78, 128, 178, 216].map(r => (
              <circle key={r} cx={C} cy={C} r={r} fill="none" stroke="rgba(30,33,36,.08)" />
            ))}
            {drift.map((n, k) => (
              <g key={k} className="bm-fl" style={{ ['--d' as string]: `${n.dur}s`, ['--dl' as string]: `-${n.delay}s`, ['--a' as string]: `${n.amp}px` }}>
                <circle cx={n.x} cy={n.y} r={n.core ? 8.5 : 5.5} fill={OH_COLOR[n.oh]} opacity={n.core ? 0.8 : 0.46}>
                  <title>{n.name}</title>
                </circle>
              </g>
            ))}
            <circle className="bm-pulse" cx={C} cy={C} r={29} fill="none" stroke="rgba(23,24,28,.55)" strokeWidth={1.5} strokeDasharray="4 3" />
            <text x={C} y={C + 1} textAnchor="middle" fontSize={10.5} fill="var(--krds-color-light-gray-90)">대표님</text>
            <text x={C} y={C + 15} textAnchor="middle" fontSize={9} fill="var(--krds-color-light-gray-60)">자리</text>
            {OH_HANJA.map((h, i) => {
              const a = -Math.PI / 2 + i * 2 * Math.PI / 5;
              return <text key={h} x={C + 228 * Math.cos(a)} y={C + 228 * Math.sin(a)} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={OH_COLOR[i]} style={{ fontFamily: 'var(--serif)' }}>{h}</text>;
            })}
          </svg>
          <div className="bm-cap">발주처 {CLIENTS.length}곳이 설립 오행에 따라 다섯 방위를 떠다닙니다<br />가운데 자리는 아직 비어 있습니다</div>
        </div>
        <div className="bm-fill">
          <div className="bm-fill-lab">생년월일을 넣으면 대표님의 일주와 발주처의 설립연도를 비교한 지도 예시를 볼 수 있어요.</div>
          <SavedBirth skip={!!bd} action="내 자리 채우기" onUse={p => {
            const c = chartFromInput(p.birth, p.time || null, p.cal, p.leap, p.city);
            if (c) setMe({ gan: c.dGan, ji: c.dZhi, name: p.name || '대표님' });
          }} />
          <DateSelect value={bd} onChange={setBd} />
          <button type="button" className="bm-cta" onClick={fillMe} disabled={!bd}>
            내 자리 채우기
            <small>무료 · 양력 생일을 이 브라우저에 저장해요</small>
          </button>
        </div>
      </div>
    );
  }

  const { locked, free, top, dom } = fit;
  const pts = top.map((t, k) => {
    const d = k < 5 ? 86 + k * 7.2 : 150 + (k - 5) * 4.6;
    const a = k * GOLDEN;
    return { t, k, x: C + d * Math.cos(a), y: C + d * Math.sin(a), lock: k < locked.length };
  });

  return (
    <div className="bmap-wrap">
      <div className="bmap">
        <svg viewBox={`0 0 ${VB} ${VB}`} role="img" aria-label="발주처 궁합 지도">
          {[86, 136, 186, 216].map(r => (
            <circle key={r} cx={C} cy={C} r={r} fill="none" stroke="rgba(30,33,36,.08)" />
          ))}
          <circle cx={C} cy={C} r={118} fill="rgba(179,56,44,.07)" stroke="rgba(179,56,44,.35)" strokeDasharray="5 4" />
          {pts.filter(p => !p.lock).map(p => (
            <line key={'l' + p.k} x1={C} y1={C} x2={p.x} y2={p.y} stroke={OH_COLOR[p.t.oh]} strokeWidth={1} opacity={0.22} />
          ))}
          {pts.map(p => p.lock ? (
            <g key={p.k}>
              <circle cx={p.x} cy={p.y} r={(p.t.core ? 10 : 7.5) + 3} fill="none" stroke="var(--krds-color-light-primary-60)" strokeWidth={1.2} strokeDasharray="3 2.5" opacity={0.85} />
              <circle cx={p.x} cy={p.y} r={p.t.core ? 10 : 7.5} fill="var(--krds-color-light-gray-10)" />
            </g>
          ) : (
            <g key={p.k}>
              <circle cx={p.x} cy={p.y} r={p.t.core ? 10 : 7.5} fill={OH_COLOR[p.t.oh]} opacity={0.95}>
                <title>{p.t.name} · 궁합 {p.t.score}</title>
              </circle>
              <text x={p.x} y={p.y - 12.5} textAnchor="middle" fontSize={8.5} fill="var(--krds-color-light-gray-90)">{p.t.name.slice(0, 7)}</text>
              <text x={p.x} y={p.y + 3.2} textAnchor="middle" fontSize={8} fontWeight={800} fill="#fff">{p.t.score}</text>
            </g>
          ))}
          <circle cx={C} cy={C} r={28} fill="var(--krds-color-light-secondary-60)" />
          <circle cx={C} cy={C} r={28} fill="none" stroke="#fff" strokeWidth={1.5} opacity={0.85} />
          <text x={C} y={C + 1} textAnchor="middle" fontSize={13} fontWeight={800} fill="#fff">{me?.name.slice(0, 4)}</text>
          <text x={C} y={C + 14} textAnchor="middle" fontSize={8.5} fill="rgba(255,255,255,.9)">{OH_HANJA[[0, 0, 1, 1, 2, 2, 3, 3, 4, 4][me!.gan]]} 일간</text>
        </svg>
        <div className="bm-cap">
          발주처 설립연도로 비교한 <b>예시 {free.length}곳</b>입니다.<br />
          점선 안쪽 {locked.length}곳은 예시에서 제외돼요.
        </div>
      </div>

      {dom && (
        <div className="bm-insight">
          예시 {free.length}곳 가운데 {dom.count}곳의 설립연도에 <b style={{ color: OH_TEXT[dom.oh] }}>{OH_HANJA[dom.oh]}({OH_NAME[dom.oh]})</b> 기운이 있어요.
        </div>
      )}

      <div className="bm-rank">
        {free.map((t, i) => (
          <Link className="bm-rk" key={t.slug} href={`/balju/${t.slug}`}>
            <span className="rkn">{i + 1 + locked.length}</span>
            <span className="rkoh" data-ink={t.oh} aria-hidden="true">{OH_HANJA[t.oh]}</span>
            <span className="rkm">
              <b>{t.name}{t.core && <em className="core">封</em>}</b>
              <span className="rkt" style={{ color: t.color }}>{t.cat}</span>
              <span className="rkd">설립 {t.year} {t.ganji} · {t.sip}{t.jimod ? ' · ' + t.jimod : ''}</span>
            </span>
            <span className="rks">궁합<b>{t.score}</b></span>
          </Link>
        ))}
      </div>

      <Link className="bm-cta" href="/reading?cat=balju">
        발주처 한 곳 골라 궁합 보기
        <small>기본 궁합 무료 · 상세 풀이 선택 구매</small>
      </Link>
      <p className="bm-disc">지도는 설립연도로 비교한 참고용 예시예요. 한 곳을 선택하면 설립일과 대표님 사주, 선택한 해의 기운을 반영해 점수를 다시 계산해요. 궁합 점수로 낙찰 여부를 판단할 수는 없습니다.</p>
    </div>
  );
}
