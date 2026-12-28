'use client';
import { useEffect, useState } from 'react';
import { OPT_OUT, VISIT_KEY } from '@/lib/visit-client';

export default function VisitPreference() {
  const [off, setOff] = useState<boolean | null>(null);
  useEffect(() => {
    try { setOff(!!localStorage.getItem(OPT_OUT)); } catch {}
  }, []);
  return <section style={{marginTop:18, borderTop:'1px solid #d0ded9', paddingTop:14}}>
    <b>이 브라우저의 방문 경로 분석 설정</b>
    <p>어떤 경로에서 들어와 결제까지 이어지는지 확인하기 위해 브라우저에 무작위 값을 두고, 유입처 분류와 화면 순서, 방문 시각, 주문 연결값을 기록합니다. 모든 유입 경로에서 버튼·링크의 종류와 결과·주문 화면의 진행 단계도 기록합니다. 네이버 블로그를 통해 방문하면 글 코드(일부 기존 글은 링크의 명당으로 추정)도 기록합니다. 이름·생년월일·전화번호·검색어·위치 좌표는 이 기록에 넣지 않습니다. 브라우저 값은 30일마다 바뀌고, 30일이 지난 경로 기록은 다음 정리 시 삭제합니다.</p>
    <p>경로 분석을 끄면 이후 이 브라우저에서 경로와 클릭을 기록하거나 주문을 연결하지 않습니다. 화면별 조회수는 별도로 집계됩니다.</p>
    {off === null ? <p>브라우저 저장소를 사용할 수 없으면 경로 분석을 생략합니다.</p> :
      <label style={{display:'flex',alignItems:'center',gap:8,minHeight:44}}>
        <input type="checkbox" checked={off} onChange={e => {
          try {
            if (e.target.checked) { localStorage.setItem(OPT_OUT,'1'); localStorage.removeItem(VISIT_KEY); sessionStorage.removeItem(VISIT_KEY); }
            else localStorage.removeItem(OPT_OUT);
            setOff(e.target.checked);
          } catch { setOff(null); }
        }}/>이 브라우저에서 방문 경로 분석 끄기
      </label>}
  </section>;
}
