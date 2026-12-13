'use client';
// 이 기기에 저장한 생년월일을 보고, 지우고, 파일로 가져가는 자리(2026-12-08, 기획서 13번).
// 서버에는 아무것도 없다. 전부 이 브라우저의 저장소에 있는 것을 다룬다.
import { useEffect, useRef, useState } from 'react';
import { recentBirth, type RecentBirth } from '@/lib/recent-birth';
import { displayBirth } from '@/lib/reading-input';
import { forgetBoss, loadPeople, removePerson, clearPeople, exportPeople, importPeople, migrateLegacy, KIND_LABEL, type Person } from '@/lib/people';

export default function DeviceData() {
  const [list, setList] = useState<Person[] | null>(null);
  const [boss, setBoss] = useState<RecentBirth | null>(null);
  const [msg, setMsg] = useState('');
  const [ask, setAsk] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const refresh = () => { try { setList(loadPeople()); setBoss(recentBirth(true)); } catch { setList([]); } };
  useEffect(() => { try { migrateLegacy(); } catch { /* 없음 */ } refresh(); }, []);
  // 만세력에서 저장·삭제하면 여기 목록도 따라 바뀌게 한다(같은 화면 안의 다른 부품).
  useEffect(() => { const on = () => refresh(); window.addEventListener('nv:people', on); window.addEventListener('storage', on);
    return () => { window.removeEventListener('nv:people', on); window.removeEventListener('storage', on); }; }, []);

  function download() {
    const blob = new Blob([exportPeople()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'nakchalsaju-saved.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    setMsg('파일로 내보냈습니다. 생년월일이 들어 있으니 보관에 주의하세요.');
  }
  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 200_000) { setMsg('파일이 너무 큽니다. 여기서 내보낸 파일을 골라 주세요.'); return; }
    const n = importPeople(await f.text());
    setMsg(n < 0 ? '여기서 내보낸 파일이 아니라서 읽지 못했습니다.' : n === 0 ? '새로 더할 것이 없습니다. 이미 모두 저장돼 있습니다.' : `${n}건을 가져왔습니다.`);
    refresh();
  }
  if (list === null) return null;
  const count = list.length + Number(!!boss);
  return (
    <div className="ms-dev">
      {boss && <ul className="ms-devlist"><li>
        <span><b>우리 대표님 · 대리 입력</b>{displayBirth(boss.birth, boss.cal, boss.leap)} {boss.time} {boss.city}</span>
        <button type="button" aria-label="우리 대표님 생일 지우기" onClick={() => { forgetBoss(); setMsg('대표님 생일을 지웠습니다.'); }}>지우기</button>
      </li></ul>}
      {count === 0
        ? <p className="ms-line">이 기기에 저장한 것이 없습니다.</p>
        : <ul className="ms-devlist">
            {list.map(p => (
              <li key={p.id}>
                <span><b>{KIND_LABEL[p.kind]}{p.name ? ` · ${p.name}` : ''}</b>{p.cal === 'lunar' ? (p.leap ? '음력 윤달 ' : '음력 ') : '양력 '}{p.date}{p.time && p.timeMode !== 'N' ? ` ${p.time} ${p.city || ''}` : ''}</span>
                <button type="button" aria-label={`${p.date} 지우기`} onClick={() => { removePerson(p.id); setMsg('지웠습니다.'); refresh(); }}>지우기</button>
              </li>
            ))}
          </ul>}
      <div className="ms-devacts">
        <button type="button" className="ms-btn" onClick={download} disabled={list.length === 0}>파일로 내보내기</button>
        <button type="button" className="ms-btn" onClick={() => file.current?.click()}>파일에서 가져오기</button>
        <button type="button" className="ms-btn danger" onClick={() => setAsk(true)} disabled={!count}>전부 지우기</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={upload} aria-label="내보낸 파일 고르기" />
      </div>
      {ask && (
        <p className="ms-confirm" role="alertdialog" aria-label="전부 지우기 확인">
          저장한 {count}건을 모두 지웁니다. 되돌릴 수 없습니다.
          <span><button type="button" className="danger" onClick={() => { clearPeople(); setAsk(false); setMsg('모두 지웠습니다.'); refresh(); }}>지우기</button><button type="button" onClick={() => setAsk(false)}>그만두기</button></span>
        </p>
      )}
      {msg && <p className="ms-cap" role="status">{msg}</p>}
      <p className="ms-cap">여럿이 쓰는 컴퓨터라면 쓰고 난 뒤 전부 지우기를 눌러 주세요. 보관함의 리포트와 계정 기록은 별도로 관리됩니다. 대리 입력한 대표님 생일은 내보내기에 포함되지 않습니다.</p>
    </div>
  );
}
