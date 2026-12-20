// lib/engine.ts — 낙찰사주 명리 엔진 (서버 전용 로직)
// 만세력 공통 계산은 ./manse-core 로 분리(중복 제거). 이 파일은 십성·신살·사정률·세운 등
// 명리 해석과 유료 정밀값 산출을 담당한다.
import { birthPlace } from './korea-city';
import { GAN, ZHI, EL, EL_HEX, SIP, pil, GAN_EL, ZHI_EL, jdn, lunarToSolar, corePillars, resolveBirth, relation, yearGanji } from './manse-core';
import { josa } from './josa';
export { GAN, ZHI, EL, EL_HEX, SIP, pil, lunarToSolar, relation, yearGanji };

export type Chart = {
  yGan:number; yZhi:number; mGan:number; mZhi:number;
  dGan:number; dZhi:number; hGan:number|null; hZhi:number|null;
  dayMasterEl:number; dist:number[];
};

// 명식(원국) — 공통 코어 + 오행 분포(dist)
export function compute(y:number,m:number,d:number,hourFloat:number|null,yaja=false,jd?:number):Chart{
  const p=corePillars(y,m,d,hourFloat,yaja,jd);
  const dist=[0,0,0,0,0];
  dist[GAN_EL[p.yGan]]++;dist[ZHI_EL[p.yZhi]]++;dist[GAN_EL[p.mGan]]++;dist[ZHI_EL[p.mZhi]]++;dist[GAN_EL[p.dGan]]++;dist[ZHI_EL[p.dZhi]]++;
  if(p.hGan!==null){dist[GAN_EL[p.hGan]]++;dist[ZHI_EL[p.hZhi!]]++;}
  return {...p, dist};
}
// 날짜 단위 세운은 절기월 달력(monthsOf)과 같이 한국의 입춘일 전체를 새해로 본다.
// 23:59:59 KST = 14:59:59 UTC. 오후에 입춘이 들어도 날짜 경계가 하루 밀리지 않는다.
export function sajuYearOf(y:number,m:number,d:number):number{
  const endOfDayJd=2440587.5+Date.UTC(y,m-1,d,14,59,59)/86400000;
  const c=corePillars(y,m,d,null,false,endOfDayJd);
  return c.yGan===((y-4)%10+10)%10 ? y : y-1;
}
// 생일 → 명식 (서머타임·진태양시·야자시·음력 보정은 resolveBirth가 처리)
export function chartFromBirth(dateISO:string,timeHHMM:string|null,cal:'solar'|'lunar'='solar',isLeap=false,city?:string):Chart{
  const r=resolveBirth(dateISO,timeHHMM,cal,isLeap,birthPlace(city));
  return compute(r.y,r.m,r.d,r.hf,r.yaja,r.jd);
}

export function sipsung(c:Chart):number[]{
  const me=c.dayMasterEl;
  const els=[GAN_EL[c.yGan],ZHI_EL[c.yZhi],GAN_EL[c.mGan],ZHI_EL[c.mZhi],ZHI_EL[c.dZhi]];
  if(c.hGan!==null){els.push(GAN_EL[c.hGan],ZHI_EL[c.hZhi!]);}
  const d=[0,0,0,0,0];
  for(const e of els){if(e===me)d[0]++;else if((me+1)%5===e)d[1]++;else if((me+2)%5===e)d[2]++;else if((e+2)%5===me)d[3]++;else if((e+1)%5===me)d[4]++;}
  return d; // [비겁,식상,재성,관성,인성]
}
export function todayPillar(y:number,m:number,d:number){
  const i=((jdn(y,m,d)+49)%60+60)%60, g=i%10;
  return {gan:g,zhi:i%12,el:GAN_EL[g]};
}

// ── 원국: 사주팔자 판 표시 모델 ──────────────────
export type Pillar = { pos:string; gan:number; zhi:number; ganEl:number; zhiEl:number; sip:string };
export function wonguk(c:Chart):Pillar[]{
  const me=GAN_EL[c.dGan];
  const sipOf=(g:number,isDay:boolean)=>{ if(isDay)return '일원'; const t=GAN_EL[g];
    if(t===me)return '비겁'; if((me+1)%5===t)return '식상'; if((me+2)%5===t)return '재성'; if((t+2)%5===me)return '관성'; return '인성';};
  const cols:Pillar[]=[
    {pos:'年',gan:c.yGan,zhi:c.yZhi,ganEl:GAN_EL[c.yGan],zhiEl:ZHI_EL[c.yZhi],sip:sipOf(c.yGan,false)},
    {pos:'月',gan:c.mGan,zhi:c.mZhi,ganEl:GAN_EL[c.mGan],zhiEl:ZHI_EL[c.mZhi],sip:sipOf(c.mGan,false)},
    {pos:'日',gan:c.dGan,zhi:c.dZhi,ganEl:GAN_EL[c.dGan],zhiEl:ZHI_EL[c.dZhi],sip:sipOf(c.dGan,true)},
  ];
  if(c.hGan!==null&&c.hZhi!==null)
    cols.push({pos:'時',gan:c.hGan,zhi:c.hZhi,ganEl:GAN_EL[c.hGan],zhiEl:ZHI_EL[c.hZhi],sip:sipOf(c.hGan,false)});
  return cols;
}

