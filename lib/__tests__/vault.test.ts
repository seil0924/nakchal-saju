import { describe, it, expect, beforeEach, vi } from 'vitest';

function makeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
    removeItem: (k: string) => { m.delete(k); },
    clear: () => m.clear(),
  };
}

beforeEach(() => {
  (globalThis as any).window = { __NK_SCOPE__: 'userV' };
  (globalThis as any).localStorage = makeStorage();
  vi.resetModules();
});

const item = (id: string, unlocked = false) => ({ id, label: 'L' + id, when: 1000, unlocked });

describe('vault — 보관함 저장', () => {
  it('recordReport 후 listVault 로 조회', async () => {
    const V = await import('../vault');
    V.recordReport(item('r1'));
    expect(V.listVault().map((x) => x.id)).toEqual(['r1']);
  });

  it('같은 id 재기록 시 중복 없이 맨 앞으로', async () => {
    const V = await import('../vault');
    V.recordReport(item('r1'));
    V.recordReport(item('r2'));
    V.recordReport(item('r1')); // r1 갱신 → 앞으로
    const ids = V.listVault().map((x) => x.id);
    expect(ids).toEqual(['r1', 'r2']);
  });

  it('markUnlocked 는 해당 항목만 unlocked=true', async () => {
    const V = await import('../vault');
    V.recordReport(item('r1'));
    V.recordReport(item('r2'));
    V.markUnlocked('r1');
    const list = V.listVault();
    expect(list.find((x) => x.id === 'r1')?.unlocked).toBe(true);
    expect(list.find((x) => x.id === 'r2')?.unlocked).toBe(false);
  });

  it('removeVault 로 삭제', async () => {
    const V = await import('../vault');
    V.recordReport(item('r1'));
    V.removeVault('r1');
    expect(V.listVault()).toEqual([]);
  });

  it('50건 상한 유지', async () => {
    const V = await import('../vault');
    for (let i = 0; i < 60; i++) V.recordReport(item('r' + i));
    expect(V.listVault().length).toBeLessThanOrEqual(50);
  });
});

it('무료 결과를 여러 번 조회해도 이전 구매와 구체적인 이름을 보존한다', async () => {
  const V = await import('../vault');
  V.recordReport({...item('paid',true),cat:'calendar',label:'가상 대표 · 계약 달력'});
  V.recordReport({...item('paid',true),label:'사주 리포트'});
  for(let i=0;i<80;i++) V.recordReport(item('free-'+i));
  expect(V.listVault().filter(x=>x.unlocked)).toMatchObject([{cat:'calendar',label:'가상 대표 · 계약 달력'}]);
  expect(V.listVault()[0].id).toBe('free-79');
});

it('잘못된 기기 목록은 건너뛰고 서버가 확인한 구매 상태를 반영한다',async()=>{
  const V = await import('../vault');
  V.recordReport({...item('mine',false),cat:'duo'});
  vi.stubGlobal('fetch', vi.fn(async()=>Response.json({reports:[
    {id:'mine',unlocked:true},{id:'../../admin',unlocked:true},null
  ]})));
  try { expect(await V.myReports()).toMatchObject([{id:'mine',unlocked:true,cat:'duo'}]); }
  finally { vi.unstubAllGlobals(); }
});

it('서버에 조회 일시가 없을 때 기기 순서를 보존하고 대표 세트의 1인 구분을 받아 온다',async()=>{
  const V=await import('../vault');
  V.recordReport({id:'local',when:42,label:'기존 제목',unlocked:false,cat:'strategy'});
  vi.stubGlobal('fetch',vi.fn(async()=>Response.json({reports:[
    {id:'local',unlocked:true,cat:'strategy',solo:true,catalogVersion:2}
  ]})));
  try{
    expect(await V.myReports()).toMatchObject([{id:'local',when:42,unlocked:true,solo:true,catalogVersion:2,label:'기존 제목'}]);
  }finally{vi.unstubAllGlobals();}
});
