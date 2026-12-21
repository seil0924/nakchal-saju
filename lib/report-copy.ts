import {companyHero,companyStudy} from './company-study';
// lib/report-copy.ts — 낙찰사주 리포트 카피 + 섹션 생성 (서버 전용)
// ⚠️ 유료 섹션 텍스트는 이 모듈에서만 생성됩니다. 클라이언트로 직접 노출 금지.
import 'server-only';
import { GAN, ZHI, EL, EL_HEX, SIP, pil, sipsung, relation, todayPillar, sinsal, sajuYearOf, type Chart, type Sajeong } from './engine';
import { threePillars, matchTycoon, TYPE_NAME, TYPE_DESC, TYPE_GOOD, TYPE_RISK, TYPE_WAY, TYPE_MYEONG, TYPE_USER, TYPE_BIZ, type TyMatch } from './tycoon';
import { sealSvg } from './seal';
import { baljuHero, baljuSection } from './balju-reading';
import { josa } from './josa';
import { kstYmd } from './kst';
import { CAT_INFO } from './report-categories';
import { representativeSections } from './interpretation-copy';
import { contracts, cardScene, ownerScenes } from './owner-reading';
import { judgeSajang } from './sajang';
import { interpretChart } from './saju-interpretation';
import type { PaidPreview } from './paid-preview';
import {agreement,agreementOpening,agreementDetail} from './agreement-story';
import { calendarDays, calendarDetail, calendarOverview, calendarToday } from './business-window';
import { bizYearHtml, bizYearIntro, yearHero, yearWindow } from './business-year-calendar';
// 서버는 UTC 라 new Date() 의 날짜가 한국 새벽에 하루 늦다. 날짜는 한국 기준으로만 읽는다.
const kstNow=()=>{const [y,m,d]=kstYmd().split('-').map(Number);return {y,m,d};};
import { radarSvg, barsSvg, lineSvg, ringSvg } from './report-charts';

// 인명 조사(받침 유무) 자동 보정 — '아사 캔들러을' 같은 오류 방지
const josaEB = (w: string, withB: string, noB: string): string => { const s = (w||'').replace(/\([^)]*\)/g, '').trim(); const ch = s.charCodeAt(s.length - 1); const h = ch >= 0xac00 && ch <= 0xd7a3; return (h && (ch - 0xac00) % 28 !== 0) ? withB : noB; };

// 鏡 — 해외 거장(작고) 닮은 사주 (무료 바이럴 훅)
function twinHtml(tm:TyMatch, me:number, myDist:number[], myGan?:string){
  const lv = tm.level==='twin' ? '닮은 사주' : tm.level==='near' ? '가까운 사주' : '결이 비슷한 사주';
  const t=tm.tycoon;
  const dl=(d:number[])=>d.map((n,i)=>`${EL[i]}${n}`).join('·');
  const chips = tm.matched.length
    ? `<div class="twinchips">${tm.matched.map(m=>`<span class="twc">${m}</span>`).join('')}</div>`
    : '';
  const myGanChar = myGan || EL[me];
  const tyGanChar = (tm.pills||'')[0] || EL[tm.el];
  const sealcmp = `<div class="sealcmp"><div class="scin">`+
    `<div class="scside"><div class="scwrap">${sealSvg(myDist,myGanChar,132)}</div><div class="scnm">대표님</div><div class="scr">${EL[me]} 기운</div></div>`+
    `<div class="scmid"><div class="scpct">${tm.count}<em>/6</em></div><div class="scpl">닮음</div></div>`+
    `<div class="scside"><div class="scwrap">${sealSvg(tm.tyDist,tyGanChar,132)}</div><div class="scnm">${t.name}</div><div class="scr">${EL[tm.el]} 기운</div></div>`+
    `</div><div class="sccap">얼굴이 아니라 <b>명식의 문양</b>입니다. 인장은 두 명식의 표면 오행 분포를 보여줍니다</div></div>`;
  return `<div class="twinlead">대표님의 명을 국내외 거장 111인과 견줬습니다.<br>`+
    `가장 <b>${lv}</b>를 가진 사람은 <b>${t.name}</b>입니다.</div>`+
    sealcmp+
    `<div class="twincard">`+
      `<div class="tface" data-ink="${tm.el}">${tm.pills}</div>`+
      `<div class="tinfo"><div class="tnm">${t.name}</div>`+
      `<div class="ten">${t.en}</div><div class="tco">${t.co}</div></div>`+
    `</div>`+
    (tm.profile?`<div class="typrof"><div class="tprep">“${tm.profile.rep}”</div>`+
      `<div class="tpmeta"><span class="tpm"><i>분야</i>${tm.profile.field}</span><span class="tpm"><i>활동</i>${tm.profile.life}</span></div>`+
      `<div class="tpscale"><span class="tpsl">전성기 · 이룬 것</span><p>${tm.profile.scale}</p></div>`+
      `<div class="tparc"><span class="tpsl">연혁</span><p>${tm.profile.arc}</p></div></div>`:'')+
    `<p class="twbasis">대표님 삼주 <b>${dl(myDist)}</b> · ${t.name} 삼주 <b>${dl(tm.tyDist)}</b>: `+
    (tm.count?`두 명식에서 <b>${tm.matched.join('</b>·<b>')}</b>, 여섯 부호 중 ${tm.count}가지가 겹칩니다.`:`구조의 결이 닿습니다.`)+`</p>`+
    chips+
    `<p class="twinnote">※ 사업가의 출생 시각이 알려지지 않아 양쪽 모두 연·월·일 세 기둥만 비교했습니다. 명식의 구조를 견준 것으로, 재미로 보는 유형 비교일 뿐 그분들의 삶이나 대표님의 운을 단정하는 것이 아닙니다.</p>`;
}