// ── 신살: 명식에서 드러나는 특수 부호 ──────────────
//   사주아이류가 "어떻게 알았지" 반응을 끌어내는 핵심 장치.
//   대표(경영자) 정서에 맞춰 위엄 있는 참모 어투로 서술한다.
export type Sinsal = { key:string; name:string; hanja:string; head:string; body:string };
const has=(arr:(number|null)[],set:number[])=>arr.some(z=>z!==null&&set.includes(z as number));
export function sinsal(c:Chart):Sinsal[]{
  const out:Sinsal[]=[];
  const dj=`${c.dGan}_${c.dZhi}`;
  const zhis=[c.yZhi,c.mZhi,c.dZhi,c.hZhi];
  // 괴강살 — 庚辰·庚戌·壬辰·壬戌·戊戌
  if(['6_4','6_10','8_4','8_10','4_10'].includes(dj))
    out.push({key:'괴강',name:'괴강살',hanja:'魁罡殺',
      head:'우두머리로 태어난, 물러섬을 모르는 대장부',
      body:'일주에 <b>괴강</b>이 앉았습니다. 만인을 이끄는 극단의 리더 부호라, 어중간을 못 견디고 끝을 봐야 직성이 풀리셨을 겁니다. 평사원으로는 답답해 스스로 판을 벌이셨을 자리: 다만 그 강함이 사람을 눌러 홀로 서기도 쉬우니, 힘을 거둘 때를 아는 것이 그릇의 완성입니다.'});
  // 백호대살 — 甲辰·乙未·丙戌·丁丑·戊辰·壬戌·癸丑
  if(['0_4','1_7','2_10','3_1','4_4','8_10','9_1'].includes(dj))
    out.push({key:'백호',name:'백호살',hanja:'白虎殺',
      head:'크게 얻거나 크게 잃거나, 어중간이 없는 승부의 별',
      body:'일주에 <b>백호</b>가 실렸습니다. 판이 커질수록 살아나는 기질이라, 남들이 몸 사릴 때 대표님은 오히려 크게 지르셨을 겁니다. 그 배포가 오늘을 만들었으나, 한 번의 큰 건에 전부를 거는 습관은 화가 되니 하한선을 정해두고 움직이는 편이 낫습니다.'});
  // 양인살 — 양간 일간이 제왕지를 볼 때
  const yangin:Record<number,number>={0:3,2:6,4:6,6:9,8:0};
  if(yangin[c.dGan]!==undefined && c.dZhi===yangin[c.dGan])
    out.push({key:'양인',name:'양인살',hanja:'羊刃殺',
      head:'칼을 쥔 손: 밀어붙이는 힘이 곧 무기이자 흉기',
      body:'일지에 <b>양인</b>이 들었습니다. 한번 방향이 서면 좌우 안 보고 끝까지 미는 강력한 추진력: 큰 건을 뚫어내는 대표님의 진짜 힘입니다. 다만 그 칼끝이 안으로 향하면 무리한 저가·과속으로 스스로를 베니, 결단의 순간마다 물러설 선을 함께 정해 두면 좋습니다.'});
  // 천을귀인 — 일간별 귀인 지지
  const gwiin:Record<number,number[]>={0:[1,7],4:[1,7],6:[1,7],1:[0,8],5:[0,8],2:[11,9],3:[11,9],7:[6,2],8:[5,3],9:[5,3]};
  if(has(zhis,gwiin[c.dGan]||[]))
    out.push({key:'천을',name:'천을귀인',hanja:'天乙貴人',
      head:'결정적 순간마다 사람이 붙는, 타고난 귀인복',
      body:'명식에 <b>천을귀인</b>이 있습니다. 사주 중 으뜸으로 치는 길신: 벼랑 끝이라 생각한 자리에서 뜻밖의 사람·발주처가 손을 내밀어준 경험이 한두 번이 아니셨을 겁니다. 이 복은 사람에게 정을 들일수록 커지니, 관계를 넓게 오래 보는 편이 낫습니다.'});
  // 현침살 — 甲午·甲申·辛卯·辛未 일주
  if(['0_6','0_8','7_3','7_7'].includes(dj))
    out.push({key:'현침',name:'현침살',hanja:'懸針殺',
      head:'입만 열면 정곡을 찌르는, 바늘 같은 예리함',
      body:'일주에 <b>현침</b>이 섰습니다. 남이 못 보는 허점을 단번에 짚어내는 날카로운 통찰: 협상 테이블에서 대표님의 무기입니다. 다만 그 말이 바늘이라 옳은 말도 상처를 남기니, 정확함 뒤에 한마디 온기를 더하면 사람이 남습니다.'});
  // 역마살 — 지지 寅申巳亥
  if(has(zhis,[2,8,5,11]))
    out.push({key:'역마',name:'역마살',hanja:'驛馬殺',
      head:'한자리에 못 앉는, 넓힐수록 사는 확장의 기운',
      body:'명식에 <b>역마</b>가 붙었습니다. 가만히 지키는 것보다 현장을 돌고 판을 넓힐 때 운이 트이는 기질: 지역·업역을 넓히는 확장이 대표님께 유리합니다. 다만 벌인 판이 많아 관리에서 새기 쉬우니, 뻗을 때일수록 안살림 챙길 사람을 곁에 두는 편이 낫습니다.'});
  // 화개살 — 일지 辰戌丑未
  if([4,10,1,7].includes(c.dZhi) && out.length<2)
    out.push({key:'화개',name:'화개살',hanja:'華蓋殺',
      head:'무리 속에서도 끝내 혼자인, 고독한 장인의 별',
      body:'일지에 <b>화개</b>가 앉았습니다. 사람은 많이 겪되 속을 다 내주진 않는, 한 분야를 깊이 파는 전문가의 부호입니다. 외로우셨을 겁니다. 허나 그 고독이 남들 못 따라오는 전문성을 벼렸으니, 이제는 그 깊이를 사람 키우는 데 나눠 쓰실 때입니다.'});
  return out.slice(0,2);
}