// 투찰 택일은 '오늘부터 30일'로 본다(2026-10-21). 예전에는 달력의 이번 달(1일~말일)이라
// 21일에 결제한 손님은 남은 열흘치만 받았다. 사업운 캘린더(rollDays)와 같은 기준이다.
const GIL_DAYS=30;
type WinDay={y:number;m:number;d:number;dow:number;i:number};
// 오늘부터 n일. 달력 칸은 오늘이 든 주의 일요일부터 맞춘다(앞쪽 빈칸 = 오늘 이전).
function gilWindow(y:number,m:number,d:number,n=GIL_DAYS):WinDay[]{
  const out:WinDay[]=[];
  for(let i=0;i<n;i++){const dt=new Date(Date.UTC(y,m-1,d+i));
    out.push({y:dt.getUTCFullYear(),m:dt.getUTCMonth()+1,d:dt.getUTCDate(),dow:dt.getUTCDay(),i});}
  return out;
}
// 칸 안 날짜 — 첫 칸과 달이 바뀌는 1일에는 월을 붙인다.
const winLabel=(w:WinDay)=>(w.i===0||w.d===1)?`${w.m}/${w.d}`:`${w.d}`;
// 길일 목록 — 오늘이 든 달은 '23일', 다음 달로 넘어가면 '11/2'.
const gilList=(ws:WinDay[],baseM:number)=>ws.map(w=>w.m===baseM?`${w.d}일`:`${w.m}/${w.d}`).join(' · ');
// 길일 = 일진 천간이 대표 일간을 살리거나(인성) 같은 기운(비겁)이면서, 일진 지지가 대표 일지와 충하지 않는 날.
// 천간만 보면 30일 안 길일이 누구에게나 12일로 똑같이 나왔다(천간은 10일 주기라). 일지 충을 빼면서
// 사람마다, 날짜마다 수가 달라진다(2026-10-21).
const GAN_EL10=[0,0,1,1,2,2,3,3,4,4];
const stemGood=(c:Chart,w:{y:number;m:number;d:number})=>{const rel=relation(c.dayMasterEl,todayPillar(w.y,w.m,w.d).el);return rel==='in'||rel==='bi';};
const chungIlji=(c:Chart,w:{y:number;m:number;d:number})=>(todayPillar(w.y,w.m,w.d).zhi-c.dZhi+12)%12===6;
const isGil=(c:Chart,w:{y:number;m:number;d:number})=>stemGood(c,w)&&!chungIlji(c,w);
// 시진 — 시간의 천간은 그날 일진의 천간으로 정해진다(시두법: 갑·기일은 갑자시부터, 을·경일은 병자시부터 …).
// 그래서 같은 대표라도 날마다 유리한 시간이 바뀐다. 판정은 일진과 같은 원리(인성·비겁 유리, 재성 무난, 나머지 조심).
function sijinLv(me:number,dayGan:number):('g'|'m'|'c')[]{
  return Array.from({length:12},(_,z)=>{const hg=((dayGan%5)*2+z)%10;const rel=relation(me,GAN_EL10[hg]);
    return (rel==='in'||rel==='bi')?'g':rel==='jae'?'m':'c';});
}
const SJ_HANJA=['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];

// 미리보기와 유료 본문이 같은 날짜·시진 문장을 사용한다.
function gilDayDetail(c:Chart,w:WinDay,baseM:number){
  const lv=sijinLv(c.dayMasterEl,todayPillar(w.y,w.m,w.d).gan);
  const hs=lv.map((v,z)=>v==='g'?`${SJ_HANJA[z]}시 ${SIJIN12[z][1]}`:'').filter(Boolean);
  return {label:`${w.m===baseM?w.d+'일':w.m+'/'+w.d} (${['일','월','화','수','목','금','토'][w.dow]})`,hours:hs.join(' · ')||'시진 고르게'};
}
export function taekilPaidPreview(c:Chart,y:number,m:number,d:number):PaidPreview|null{
  const ws=gilWindow(y,m,d), gil=ws.filter(w=>isGil(c,w));
  const first=gil[0];
  if(!first)return null;
  const row=gilDayDetail(c,first,m),last=ws[ws.length-1];
  return {cat:'sajeong',sectionMk:'擇',
    question:`내 사주로 고른 ${first.m}월 ${first.d}일에는 어느 시간대를 참고할까요?`,
    reason:`일간 ${GAN[c.dGan]}을 돕거나 같은 기운인 날 중 일지 ${ZHI[c.dZhi]}와 충하지 않는 날짜입니다.`,
    excerptTitle:`길일별 시진 중 1일 · ${first.y}년 ${first.m}월 ${first.d}일`,
    excerpt:`${row.label} · ${row.hours}`,
    next:[`${last.m}월 ${last.d}일까지 30일 전체 흐름`, `명리 기준 길일 ${gil.length}일의 날짜와 각 시간대`, '길일을 고른 조건과 표시 없는 날을 읽는 방법'],
  };
}

// 투찰 택일: 오늘부터 30일 길일 캘린더 (대표 일간을 살리는 일진 = 상단/생 날)
function choilHtml(c:Chart, y:number, m:number, d:number){
  const ws=gilWindow(y,m,d);
  const gil=ws.filter(w=>isGil(c,w));
  const cut=ws.filter(w=>stemGood(c,w)&&chungIlji(c,w));
  const WD=['일','월','화','수','목','금','토'];
  // 길일마다 유리한 시진(상품 설명의 약속). 시진 천간이 그날 일진 따라 바뀌니 날마다 다르다.
  const hours=gil.map(w=>{const row=gilDayDetail(c,w,m);
    return `<div class="gilrow"><b>${row.label}</b><span>${row.hours}</span></div>`;}).join('');
  let cells='';
  for(let i=0;i<ws[0].dow;i++) cells+='<div class="cd mute"></div>';
  for(const w of ws) cells+=`<div class="cd${isGil(c,w)?' gil':''}">${winLabel(w)}</div>`;
  const dh=['일','월','화','수','목','금','토'].map(x=>`<div class="cdh">${x}</div>`).join('');
  const last=ws[ws.length-1];
  return `<div class="choil">${dh}${cells}</div>`+
    `<p>오늘부터 <b>${last.m}월 ${last.d}일</b>까지 30일, 대표님 기운이 위로 뻗는 <b>투찰 길일</b>은 <b>${gil.length?gilList(gil,m):'해당 없음'}</b>입니다.</p>`+
    `<p>대표님 일간(${GAN[c.dGan]})을 돕는 일진을 명리 기준으로 골랐습니다. 실제 낙찰 가능성을 뜻하지 않으며, 일정은 공고의 마감 시각과 참가 조건을 우선해 정하세요.</p>`+
    (cut.length?`<p>천간은 좋지만 대표님 일지(${ZHI[c.dZhi]})와 충하는 <b>${gilList(cut,m)}</b>${josa(gilList(cut,m),'은')} 길일에서 뺐습니다. 기반이 흔들리는 날이라 큰 건을 걸기엔 무겁습니다.</p>`:'')+
    `<div class="gilhd">길일마다 유리한 시진</div><div class="gillist">${hours}</div>`+
    `<p>표시 없는 날은 위 길일 조건에 해당하지 않는 날입니다. 제출을 피해야 하는 날이라는 뜻은 아닙니다.</p>`;
}

const DMc=['한번 정하면 밀어붙여 새 판을 여는 개척형 대표이십니다.','현장을 달구고 사람을 움직이는 추진력의 대표이십니다.','신뢰로 오래 버티는 뚝심의 경영자이십니다.','빠르게 끊고 확실히 마무리하는 승부사형 대표이십니다.','판을 읽고 돌아갈 길을 찾는 지략형 대표이십니다.'];
const DMs=['굽히기 싫어 홀로 부딪히고, 원칙을 지키다 손해도 감수해오셨습니다.','빠르게 타올랐다 식으며, 속도와 감정 사이에서 홀로 애태워오셨습니다.','남의 짐까지 짊어지고, 답답할 만큼 참으며 버텨오셨습니다.','강한 만큼 부딪히고, 냉정하다는 오해 속에 홀로 결정해오셨습니다.','속을 잘 드러내지 않고, 정처 없이 흔들리는 시기를 홀로 견뎌오셨습니다.'];
const NAT=['곧게 뻗으려다 홀로 부러질 뻔한 대쪽 같은','타올랐다 스러지길 반복한 불 같은','다 짊어지고 묵묵히 버텨온 산 같은','홀로 벼려지며 단단해진 칼 같은','굽이굽이 돌아 흘러온 강 같은'];
const T1=['곧게만 가려다, 홀로 부러질 뻔한 적 있으시죠','뜨겁게 타오르다 혼자 식어버린 밤이 있으셨을 겁니다','다 짊어지고도 내색 못 한 세월이 있으셨죠','칼같이 끊어내고 돌아서 홀로 씁쓸했던 적 있으시죠','속을 안 보이며 홀로 흔들려온 길이었을 겁니다'];
const SIP_MEAN=['남에게 기대지 않고 스스로 짊어지는','날카로운 통찰과 결과물로 승부하는','판을 현실로 만들어 실리를 쥐는','무게를 견디며 조직을 이끄는','신중히 축적하고 인정으로 자리를 지키는'];
const STRONG_MEAN=['뻗어나가는 추진력이 강하다','사람을 끌고 표현하는 힘이 세다','버티고 감싸는 무게가 있다','끊고 결단하는 힘이 강하다','읽고 흐르는 지혜가 깊다'];
const STRONG_RISK=['부러질 만큼 밀어붙이기 쉽습니다','타올랐다 쉬 식습니다','굼떠 때를 놓치기 쉽습니다','차갑게 끊어 외로워지기 쉽습니다','정처 없이 흔들리기 쉽습니다'];
const LACK=['새로 뻗어나갈 기회가','사람의 인정과 드러남이','든든한 기반과 안정이','칼같은 결단과 매듭이','융통과 물러설 여유가'];
const NUM_EL=['3·8','2·7','5·10','4·9','1·6'];const COLOR_EL=['초록·청록','빨강·자주','노랑·금','흰색·은','검정·남색'];const DIR_EL=['동쪽','남쪽','중앙','서쪽','북쪽'];const PLACE_EL=['나무가 우거진 동쪽·산림 지대','볕 잘 드는 남쪽·따뜻한 고장','너른 평지·안정된 중앙 터','정갈하고 단단한 서쪽','물가·트인 북쪽'];
const DEC_T=['한번 정하면 끝을 보는 사람, 그게 독이 될 때가 있습니다','기세가 오르면 판을 뒤집지만, 식으면 무너집니다','좀처럼 안 움직이나, 한번 정하면 태산입니다','군더더기 없이 끊는 결단, 그 뒤가 외롭습니다','서두르지 않고 흐름을 타 파고듭니다'];
const DEC_A=['방향이 서면 좌고우면 없이 끝을 보는','기세를 몰아 판을 뒤집는','서두르지 않고 끝까지 버티는','군더더기 없이 끊고 매듭짓는','상황을 읽어 물처럼 파고드는'];
const DEC_R=['어긋난 판에서도 물러서지 못해 손해를 키웁니다','과열되면 냉정을 잃어 무리한 저가를 던집니다','때를 놓쳐 좋은 건을 흘려보내기 쉽습니다','정 없이 끊어 관계와 기회를 함께 잃기 쉽습니다','우유부단해 결정적 순간을 놓치기 쉽습니다'];
const DEC_V=['방향은 밀되 물러설 하한선을 미리 정해 두세요','달아오를수록 마감 직전까지 속도를 아끼세요','평소의 뚝심대로 가되 실기하지 않는 편이 낫습니다','끊기 전에 한 번만 상대의 사정을 헤아리세요','흐름을 읽되 결단의 순간은 놓치지 않는 편이 낫습니다'];
const PPL_T=['원칙으로 이끌다 홀로 외로워진 리더','열기로 모으나 식으면 허해지는 좌장','다 품으려다 홀로 짐을 진 큰형','기준으로 가르는 냉정한 장수','속을 안 보여 다가가기 어려운 책사'];
const PPL_A=['원칙을 곧게 요구하는','열기로 사람을 끌어모으는','신의로 다 품는','예의 없는 자를 가차 없이 가르는','속을 잘 드러내지 않는'];
const PPL_E=['존경은 받되 거리감을 줍니다','따르게 하나 식으면 흩어지기 쉽습니다','기대다 지쳐 홀로 남기 쉽습니다','유능하나 다가가기 어렵다는 말을 듣습니다','믿음직하나 속을 모르겠다는 말을 듣습니다'];
const PPL_V=['원칙 뒤의 마음을 한마디로 표현하세요','열기를 오래 끌 신의를 더하세요','짐을 나눠 지우고 스스로도 기대세요','끊기 전에 한 박자만 사정을 헤아리세요','약한 모습도 가끔 보여 곁을 내주세요'];
const WL_T=['새로 벌일 땐 강한데, 지킬 때가 문제입니다','들어올 땐 크고 나갈 땐 더 큰 기복의 재물운','더디지만 쌓이면 무너지지 않는 재물운','맺고 끊어 결실을 남기는 재물운','흐르게 둘수록 불어나는 재물운'];
const WL_A=['한자리 안주 없이 새 사업으로','기세를 타 크게','서두르지 않고 실물로 차곡차곡','과감히 결단해 매듭지어','고이지 않게 굴려'];
const WL_R=['벌인 판이 많아 관리에서 새기 쉽습니다','들뜬 때의 과감한 지출을 조심하세요','기회 앞에 몸을 사려 놓치기 쉽습니다','인정에 흔들려 끊을 때를 놓치기 쉽습니다','큰돈을 한번에 노리는 투기는 독입니다'];
const WL_V=['벌인 만큼 챙길 관리 체계를 두면 좋습니다','오를 때 실물·저축으로 묶어두는 편이 낫습니다','기회엔 평소보다 반 박자 빠르게','맺을 자리와 끊을 자리를 냉정히 가르세요','안정적 저축과 실물 위주로 굴리면 좋습니다'];
const CL_MIS=['고집 세다','변덕스럽다','답답하다','차갑다','속 모를 사람이다'];
const CL_TURN=['자신을 찌르는 데가 아니라 판을 여는 데','태우는 데가 아니라 데우는 데','짊어지는 데가 아니라 세우는 데','베는 데가 아니라 지키는 데','흘려보내는 데가 아니라 모으는 데'];
// ── 대표 사주 심화(사주아이식) — 일간(me 0~4)별 추가 서술. 각 섹션을 3줄→8줄 이상으로.
// 器 심화: 타고난 그릇을 사업 언어로 풀어, 스스로를 알아본 듯한 몰입을 만든다.
const DM_D1=[
 '나무의 기운은 위로 곧게 뻗으려는 성질입니다. 대표님이 남 밑에 오래 못 계시고 결국 당신 이름을 걸고 일을 벌이신 것도, 굽히기보다 뻗으려는 이 목의 본성 때문입니다.',
 '불의 기운은 사방을 밝히고 사람을 끌어모읍니다. 대표님이 계신 자리엔 늘 사람과 열기가 도는데, 이는 억지가 아니라 타고난 화의 발산력이 그렇게 만드는 것입니다.',
 '흙의 기운은 만물을 품고 자리를 지킵니다. 대표님이 화려함보다 신용과 뒷심으로 여기까지 오신 것은, 쉽게 흔들리지 않는 이 토의 무게 덕입니다.',
 '쇠의 기운은 벼려질수록 단단해지고 끊을 땐 확실히 끊습니다. 대표님이 결단이 빠르고 뒤끝 없이 매듭짓는 것은, 담금질로 완성되는 금의 본성입니다.',
 '물의 기운은 막히면 돌아가고 낮은 곳으로 스며듭니다. 대표님이 정면충돌보다 흐름을 읽어 파고드는 것은, 형세를 읽는 수의 지혜 때문입니다.'];
const DM_D2=[
 '그래서 대표님은 잘될 땐 누구보다 크게 뻗지만, 한번 꺾이면 홀로 그 상처를 오래 곱씹으십니다. 이 리포트는 그 뻗는 힘은 살리고 부러지는 자리는 미리 받쳐 두려는 것입니다.',
 '그래서 대표님은 기세가 오를 땐 판을 뒤집지만, 열기가 식으면 스스로도 감당 못 할 허탈에 빠지십니다. 관건은 그 불을 오래 지피는 장작을 곁에 두는 일입니다.',
 '그래서 대표님은 좀처럼 무너지지 않지만, 때로는 그 진중함이 결정을 늦춰 좋은 건을 흘려보내게도 합니다. 버티는 힘에 반 박자의 속도만 더하면 됩니다.',
 '그래서 대표님은 남들이 망설일 때 끊어내 기회를 쥐지만, 그 서슬에 사람이 상해 홀로 남기도 하십니다. 베는 칼에 품을 여백만 더하면 그릇이 완성됩니다.',
 '그래서 대표님은 위기에 강하고 좀처럼 밑천을 안 보이지만, 그 신중함이 지나쳐 결정적 순간을 놓치기도 하십니다. 흐름을 읽되 뛰어들 한 번의 타이밍만 벼리면 됩니다.'];
// 決 심화
const DEC_X1=[
 '실제 투찰 현장은 이렇습니다. 대표님은 한번 “이 건은 간다” 마음먹으면, 경쟁이 붙어 판이 과열돼도 좀처럼 발을 못 빼십니다. 이기고 싶어서가 아니라, 물러서는 것 자체를 지는 것으로 느끼시기 때문입니다.',
 '실제 투찰 현장은 이렇습니다. 대표님은 분위기가 달아오르면 순식간에 결정하십니다. 그 순발력이 남들 재는 사이 건을 낚아채지만, 열이 오른 상태의 숫자는 나중에 대표님 발목을 잡기도 합니다.',
 '실제 투찰 현장은 이렇습니다. 대표님은 남들이 다 넣은 뒤에야 신중히 움직이십니다. 그 무게가 실수를 줄이지만, 재는 사이 이미 판이 닫혀 좋은 건을 놓치신 적도 있으실 겁니다.',
 '실제 투찰 현장은 이렇습니다. 대표님은 애매한 건은 미련 없이 버리고 될 건에 집중하십니다. 그 선택과 집중이 강점이지만, 너무 빨리 끊어 나중에 아까운 건이 되기도 합니다.',
 '실제 투찰 현장은 이렇습니다. 대표님은 무리에 휩쓸리지 않고 형세를 끝까지 읽으십니다. 그 냉정함이 저가 출혈을 막아주지만, 재고 또 재다 결단의 순간을 넘겨버리기도 합니다.'];
const DEC_X2=[
 '그러니 대표님께 필요한 단 하나의 규칙은 “물러설 하한선을 투찰 전에 종이에 적어 두는 것”입니다. 뻗는 힘은 그대로 두되, 부러지는 지점만 미리 정해 두면 대표님의 결단은 무기가 됩니다.',
 '그러니 대표님께 필요한 단 하나의 규칙은 “최종 숫자는 열이 식은 아침에 확정하는 것”입니다. 불의 순발력은 살리되, 마지막 결재만 차갑게 하면 기복이 사라집니다.',
 '그러니 대표님께 필요한 단 하나의 규칙은 “검토 마감 시각을 미리 못 박아 두는 것”입니다. 신중함은 지키되 그 시각엔 반드시 결정하면, 놓치는 건이 사라집니다.',
 '그러니 대표님께 필요한 단 하나의 규칙은 “끊기 전에 딱 하루만 묵히는 것”입니다. 결단의 속도는 그대로 두되 하루의 여백만 두면, 아까운 인연과 건을 지킬 수 있습니다.',
 '그러니 대표님께 필요한 단 하나의 규칙은 “읽기를 마칠 시점을 스스로 정해 두는 것”입니다. 형세를 읽는 힘에 결단의 마감선만 그으면, 대표님은 판을 지배하게 됩니다.'];
// 人 심화
const PPL_X1=[
 '핵심 인재를 곁에 남기시려면, 대표님이 세운 원칙 뒤에 있는 “왜”를 말로 풀어 주셔야 합니다. 대표님껜 당연한 기준이 직원에겐 차가운 벽으로 보이기 때문입니다.',
 '핵심 인재를 곁에 남기시려면, 처음의 열기를 오래 끌 신의를 더하셔야 합니다. 사람은 뜨거울 때 모였다가 식으면 흩어지는데, 그 사이를 메우는 것은 변치 않는 약속입니다.',
 '핵심 인재를 곁에 남기시려면, 다 짊어지지 마시고 짐을 나눠 지우셔야 합니다. 대표님이 혼자 감당하실수록 유능한 직원은 자기 자리가 없다고 느껴 떠납니다.',
 '핵심 인재를 곁에 남기시려면, 끊기 전에 한 박자만 상대의 사정을 헤아리셔야 합니다. 대표님의 정확한 판단은 옳지만, 그 서슬에 사람은 다음 차례가 자신일까 두려워합니다.',
 '핵심 인재를 곁에 남기시려면, 가끔은 대표님의 약한 속도 보여 주셔야 합니다. 늘 속을 감추시면 유능한 사람일수록 “믿음직하나 속을 모르겠다”며 거리를 둡니다.'];
const PPL_X2=[
 '조직에서 대표님은 기준을 세우는 사람이지, 분위기를 데우는 사람은 아니십니다. 그러니 곁에 사람의 온기를 채워 줄 2인자를 두시면, 대표님의 원칙이 비로소 조직을 살립니다.',
 '조직에서 대표님은 불을 지피는 사람이지, 불씨를 지키는 사람은 아니십니다. 그러니 곁에 살림을 챙기는 진중한 사람을 두시면, 대표님의 열기가 오래 갑니다.',
 '조직에서 대표님은 다 품는 사람이지, 매섭게 쳐내는 사람은 아니십니다. 그러니 곁에 냉정히 선을 긋는 참모를 두시면, 대표님의 품이 이용당하지 않습니다.',
 '조직에서 대표님은 끊고 가르는 사람이지, 어루만지는 사람은 아니십니다. 그러니 곁에 사람을 다독일 온화한 이를 두시면, 대표님의 결단이 조직을 흔들지 않습니다.',
 '조직에서 대표님은 형세를 읽는 사람이지, 앞장서 외치는 사람은 아니십니다. 그러니 곁에 대표님의 판단을 실행으로 밀어붙일 추진형을 두시면, 지략이 성과가 됩니다.'];
// 財 심화
const WL_X1=[
 '재물의 때로 보면, 대표님은 새 판을 벌이는 초입에 돈이 붙습니다. 다만 벌인 일이 많아질수록 관리에서 새니, 확장의 순간마다 “거둘 사람”을 함께 세워 두셔야 합니다.',
 '재물의 때로 보면, 대표님은 기세가 오른 구간에 크게 법니다. 그러나 그 들뜬 때의 과감한 지출이 곧 구멍이 되니, 오를 때 실물과 저축으로 절반을 묶어 두면 좋습니다.',
 '재물의 때로 보면, 대표님은 더디어도 쌓이면 무너지지 않습니다. 문제는 기회 앞에서 몸을 사려 놓치는 것이니, 확신이 서는 건엔 평소보다 반 박자 빠르게 움직이는 편이 낫습니다.',
 '재물의 때로 보면, 대표님은 맺고 끊어 결실을 남기는 분입니다. 다만 인정에 흔들려 끊을 때를 놓치면 손실이 커지니, 맺을 자리와 끊을 자리를 숫자로 미리 갈라 두는 편이 낫습니다.',
 '재물의 때로 보면, 대표님은 고이지 않게 굴릴수록 불어납니다. 한 곳에 큰돈을 묶거나 한 방을 노리는 투기는 독이니, 여러 갈래로 흐르게 두고 지켜보면 좋습니다.'];
const WL_X2=[
 '돈이 새는 자리는 대개 “벌여 놓고 끝까지 안 챙긴 곳”입니다. 대표님은 시작엔 강하나 마무리에서 빠지시니, 수주보다 정산과 회수에 사람과 시스템을 붙이면 재물이 남습니다.',
 '돈이 새는 자리는 대개 “기분 좋을 때 내지른 곳”입니다. 대표님은 오를 때 크게 쓰시니, 지출 결정만큼은 하루 묵혀 식은 머리로 하시면 기복이 잦아듭니다.',
 '돈이 새는 자리는 대개 “아까워서 못 끊은 곳”입니다. 대표님은 신의로 오래 끌고 가시니, 적자 나는 거래처·사업은 냉정히 손절하는 기준선을 세워 두면 좋습니다.',
 '돈이 새는 자리는 대개 “정에 이끌려 봐준 곳”입니다. 대표님은 판단은 정확하나 사람 앞에서 무뎌지시니, 돈 문제만은 계약서와 숫자로만 대하시면 결실이 지켜집니다.',
 '돈이 새는 자리는 대개 “좋은 게 좋다고 미룬 곳”입니다. 대표님은 흐름은 잘 읽으나 매듭을 미루시니, 받을 돈과 낼 돈의 기한만 칼같이 지키면 순환이 재물이 됩니다.'];
// 士 심화 마무리
// 五 심화 — 강한 오행(사업 강점)·약한 오행(보완처)
const FIVE_S=[
 '넘치는 <b>목</b>은 “새로 벌이는 힘”입니다. 신규 사업·확장·개척에서 대표님을 따라올 사람이 드뭅니다. 다만 벌인 것을 다 끝맺기 전에 또 벌이면, 힘이 흩어져 뿌리가 얕아집니다.',
 '넘치는 <b>화</b>는 “사람을 끌고 드러내는 힘”입니다. 영업·홍보·대외 관계에서 강점이 분명합니다. 다만 과열되면 실속 없이 소문만 앞서니, 불길을 안으로 모으는 관리가 필요합니다.',
 '넘치는 <b>토</b>는 “버티고 신용을 쌓는 힘”입니다. 오래 가는 거래·기반 사업에서 무너지지 않습니다. 다만 지나치면 변화를 무겁게 여겨 때를 놓치니, 결단의 속도를 의식적으로 당기세요.',
 '넘치는 <b>금</b>은 “끊고 결단하는 힘”입니다. 정리·구조조정·승부처에서 냉정하게 판을 가릅니다. 다만 지나치면 사람과 기회를 함께 베어 외로워지니, 벨 자리를 좁히세요.',
 '넘치는 <b>수</b>는 “읽고 흐르는 힘”입니다. 정보·전략·위기관리에서 남보다 멀리 봅니다. 다만 지나치면 재기만 하다 실행이 늦으니, 뛰어들 한 번의 타이밍을 벼리세요.'];
const FIVE_W=[
 '비거나 옅은 <b>목</b>은 “새로 뻗을 활로”가 아쉽다는 뜻입니다. 익숙한 것만 붙들기 쉬우니, 동쪽·초록·신규 시도로 뻗는 기운을 일부러 곁에 두는 편이 낫습니다.',
 '비거나 옅은 <b>화</b>는 “드러내고 알리는 힘”이 아쉽다는 뜻입니다. 좋은 실력을 안에만 두기 쉬우니, 남쪽·붉은색·사람 만나는 자리로 온기를 채우면 좋습니다.',
 '비거나 옅은 <b>토</b>는 “든든한 기반과 안정”이 아쉽다는 뜻입니다. 판을 넓히기 전에 중심이 흔들리기 쉬우니, 중앙·노란색·실물 자산으로 뿌리를 내리세요.',
 '비거나 옅은 <b>금</b>은 “끊고 매듭짓는 결단”이 아쉽다는 뜻입니다. 벌인 일을 못 정리해 끌기 쉬우니, 서쪽·흰색·명확한 마감 규칙으로 매듭의 힘을 채우는 편이 낫습니다.',
 '비거나 옅은 <b>수</b>는 “돌아가고 물러설 여유”가 아쉽다는 뜻입니다. 정면으로만 부딪혀 지치기 쉬우니, 북쪽·검은색·쉬어가는 여백으로 융통을 채우면 좋습니다.'];
// 方 심화
const DIR_X=[
 '이 방면의 현장·발주처는 대표님께 새로 뻗을 활로를 열어 줍니다. 반대로 서쪽으로 치우친 큰 건은 자꾸 눌리는 느낌이 드실 텐데, 아예 피하기보다 한 박자 신중히 검토하시면 됩니다.',
 '이 방면의 현장·발주처는 대표님을 알아봐 주고 드러나게 해 줍니다. 반대로 북쪽에 치우친 건은 유독 반응이 더디게 느껴지실 테니, 결과를 서두르지 말고 여유를 두면 좋습니다.',
 '이 방면의 현장·발주처는 대표님께 안정된 뒷심을 실어 줍니다. 반대로 동쪽으로 급히 벌이는 건은 뿌리가 얕아지기 쉬우니, 기반을 다진 뒤 넓히세요.',
 '이 방면의 현장·발주처는 대표님의 결단이 깔끔하게 통하는 자리입니다. 반대로 남쪽의 과열된 경쟁 건은 감정이 실리기 쉬우니, 숫자로만 판단하세요.',
 '이 방면의 현장·발주처는 대표님께 흐름을 읽을 여유를 줍니다. 반대로 중앙·내륙의 무거운 건은 답답하게 느껴지실 수 있으니, 초반에 페이스를 정해 두는 편이 낫습니다.'];
const SA_X=[
 '대표님이 홀로 부딪히며 세운 그 원칙들이, 실은 회사를 지탱해 온 대들보였습니다. 이제는 그 대쪽 같은 힘을 스스로를 찌르는 데가 아니라, 사람을 세우고 판을 여는 데 쓰실 때입니다.',
 '대표님이 뜨겁게 타오르며 켜 온 그 불이, 실은 사람들이 모여든 이유였습니다. 이제는 그 열기를 홀로 태워 없애지 마시고, 곁을 데우고 오래 지피는 온기로 바꾸실 때입니다.',
 '대표님이 묵묵히 짊어져 온 그 무게가, 실은 아무도 못 무너뜨린 신용이었습니다. 이제는 그 짐을 홀로 다 지지 마시고, 나눠 세우고 함께 기대는 기둥으로 바꾸실 때입니다.',
 '대표님이 홀로 벼려 온 그 날카로움이, 실은 위기마다 회사를 살린 칼이었습니다. 이제는 그 칼을 베는 데만 쓰지 마시고, 지킬 것을 지키는 방패로도 함께 쓰실 때입니다.',
 '대표님이 속을 감추며 읽어 온 그 형세가, 실은 남들이 못 본 길을 찾아낸 눈이었습니다. 이제는 그 지혜를 흘려보내지 마시고, 사람과 기회를 곁에 모으는 그릇으로 바꾸실 때입니다.'];
// 발주처 상품은 기존 궁합 계산을 유지하고 설립일과 대표 일간에 맞춘 사례를 붙인다.
function baljuMatch(owner:Chart,client:Chart,seun?:import('./engine').Seun) {
  const rel=relation(owner.dayMasterEl,client.dayMasterEl);
  const base=compatScore(rel,client);
  const score=compatScore(rel,client,Math.round((seun?.tilt??0)*2));
  return {owner,client,rel,base,score,seun} as const;
}
function argmax(a){let x=0;for(let i=1;i<a.length;i++)if(a[i]>a[x])x=i;return x;}
// 일지 12지지별 성정 — 오행 5분류를 넘어 개인화 한 스푼
const DZHI_TRAIT=['머리 회전이 빠르고 물처럼 상황에 맞춰 흐르되 속을 잘 안 내보이는 분',
 '느려 보여도 한번 물면 끝을 보는 우직한 뚝심',
 '앞장서 판을 여는 개척형. 가만히 못 있고 먼저 움직이는 분',
 '부드럽게 파고들어 끝내 사람을 얻는 유연함',
 '큰 판을 통째로 품는 그릇. 야심과 포용이 함께 큰 분',
 '겉은 침착해도 속으로 뜨겁게 계산하는 전략형',
 '화통하게 드러내고 정면으로 밀어붙이는 추진력',
 '참고 쌓으며 제 때를 기다릴 줄 아는 인내형',
 '재빠르고 수완 좋아 남보다 먼저 기회를 채가는 순발력',
 '매섭게 가르고 다듬는 결단과 정밀함',
 '의리와 원칙을 끝까지 지키는 우직한 관리자형',
 '넓게 품고 멀리 내다보는 포용·직관형'];
function gaugeHtml(s,worryTxt){
  const up=s.tilt>0;
  return `<div class="gauge">`+
    `<div class="gverdict ${up?'up':'down'}">`+
      `<span class="gvl">오늘의 명리 해석</span>`+
      `<span class="gvd">${up?'기운을 돕는 흐름':'준비를 살펴보는 흐름'}</span>`+
      `<span class="gvb">대표님 명식과 오늘 일진의 오행 관계를 풀이했습니다</span>`+
    `</div>`+
    `<p class="gbridge">${s.bridge}</p>`+
    `<p class="gnote"><b>명리 기반 참고·오락용 해석입니다.</b> 점수는 낙찰 확률이 아니며, 사정률·투찰금액·당락을 예측하지 않습니다. 실제 제출은 <b>공고의 마감 시각과 참가 조건을 우선</b>해 판단하세요.</p>`+
    `${worryTxt?`<p class="worry">${worryTxt}</p>`:''}</div>`;
}
// 오행 분포 — 다섯 기운의 글자 수를 레이더로(숫자는 꼭짓점 아래에 그대로)
function distHtml(c){
  const mx=Math.max(3,...c.dist);
  return radarSvg(EL.map(e=>e), [{values:c.dist,color:'#17181c',name:'대표님'}], mx, {labelColors:EL_HEX, title:'대표님 명식의 오행. 글자 수'});
}
const GAN_ELc=[0,0,1,1,2,2,3,3,4,4];
const ZHI_ELc=[4,2,0,0,2,1,1,2,3,3,2,4];
// 궁합 점수 (0~100, 결정론적) — boost는 그해 세운 보정(±)
const COMPAT_SCORE={in:90,jae:80,bi:64,sik:56,gwan:48};
function compatScore(rel,otherChart,boost=0){
  const j=((otherChart.dGan*7+otherChart.dZhi*3)%9)-4;
  return Math.max(31,Math.min(97,COMPAT_SCORE[rel]+j+boost));
}
// 결과 히어로 (큰 점수 + 후킹 제목) — 무료(방향 기반)
// ★ 점수를 게이지 바늘 위치(pos)에 직접 연동해, 좌측 점수와 우측 게이지가 같은 이야기를 하게 한다.
const REL_B:Record<string,number>={in:6,bi:2,jae:0,sik:-3,gwan:-7};
function heroFor(c,s){
  const up=s.tilt>0;
  const score=Math.max(30,Math.min(92,Math.round(46+(s.pos-50)*0.7+(REL_B[s.rel]??0))));
  const headline=up
    ? '명리로 보면 <b>대표님 기운을 돕는</b> 흐름입니다'
    : '명리로 보면 <b>준비를 살펴보는</b> 흐름입니다';
  return {score,label:'오늘의 명리 해석 점수',headline,
    sub:'명식과 일진의 참고 점수 · 낙찰 확률이 아닙니다',up};
}
// 처방형 결과 (saju.ai식): 시점·주의·대안 3박자 — '맞히기'가 아니라 '의사결정 지침'
function cheobangHtml(s:Sajeong){
  const up=s.tilt>0;
  const when=up?'기운을 돕는 흐름으로 풀이합니다. 준비한 서류와 조건을 차분히 확인해 보세요.':'준비를 살펴보는 흐름으로 풀이합니다. 빠진 서류나 확인할 조건을 정리해 보세요.';
  const warn='투찰금액은 원가와 공고 조건으로 판단하세요. 이 해석이나 점수를 근거로 금액을 바꾸지 마세요.';
  const alt='공고의 마감 시각이 우선입니다. 제출을 미루지 말고 여유 있게 완료하세요. 날짜 비교는 실제 선택 가능한 기간 안에서만 참고하세요.';
  return `<div class="cheobang"><div class="cbt">오늘의 실행 지침</div>`+
    `<div class="cbrow"><span class="cbk">시점</span><span class="cbv">${when}</span></div>`+
    `<div class="cbrow"><span class="cbk">주의</span><span class="cbv">${warn}</span></div>`+
    `<div class="cbrow"><span class="cbk">대안</span><span class="cbv">${alt}</span></div></div>`;
}
// 시진별 흐름 — '판정이 아니라 예보' (12시진 × 일간 상성)
const SIJIN12:[string,string][]=[['子','23~01'],['丑','01~03'],['寅','03~05'],['卯','05~07'],['辰','07~09'],['巳','09~11'],['午','11~13'],['未','13~15'],['申','15~17'],['酉','17~19'],['戌','19~21'],['亥','21~23']];
// 예전에는 시간의 지지 오행만 봐서 대표마다 표가 하나로 굳어 있었다(날마다 같았다). 이제 그날 일진으로 시간 천간을 정한다.
function sijinHtml(c:Chart,today:{gan:number}){
  const lv=sijinLv(c.dayMasterEl,today.gan);
  const cells=SIJIN12.map(([h,t],z)=>`<div class="sj12 ${lv[z]}"><b>${h}</b><span>${t}</span><i></i></div>`).join('');
  const gil=SIJIN12.filter((_,z)=>lv[z]==='g').map(([h])=>h+'시');
  return `<div class="sjhd">시진별 흐름. 오늘, 언제 움직일까</div><div class="sijin12">${cells}</div>`+
    (gil.length?`<p style="margin-top:10px">명리에서는 오늘 <b>${gil.join('·')}</b>${josa(gil.join('·'), '가')} 대표님 일간을 돕는 시간으로 풀이합니다. 실제로 선택 가능한 시간 안에서 참고하세요.</p>`:`<p style="margin-top:10px">오늘은 명리 기준으로 대표님 일간을 돕는 시간이 따로 서지 않습니다. 제출을 미루라는 뜻은 아니며, 공고 마감을 우선하세요.</p>`)+
    `<p class="fcline">시간의 천간은 그날 일진에 따라 바뀌어, 유리한 시간도 날마다 달라집니다.</p>`+
    `<p class="fcline">시간대와 점수는 명리 해석입니다. 낙찰 확률이나 실제 결과를 예측하지 않습니다.</p>`;
}
function gilCount(c:Chart,y:number,m:number,d:number){
  return gilWindow(y,m,d).filter(w=>isGil(c,w)).length;
}
// ── 가려진 값 미리보기 ──────────────────────────────
// 조사한 사주 사이트 대부분이 "??점 · ?월 · [?]명" 처럼 답의 모양은 보여 주고 값만 가린다(천명·헬로우봇·청월당).
// 규칙: 여기서 가리는 값은 모두 결제 후 같은 장에 그대로 나온다. 없는 값을 가려 궁금증만 만들지 않는다.
const QV=(n=2)=>`<b class="qv" aria-label="결제 후 공개">${'?'.repeat(n)}</b>`;
// ── 診 · 대표 유형 진단 (사주아이식 프로파일) — 4유형 + 4축 스펙트럼 + 위기 약점(심리 훅)
export const TYPE4=['공격형','관계형','안정형','분석형','분석형'];
// 언락 레벨: 0 무료 · 1 택일팩 · 2 전체
// ── 무료 고도화: 오늘의 한마디 + 이번 주 7일 흐름 ──────────
const ILEON:Record<string,string[]>={
  in:['오늘은 귀인이 드는 날입니다. 미뤄둔 연락, 먼저 손 내미세요.','받쳐주는 기운이 도는 날입니다. 도움을 청하기 좋은 하루입니다.'],
  bi:['같은 기운이 힘을 보태는 날. 밀어붙일 일은 오늘 밀어붙이세요.','추진력이 붙는 날입니다. 다만 혼자 다 지려 하지 마세요.'],
  jae:['실리가 잡히는 날. 계약·수금 이야기를 꺼내기 좋습니다.','거둬들일 것을 챙기는 날입니다. 벌이기보다 마무리에 두면 좋습니다.'],
  sik:['말과 결과물로 승부하는 날. 다만 말이 앞서지 않게 하세요.','에너지를 밖으로 쏟는 날입니다. 과속·지출을 한 박자 늦추세요.'],
  gwan:['부담을 살펴보는 날로 풀이합니다. 중요한 조건을 한 번 더 확인해 보세요.','준비를 점검하는 날로 풀이합니다. 공고 마감 전에 여유 있게 확인을 마치세요.']};
function ileonHtml(c:Chart,today:{gan:number;zhi:number;el:number}){
  const rel=relation(c.dayMasterEl,today.el);const pool=ILEON[rel]||ILEON.bi;
  const idx=(today.gan*7+today.zhi*3)%pool.length;
  return `<div class="ileon"><span class="ilk">오늘의 한마디</span><p>${pool[idx]}</p></div>`;
}
// ── 오늘부터 30일 명리 흐름. 무료 7일과 미공개 23일을 구분한다.
function sajeongMonthHtml(c:Chart,y:number,m:number,today:number,unlocked:boolean){
  const me=c.dayMasterEl;
  const ws=gilWindow(y,m,today);
  const up30:WinDay[]=[];
  let cells='';
  for(let i=0;i<ws[0].dow;i++) cells+='<div class="scd mute"></div>';
  for(const w of ws){
    const rel=relation(me,todayPillar(w.y,w.m,w.d).el);
    const strong=isGil(c,w); const up=strong||rel==='jae'||stemGood(c,w);   // 일지 충이면 상단에서 무난으로 내린다
    const col=strong?'#177f5e':up?'#7a8a3a':(rel==='gwan'?'#b5402f':'#8a7f68');
    const mark=strong?'▲':up?'△':(rel==='gwan'?'▼':'·');
    if(strong) up30.push(w);
    const reveal = unlocked || w.i<7;          // 오늘부터 이레
    const cls = w.i===0?' now':reveal?'':' lock';
    cells+=`<div class="scd${cls}"><span class="scn">${winLabel(w)}</span>`+
      (reveal?`<span class="scm" style="color:${col}">${mark}</span>`:`<span class="scm lockm" aria-label="${w.m}월 ${w.d}일 결제 후 공개">미공개</span>`)+`</div>`;
  }
  const dh=['일','월','화','수','목','금','토'].map(x=>`<div class="sch">${x}</div>`).join('');
  const leg=`<div class="sajleg"><span>▲ 길일</span><span>△ 무난</span><span>· 관망</span><span>▼ 주의</span>${unlocked?'':'<span>미공개 · 결제 후 열림</span>'}</div>`;
  const scope=unlocked?'30일 전체 열람 중':'오늘부터 7일 무료 · 나머지 23일은 결제 후 공개';
  const grid=`<p class="sajscope">${scope}</p><div class="sajcal" role="group" aria-label="30일 명리 흐름 달력">${dh}${cells}</div>${leg}`+`<p class="fcline">기호는 명리 해석의 구분입니다. 천간이 좋아도 대표님 일지(${ZHI[c.dZhi]})와 충하는 날은 무난(△)으로 낮췄습니다.</p>`;
  if(!unlocked){
    return grid+`<p class="sajlock"><b>무료:</b> 오늘 해석·오늘의 시진·7일 흐름.<br/><b>${CAT_INFO.sajeong.price.toLocaleString('ko-KR')}원 결제 후:</b> 나머지 23일을 포함한 30일 전체 흐름과 길일별 시진이 열립니다. 미공개 칸은 아직 볼 수 없는 날짜이며, 무난하다는 뜻이 아닙니다.</p>`;
  }
  return grid+`<p style="margin-top:11px">앞으로 30일 중 명리 기준 <b>길일</b>은 <b>${up30.length?gilList(up30,m):'해당 없음'}</b>입니다. 일정 비교에 참고하되, 실제 제출은 공고의 마감 시각과 참가 조건을 우선하세요.</p>`;
}
function weekAheadHtml(c:Chart,y:number,m:number,d:number,paid=false){
  const wn=['일','월','화','수','목','금','토'];let cells='';
  for(let i=0;i<7;i++){const dt=new Date(Date.UTC(y,m-1,d+i));
    const yy=dt.getUTCFullYear(),mm=dt.getUTCMonth()+1,dd=dt.getUTCDate();
    const tp=todayPillar(yy,mm,dd);const rel=relation(c.dayMasterEl,tp.el);
    const w={y:yy,m:mm,d:dd};const strong=isGil(c,w);const up=strong||rel==='jae'||stemGood(c,w);   // 달력과 같은 기준
    const col=strong?'#177f5e':up?'#7a8a3a':(rel==='gwan'?'#b5402f':'#8a7a5a');
    const lab=strong?'유리':up?'무난':(rel==='gwan'?'주의':'관망');
    const h=strong?26:up?19:(rel==='gwan'?24:14);
    cells+=`<div class="wacell${i===0?' now':''}"><span class="wad">${mm}/${dd}</span><span class="waw">${wn[dt.getUTCDay()]}</span><span class="watk"><span class="wabar" style="height:${h}px;background:${col}"></span></span><span class="wal" style="color:${col}">${lab}</span></div>`;}
  return `<div class="weekhd">이번 주 7일 흐름${paid?'':'<span>· 무료</span>'}</div><div class="weekahead">${cells}</div>`+
    `<p class="wanote">오늘부터 이레간, 대표님께 <b>유리한 날</b>과 <b>조심할 날</b>의 방향입니다. 각 날의 유리한 시간대와 30일 투찰 길일은 아래에서 이어집니다.</p>`;
}
const TIER_RANK:Record<string,number>={free:0,taekil:1,full:2};
// 대표 유형별 입찰·경영 실전 수칙 3 (행동형 마무리) — me: 일간 오행 0木1火2土3金4水
function axisScore(n:number){ return n<=0?1 : n===1?2 : n===2?3 : n===3?4 : 5; }
export function scoreAxes(c:Chart, seun?:any){
  const sipA=sipsung(c);           // [비겁,식상,재성,관성,인성]
  const self=sipA[0]+sipA[4];      // 신강도(자기 + 자기를 돕는 기운)
  const tilt=seun&&typeof seun.tilt==='number'?seun.tilt:0;
  return [
    {key:'일간', hanja:'日', label:'그릇·지속력', score: self<=1?2:self<=2?3:self<=3?4:5 },
    {key:'관성', hanja:'官', label:'권위·통솔',   score: axisScore(sipA[3]) },
    {key:'재성', hanja:'財', label:'자금·조달',   score: axisScore(sipA[2]) },
    {key:'식상', hanja:'食', label:'기획·실행',   score: axisScore(sipA[1]) },
    {key:'인성', hanja:'印', label:'판단·방어',   score: axisScore(sipA[4]) },
    {key:'운로', hanja:'運', label:'올해의 때',   score: Math.max(1,Math.min(5,tilt+3)) },
  ];
}
// [代 器鏡診符] 카테고리 섹션 빌더
function secDaepyoIntro(x:any):any[]{
  const out = x.interpretationSections.filter(sec => ['器','診','軸'].includes(sec.mk));
  const tm=matchTycoon(x.c);
  out.splice(1,0,{mk:'鏡',tier:'free',t:'명식 비교 · '+tm.tycoon.name,html:
    '<p>아래 비교는 일부 글자와 오행 구성이 닮은 정도입니다. 같은 성격이나 성과를 뜻하지 않습니다.</p>'+
    twinHtml(tm,x.me,threePillars(x.c).dist,GAN[x.c.dGan])});
  const ss=sinsal(x.c);
  if(ss.length) out.push({mk:'符',tier:'free',t:'전통 명리의 참고 부호',html:
    '<p>명식에 표시된 부호는 '+ss.map(v=>v.name+'('+v.hanja+')').join(' · ')+'입니다.</p>'+
    '<p>신살은 정해진 글자 조합에 붙이는 전통 명리의 이름입니다. 이 부호만으로 성격이나 특별한 능력을 확정하지 않으며, 기본 성향과 조건별 풀이를 우선해서 읽습니다.</p>'});
  return out;
}
// [率 사정률] 카테고리 섹션 빌더
function secSajeong(x:any):any[]{
  const {c,today,s,worryTxt,clientChart,legalChart,partnerChart,allyChart,level,names,daeunMeta,nowYMD,selYear,seunSelf,clientCore,me,gan,sip,dom,strong,weak,zero,P,unlocked,preciseOn,baljuPremium}=x;
  const out:any[]=[];
  // ── 무료 정점 → 가장 가벼운 결제(擇 990원) 순으로 배치 — 몰입 직후 첫 문턱을 낮게
  let rateHtml=ileonHtml(c,today)+gaugeHtml(s,worryTxt)+cheobangHtml(s)+sijinHtml(c,today);
  if(nowYMD){
    rateHtml+=`<div class="sajmonhd">오늘부터 <b>30일</b> 명리 흐름 달력</div>`;
    rateHtml+=sajeongMonthHtml(c,nowYMD.y,nowYMD.m,nowYMD.d,preciseOn);
    rateHtml+=weekAheadHtml(c,nowYMD.y,nowYMD.m,nowYMD.d,preciseOn);
  }
  if(nowYMD){const gc=gilCount(c,nowYMD.y,nowYMD.m,nowYMD.d);
    rateHtml+=`<div class="giltease"><div class="glt">오늘부터 30일 안에 명리 기준 길일이 <b>${gc}일</b> 있습니다</div><div class="gls">${preciseOn?'전체 날짜와 길일별 시진은 아래 택일 캘린더에서 확인하세요.':`길일 개수는 무료입니다. 전체 날짜와 길일별 시진은 ${CAT_INFO.sajeong.price.toLocaleString('ko-KR')}원 결제 후 열립니다.`}</div></div>`;}
  out.push({mk:'率',tier:'free',t:nowYMD?(preciseOn?'오늘의 해석과 30일 전체 흐름':'오늘의 해석과 7일 무료 흐름'):'오늘의 명리 해석',html:rateHtml,gauge:true});
  if(nowYMD){const gc0=gilCount(c,nowYMD.y,nowYMD.m,nowYMD.d);
    const end=gilWindow(nowYMD.y,nowYMD.m,nowYMD.d).pop()!;
    out.push({mk:'擇',tier:'taekil',teaser:`오늘부터 30일, 투찰 길일 <b>${gc0}일</b>: ${Array.from({length:Math.min(gc0,4)},()=>QV(2)+'일').join(' · ')}${gc0>4?' …':''} 정확한 날짜가 여기 있습니다. <b>${end.m}월 ${end.d}일</b>까지 봅니다.`,t:`오늘부터 30일 투찰 길일`,html:choilHtml(c,nowYMD.y,nowYMD.m,nowYMD.d)});}
  return out;
}
// [曆 이달] 카테고리 섹션 빌더
function secCalendarMonth({c,nowYMD,unlocked}:{c:Chart;nowYMD?:NowYMD;unlocked:boolean}){
  if(!nowYMD)return [];
  const days=calendarDays(c,nowYMD);
  return [
    {mk:'曆',tier:'free',t:'오늘부터 30일 · 사업운 달력',html:calendarOverview(c,days)},
    {mk:'曆詳',tier:'full',t:'계약에 쓸 핵심 3일과 4주 일정',
      teaser:'달력에 표시된 계약 후보 6일을 둘씩 비교합니다. 견적·서명·수금에 쓸 핵심 3일과 대체 날짜, 그날 거래처에 건넬 말까지 담았습니다.',
      html:unlocked?calendarDetail(c,days):''},
  ];
}
// [曆 연간] 카테고리 섹션 빌더
function secCalendarYear({c,nowYMD,unlocked}:{c:Chart;nowYMD?:NowYMD;unlocked:boolean}){
  const window=yearWindow(c,nowYMD??kstNow());
  return [
    {mk:'曆年要',tier:'free',t:'이달과 다음 달에 챙길 일',html:bizYearIntro(window)},
    {mk:'曆年',tier:'full',t:'이어지는 열 달과 석 달씩 보는 일정',
      teaser:'이후 10개월에도 월운이 바뀌는 날과 그달에 챙길 일을 짚습니다. 열두 달을 세 달씩 나눈 네 구간의 운영 일정도 담았습니다.',
      html:unlocked?bizYearHtml(window):''},
  ];
}
// [代 五決人財] 카테고리 섹션 빌더
function secDaepyoStrength(x:any):any[]{
  return x.interpretationSections.filter(sec => ['核','五','決','人','財'].includes(sec.mk));
}
// [運 법인·대운] 카테고리 섹션 빌더
function secDaeun(x:any):any[]{
  const {c,legalChart,daeunMeta,nowYMD,level}=x;
  if(!legalChart || !daeunMeta?.foundYear)return [];
  const {y,m,d}=nowYMD??kstNow();
  const date=[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
  return companyStudy(c,legalChart,daeunMeta.foundYear,daeunMeta.curYear,date,level>=2);
}
// [宮 발주처] 카테고리 섹션 빌더
function secBalju(x:any):any[]{
  const {c,clientChart,names,seunSelf,baljuPremium}=x;
  if(!clientChart)return [];
  return [baljuSection(baljuMatch(c,clientChart,seunSelf),names.client,!!baljuPremium)];
}
// [合 동업·협정] 카테고리 섹션 빌더
function secGunghap(x:any):any[]{
  const {c,partnerChart,allyChart,names,nowYMD,seunSelf,level}=x;
  const from=nowYMD??kstNow();
  const date=[from.y,String(from.m).padStart(2,'0'),String(from.d).padStart(2,'0')].join('-');
  const year=seunSelf?.year??sajuYearOf(from.y,from.m,from.d);
  const out:any[]=[];
  function add(other:Chart,company:boolean,name:string){
    const r=relation(c.dayMasterEl,other.dayMasterEl);
    const score=(s:{tilt:number})=>compatScore(r,other,Math.round(s.tilt*2));
    const value=score(seunSelf??{tilt:0});
    const mk=company?'協':'同',kind=company?'협정':'동업';
    const copy=agreement(c,other,company);
    out.push({mk:mk+'點',tier:'free',t:name+josa(name,'과')+'의 '+kind+' 궁합 · '+value+'점',
      html:agreementOpening(c,other,company,value)});
    out.push({mk,tier:'full',teaser:'양쪽 오행과 3년의 흐름, 여섯 절기월의 조건과 계약 전 질문을 읽습니다.',
      t:kind+' · '+name+' · '+copy.group,html:level>=2?agreementDetail(c,other,company,year,date,score):''});
  }
  if(partnerChart)add(partnerChart,false,names.partner||'동업 상대');
  if(allyChart)add(allyChart,true,names.ally||'상대 회사');
  return out;
}
// [代 方士] 카테고리 섹션 빌더
function secDaepyoPlace(x:any):any[]{
  return x.interpretationSections.filter(sec => ['方','士'].includes(sec.mk));
}

function buildReport(c,today,s,worryTxt,clientChart,legalChart,partnerChart,allyChart,level,names,daeunMeta,nowYMD,selYear?,seunSelf?,clientCore?,baljuPremium?){
  names=names||{};
  const unlocked = level>=2; // 전체(신살 2번째 등 유료 내부 요소)
  const preciseOn = level>=1; // 택일팩부터 정밀값 공개
  const me=c.dayMasterEl,gan=GAN[c.dGan],sip=sipsung(c),dom=argmax(sip);
  let strong=0,weak=0;for(let i=1;i<5;i++){if(c.dist[i]>c.dist[strong])strong=i;if(c.dist[i]<c.dist[weak])weak=i;}
  const zero=c.dist[weak]===0;
  const P=a=>a.map(x=>`<p>${x}</p>`).join('');
  // 카테고리별 섹션 빌더를 원래 순서대로 조립 — 통합 리포트 순서 보존
  const x:any={c,today,s,worryTxt,clientChart,legalChart,partnerChart,allyChart,level,names,daeunMeta,nowYMD,selYear,seunSelf,clientCore,me,gan,sip,dom,strong,weak,zero,P,unlocked,preciseOn,baljuPremium:!!baljuPremium};
  x.interpretationSections=representativeSections(c,s,seunSelf,selYear);
  const secs=[
    ...secDaepyoIntro(x),    // 器 鏡 診 符
    ...secSajeong(x),        // 率 擇
    ...secCalendarMonth(x),  // 曆 曆詳
    ...secCalendarYear(x),   // 曆年
    ...secDaepyoStrength(x), // 五 決 人 財
    ...secDaeun(x),          // 法 運
    ...secBalju(x),          // 處
    ...secGunghap(x),        // 同 協
    ...secDaepyoPlace(x),    // 方 士
  ];
  // ★레벨 게이팅: 잠긴 섹션은 html 제거(teaser만 남겨 갈증 유발), 정밀 텍스트 미전송
  return secs.map((sec:any)=>({
    mk:sec.mk, tier:sec.tier, free:sec.tier==='free', t:sec.t,
    html: (TIER_RANK[sec.tier] <= level) ? sec.html : '',
    teaser: sec.teaser, gauge: sec.gauge, passLock: sec.passLock,
  }));
}

export type Section = { mk:string; free:boolean; tier:'free'|'taekil'|'full'; t:string; html:string; teaser?:string; gauge?:boolean; passLock?:boolean };
export type RelNames = { client?:string; legal?:string; partner?:string; ally?:string };
export type DaeunMeta = { foundYear?:number; curYear:number };
export type NowYMD = { y:number; m:number; d:number };
export type Hero = { score:number; big?:string; unit?:string; label:string; headline:string; sub:string; up:boolean };
export function reportHero(c:Chart, s:Sajeong){ return heroFor(c,s); }
// 카테고리별 히어로 — 각 상품에 맞는 좌측 요약 카드. (사정률만 사정률 점수, 나머지는 제 성격에 맞게)
export function reportHeroFor(cat:string|undefined, ctx:any):Hero{
  const {c,s,nowYMD,cli,legal,partner,ally,seunSelf}=ctx;
  const me=c.dayMasterEl;
  const base=heroFor(c,s); // 사정률 기본(점수 있음)
  if(cat==='calendar_year')return yearHero(yearWindow(c,nowYMD??kstNow()),ctx.level>=2);
  if(cat==='calendar')return calendarToday(c,nowYMD??kstNow());
  if(cat==='daepyo'){
    const reading=interpretChart(c);
    const scene=cardScene(reading,judgeSajang(c).type.group);
    const question = ctx.focusId === 'card-business' ? scene.question
      : ctx.focusId === 'card-contract' ? contracts[scene.group].question
      : ctx.focusId === 'card-partner' ? scene.partnerQuestion
      : ctx.focusId === 'card-money' ? scene.money : null;
    return {score:0,big:reading.label,unit:'',label:'구성으로 본 성향',
      headline:question ?? (reading.leaders.length === 1 ? ownerScenes(reading)[0].money : '내가 일을 따올 때와 맡은 일을 끝낼 때, 어떤 기질이 드러날까요?'),
      sub:'일간 '+GAN[c.dGan]+'('+EL[me]+') · '+reading.season+' · '+(reading.hourKnown?'시주 포함':'시주 제외'),up:true};
  }
  if(cat==='balju'&&cli)return baljuHero(baljuMatch(c,cli,seunSelf));
  if(cat==='gunghap'&&(partner||ally)){
    const other=partner||ally;
    const copy=agreement(c,other,!partner);
    const value=compatScore(relation(c.dayMasterEl,other.dayMasterEl),other,Math.round((seunSelf?.tilt??0)*2));
    return {score:0,big:String(value),unit:'점',label:partner?'동업 궁합':'협정 궁합',
      headline:copy.question,sub:partner&&ally?'화면의 점수는 동업 상대 기준입니다. 상대 회사와의 협정은 따로 읽습니다.':
        (partner?'대표님과 동업 상대의 생년월일':'대표님의 생년월일과 상대 회사의 설립일')+'을 비교했습니다.',up:value>=60};
  }
  if(cat==='daeun'&&legal)return companyHero(c,legal);
  return base; // 사정률·전체
}
// 레벨(0 무료 · 1 택일팩 · 2 전체)로 섹션 생성. 유료 html은 서버에서 결제 검증 후에만 채워짐.
export function buildTiered(
  c:Chart, today:any, s:Sajeong, worry:string,
  cli?:Chart|null, legal?:Chart|null, partner?:Chart|null, ally?:Chart|null,
  names?:RelNames, daeunMeta?:DaeunMeta, nowYMD?:NowYMD, level:number=0,
  selYear?:number, seunSelf?:any, clientCore?:boolean, baljuPremium?:boolean
):Section[]{
  return buildReport(c,today,s,worry,cli,legal,partner,ally,level,names,daeunMeta,nowYMD,selYear,seunSelf,clientCore,baljuPremium) as Section[];
}