// ── 사정률 (결정론적 · 서버에서만 정밀값 산출) ─────────
const TILT:Record<string,number>={in:2,bi:1,jae:1,sik:-1,gwan:-2};
function mulberry32(a:number){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export function mkBridge(rel:string,me:number,td:number){const M=EL[me],D=EL[td];
  if(rel==='in')return `명리에서는 오늘의 <b>${D}</b> 기운이 대표님의 <b>${M}</b> 기운을 돕는 관계로 봅니다. 도움과 협력을 살펴보는 날로 해석합니다.`;
  if(rel==='bi')return `명리에서는 오늘과 대표님의 <b>${M}</b> 기운이 같은 관계로 봅니다. 추진력과 협업의 균형을 살펴보는 날로 해석합니다.`;
  if(rel==='jae')return `명리에서는 대표님이 오늘의 <b>${D}</b> 기운을 다스리는 관계로 봅니다. 실속과 마무리를 살펴보는 날로 해석합니다.`;
  if(rel==='sik')return `명리에서는 대표님의 <b>${M}</b> 기운이 <b>${D}</b>${josa(D, '로')} 이어지는 관계로 봅니다. 표현과 활동에 힘을 쓰되 소모를 살펴보는 날로 해석합니다.`;
  return `명리에서는 오늘의 <b>${D}</b> 기운이 대표님의 <b>${M}</b> 기운을 누르는 관계로 봅니다. 부담과 준비 상태를 점검하는 날로 해석합니다.`;}
export type Sajeong = {
  rel:string; tilt:number; up:boolean;
  dir:string; bandLo:string; bandHi:string; pos:number; bridge:string;
  precise:string; // ⚠️ 유료값 · API에서 잠금 시 응답 전 제거
};
// ── 세운: 그 해의 간지 × 명식 상성 ─────────────────
// 타고난 사주는 고정이지만, 그 해(세운)가 명식을 살리느냐 누르느냐로
// '올해의 흐름'은 매년 바뀐다. 대표·회사·궁합을 연도별로 보는 근거.
export type Seun = { year:number; rel:string; el:number; gan:number; zhi:number; hanja:string; tilt:number };
export function seunOf(c:Chart, year:number):Seun{
  const y=yearGanji(year);
  const rel=relation(c.dayMasterEl,y.el);
  return { year, rel, el:y.el, gan:y.g, zhi:y.z, hanja:y.hanja, tilt:(TILT[rel]??0) };
}
export function sajeong(c:Chart, today:{gan:number;zhi:number;el:number}):Sajeong{
  const rel=relation(c.dayMasterEl,today.el), t=TILT[rel];
  const seed=((c.yGan*31+c.yZhi*17+c.mGan*13+c.mZhi*7+c.dGan*3+c.dZhi)*997+(today.gan*11+today.zhi)*61)>>>0;
  const r=mulberry32(seed)();
  const center=100+t*0.35+(r-0.5)*0.4;
  const precise=Math.round(center*100)/100;
  const up=t>0;
  return {
    rel, tilt:t, up,
    dir: up?'상단 밴드':'하단 밴드',
    bandLo:(up?100.0:98.6).toFixed(1), bandHi:(up?101.2:100.2).toFixed(1),
    pos: Math.max(4,Math.min(96,(precise-98)/4*100)),
    bridge: mkBridge(rel,c.dayMasterEl,today.el),
    precise: precise.toFixed(2),
  };
}
