// lib/fortune.ts — 누구나 읽는 운세 문장과 계산(2026-12-08, 낙찰사주 2.0 기획서 11·12번).
// 계산은 /today(투찰 운세), /saeobunse(사업운)와 같다: 그날·그달·그해의 천간이 내 일간에게 무슨 별인가.
// 다른 것은 문장이다. 저쪽은 입찰과 사업의 말로 쓰고, 여기는 일과 생활의 말로 쓴다.
// 지킬 것(기획서 2·8·11번):
//   좋은 날, 나쁜 날로 점수를 매기지 않는다. 그날의 주제와 스스로 물어볼 질문을 적는다.
//   건강·투자·계약·관계의 결과를 단정하지 않는다. "하기 쉽습니다", "어울립니다", "읽습니다"까지만 쓴다.
//   lib/__tests__/fortune.test.ts 가 금지 표현과 빠진 문장을 잡는다.
// 브라우저에서도 돈다(개인 운세는 생년월일을 서버로 보내지 않고 계산한다).
import { GAN, ZHI, GAN_EL, ZHI_EL, jdn } from './manse-core';
import { GAN_KO, ZHI_KO, starOf, type Star } from './siksin';
import { stemStar } from './ilgan';
import { monthsOf, yearGanji } from './saeun-ilgan';
import { josa } from './josa';

export const FORTUNE_VERSION = '2026.12.1';   // 문장을 고치면 올린다
type Text3 = { head: string; line: string; ask: string };

// 하루. head: 그날의 주제, line: 전통 해석, ask: 스스로 물어볼 질문.
export const DAY_TEXT: Record<Star, Text3> = {
  비견: { head: '내 속도로 가는 날', line: '나와 같은 기운이 들어오는 날로 읽습니다. 남의 속도에 맞추기보다 내 기준이 또렷해지기 쉽습니다.', ask: '남에게 맞추느라 미뤄 둔 내 일은 무엇인가요?' },
  겁재: { head: '사람 사이에서 힘이 붙는 날', line: '같은 기운이 겨루듯 들어오는 날로 읽습니다. 함께하면 힘이 붙고, 몫을 나누는 일에는 마음이 쓰이기 쉽습니다.', ask: '나누어 맡으면 가벼워질 일이 있나요?' },
  식신: { head: '손으로 만들어 내는 날', line: '내 기운이 밖으로 순하게 흘러나가는 날로 읽습니다. 꾸준히 해 오던 일, 잘 먹고 쉬는 일이 어울립니다.', ask: '조금이라도 손을 대 두면 내일이 편해질 일은 무엇인가요?' },
  상관: { head: '말과 생각이 앞서는 날', line: '표현하는 기운이 세게 나가는 날로 읽습니다. 생각이 빨리 돌고 말이 먼저 나가기 쉽습니다.', ask: '오늘 꼭 할 말과 내일 해도 되는 말을 나눠 본다면요?' },
  편재: { head: '바깥으로 눈이 가는 날', line: '내가 다루는 기운이 크게 들어오는 날로 읽습니다. 사람을 만나고 새 일을 살피는 쪽으로 마음이 움직이기 쉽습니다.', ask: '눈에 들어온 것 가운데 정말 내 일인 것은 무엇인가요?' },
  정재: { head: '차근차근 챙기는 날', line: '내가 다루는 기운이 반듯하게 들어오는 날로 읽습니다. 정리하고 셈하고 약속을 지키는 일이 어울립니다.', ask: '끝까지 마무리해 두면 마음이 놓일 일은 무엇인가요?' },
  편관: { head: '어깨가 무거워지는 날', line: '나를 누르는 기운이 들어오는 날로 읽습니다. 맡은 일과 책임이 크게 느껴지기 쉽습니다.', ask: '꼭 내가 져야 하는 짐과 내려놓아도 되는 짐은 무엇인가요?' },
  정관: { head: '자리를 지키는 날', line: '나를 다잡는 기운이 들어오는 날로 읽습니다. 약속과 순서를 지키는 일이 어울립니다.', ask: '지키기로 한 약속 가운데 가장 먼저 챙길 것은 무엇인가요?' },
  편인: { head: '혼자 생각이 깊어지는 날', line: '나를 받치는 기운이 비스듬히 들어오는 날로 읽습니다. 궁리하고 살피는 쪽으로 마음이 기울기 쉽습니다.', ask: '더 알아본 뒤에 정해도 늦지 않은 일은 무엇인가요?' },
  정인: { head: '도움을 받는 날', line: '나를 살리는 기운이 들어오는 날로 읽습니다. 배우고 묻고 쉬는 일이 어울립니다.', ask: '누구에게 무엇을 물어보면 좋을까요?' },
};

// 하루를 네 갈래로 나눠 읽는다(2026-12-10). 일, 돈, 사람, 쉼. 한 줄씩, 단정하지 않는다.
export type Areas = { work: string; money: string; people: string; rest: string };
export const AREA_KO: Record<keyof Areas, string> = { work: '일', money: '돈', people: '사람', rest: '쉼' };
export const AREA_TEXT: Record<Star, Areas> = {
  비견: { work: '혼자 정해서 끝낼 수 있는 일부터 잡으면 손이 잘 나갑니다.', money: '남을 따라 쓰는 돈이 생기기 쉽습니다. 내 기준에 맞는지 한 번 봅니다.', people: '뜻이 맞는 사람과는 편하고, 고집이 맞서면 서로 물러서기 어렵습니다.', rest: '혼자 걷거나 혼자 있는 시간이 잘 맞습니다.' },
  겁재: { work: '같이 하면 빨라지는 일을 꺼내기에 어울립니다. 누가 무엇을 맡을지는 먼저 정해 둡니다.', money: '밥값이나 모임처럼 사람 따라 나가는 돈이 늘기 쉽습니다.', people: '견주는 마음이 올라오기 쉽습니다. 견주는 말보다 묻는 말이 편합니다.', rest: '몸을 움직여 힘을 빼는 쉼이 어울립니다.' },
  식신: { work: '손에 익은 일을 차분히 이어 가면 결과물이 남기 쉽습니다.', money: '먹고 즐기는 데 쓰는 돈이 아깝지 않게 느껴지기 쉽습니다.', people: '편하게 밥 한 끼 나누기에 어울립니다.', rest: '잘 먹고 일찍 쉬는 것이 이날의 주제와 맞습니다.' },
  상관: { work: '새 생각과 고칠 점이 잘 보입니다. 적어 두었다가 다듬어 꺼내면 좋습니다.', money: '마음에 드는 것이 눈에 띄기 쉽습니다. 하루 두고 다시 봐도 늦지 않습니다.', people: '바른말이 날카롭게 들리기 쉽습니다. 윗사람과 규칙 앞에서는 말을 한 번 고릅니다.', rest: '글, 그림, 노래처럼 표현하는 일이 쉼이 되기도 합니다.' },
  편재: { work: '바깥 약속과 새 제안이 들어오기 쉽습니다. 다 잡기보다 하나를 고릅니다.', money: '씀씀이가 커지기 쉬운 날로 읽습니다. 큰돈이 나갈 일은 숫자를 적어 놓고 봅니다.', people: '새 사람을 만나기에 어울립니다. 약속을 겹쳐 잡지 않게 살핍니다.', rest: '밖으로 나가 움직이는 쉼이 어울립니다.' },
  정재: { work: '정리, 셈, 마감처럼 꼼꼼함이 필요한 일이 어울립니다.', money: '가계부나 통장을 정리하기에 맞는 날로 읽습니다.', people: '주고받은 것을 분명히 해 두면 서로 편합니다.', rest: '집을 치우고 정돈하는 일이 쉼이 되기도 합니다.' },
  편관: { work: '급한 일과 요구가 몰리기 쉽습니다. 순서를 정해 하나씩 넘깁니다.', money: '예정에 없던 지출이 신경 쓰이기 쉽습니다. 오늘 꼭 내야 하는 것만 추립니다.', people: '윗사람이나 어려운 상대와 마주하기 쉽습니다. 짧고 분명한 말이 편합니다.', rest: '긴장이 쌓이기 쉬운 날이라 일찍 자리에 눕는 편이 좋습니다.' },
  정관: { work: '보고, 서류, 절차처럼 형식을 갖추는 일이 어울립니다.', money: '정해진 것을 제때 내고 받는 일을 챙기기에 맞습니다.', people: '예의와 약속 시간이 평소보다 크게 보이는 날로 읽습니다.', rest: '늘 하던 순서대로 하루를 닫으면 마음이 놓입니다.' },
  편인: { work: '깊이 파고드는 공부와 조사에 어울립니다. 결정은 한 박자 늦춰도 됩니다.', money: '필요한지 따져 보다가 미루게 되기 쉽습니다. 급하지 않으면 그래도 괜찮습니다.', people: '혼자 있고 싶은 마음이 들기 쉽습니다. 약속은 짧게 잡습니다.', rest: '책이나 영상에 조용히 빠져드는 쉼이 어울립니다.' },
  정인: { work: '배우고 묻는 일이 어울립니다. 아는 사람에게 물으면 길이 짧아집니다.', money: '받을 것, 챙겨 받을 혜택이 있는지 살피기에 맞습니다.', people: '어른이나 선배에게 안부를 전하기에 어울립니다.', rest: '푹 자고 기대어 쉬는 것이 이날의 주제와 맞습니다.' },
};
// 그날 지지의 본기가 내 일간에게 무슨 별인가. 천간은 겉으로 드러난 기운, 지지는 바탕에 깔린 기운으로 읽는다.
// 천간 별 열 가지에 지지 별 열 가지가 겹쳐, 같은 일간이라도 날마다 읽을거리가 달라진다.
const ZHI_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];   // 子癸 丑己 寅甲 卯乙 辰戊 巳丙 午丁 未己 申庚 酉辛 戌戊 亥壬
export const UNDER_TEXT: Record<Star, string> = {
  비견: '나와 같은 기운이 있어 내 뜻대로 하고 싶은 마음을 받쳐 줍니다.',
  겁재: '겨루는 기운이 있어 사람과 엮이는 일이 뒤따르기 쉽습니다.',
  식신: '순하게 풀어내는 기운이 있어 하루가 느긋하게 흐르기 쉽습니다.',
  상관: '표현하는 기운이 있어 속말이 밖으로 나오기 쉽습니다.',
  편재: '바깥으로 뻗는 기운이 있어 움직일 일이 뒤따르기 쉽습니다.',
  정재: '챙기는 기운이 있어 마무리에 손이 가기 쉽습니다.',
  편관: '누르는 기운이 있어 뒤로 갈수록 책임이 무겁게 느껴지기 쉽습니다.',
  정관: '다잡는 기운이 있어 약속과 순서가 마음에 걸리기 쉽습니다.',
  편인: '궁리하는 기운이 있어 생각이 길어지기 쉽습니다.',
  정인: '받쳐 주는 기운이 있어 도움을 받을 자리가 생기기 쉽습니다.',
};

// 한 달(절기로 바뀌는 달).
export const MONTH_TEXT: Record<Star, { head: string; line: string }> = {
  비견: { head: '내 기준을 세우는 달', line: '스스로 정하고 움직이는 일이 늘어나기 쉽습니다.' },
  겁재: { head: '사람과 몫을 나누는 달', line: '함께하는 일과 나가는 것이 같이 늘어나기 쉽습니다.' },
  식신: { head: '꾸준히 쌓는 달', line: '하던 일을 이어 가며 결과물을 내기에 어울립니다.' },
  상관: { head: '표현하고 바꾸는 달', line: '새로 제안하고 고치는 일에 마음이 가기 쉽습니다.' },
  편재: { head: '바깥 일이 늘어나는 달', line: '만남과 움직임이 많아지기 쉽습니다.' },
  정재: { head: '살림을 챙기는 달', line: '정리하고 아끼고 마무리하는 일이 어울립니다.' },
  편관: { head: '책임이 커지는 달', line: '맡은 일이 무겁게 느껴지기 쉽습니다. 쉬는 시간을 먼저 잡아 두면 좋습니다.' },
  정관: { head: '자리를 다지는 달', line: '약속과 절차를 챙기는 일이 어울립니다.' },
  편인: { head: '공부하고 궁리하는 달', line: '혼자 살피고 배우는 시간이 늘어나기 쉽습니다.' },
  정인: { head: '도움과 배움이 드는 달', line: '묻고 배우고 기대는 일이 어울립니다.' },
};

// 한 해.
export const YEAR_TEXT: Record<Star, { head: string; body: string; ask: string }> = {
  비견: { head: '내 힘으로 서는 해', body: '나와 같은 기운이 한 해를 이끕니다. 스스로 정하고 움직이는 일이 늘고, 뜻이 맞는 사람과 나란히 가기도 합니다. 내 생각이 굳어지기 쉬우니 듣는 자리를 따로 두면 좋습니다.', ask: '올해 남의 기준 말고 내 기준으로 정하고 싶은 일은 무엇인가요?' },
  겁재: { head: '사람 속에서 겨루고 나누는 해', body: '같은 기운이 겨루듯 들어오는 해입니다. 사람이 모이고 함께하는 일이 늘어납니다. 돈과 몫을 나누는 일은 말로 넘기지 말고 적어 두면 뒤가 편합니다.', ask: '올해 누구와 무엇을 어디까지 나눌지 정해 둔 것이 있나요?' },
  식신: { head: '꾸준히 만들어 쌓는 해', body: '내 기운이 순하게 밖으로 나가는 해입니다. 해 오던 일을 이어 가면 결과물이 쌓이기 쉽습니다. 잘 먹고 잘 쉬는 일도 이 해의 주제입니다.', ask: '올해 끝에 손에 남기고 싶은 결과물 하나는 무엇인가요?' },
  상관: { head: '말과 재주가 드러나는 해', body: '표현하는 기운이 세게 나가는 해입니다. 새로 제안하고 바꾸는 일에 힘이 실립니다. 정해진 틀이나 윗사람과 부딪히기 쉬우니 말하기 전에 한 번 적어 보면 좋습니다.', ask: '올해 바꾸고 싶은 것과 그대로 둘 것을 나눈다면요?' },
  편재: { head: '바깥으로 넓어지는 해', body: '내가 다루는 기운이 크게 들어오는 해입니다. 만남과 움직임, 새 일이 늘어나기 쉽습니다. 벌이는 일이 많아지는 만큼 내가 감당할 범위를 먼저 정해 두면 좋습니다.', ask: '올해 새로 벌일 일과 하지 않을 일을 하나씩 꼽는다면요?' },
  정재: { head: '차곡차곡 모으는 해', body: '내가 다루는 기운이 반듯하게 들어오는 해입니다. 맡은 일을 끝까지 하고 살림을 정리하는 일이 어울립니다. 큰 변화보다 꾸준함이 주제입니다.', ask: '올해 꾸준히 지키고 싶은 습관 하나는 무엇인가요?' },
  편관: { head: '책임과 긴장이 커지는 해', body: '나를 누르는 기운이 들어오는 해입니다. 맡는 일이 커지고 요구가 늘어나기 쉽습니다. 혼자 다 지려 하지 말고 나눌 사람과 쉬는 시간을 먼저 정해 두면 좋습니다.', ask: '올해 맡게 될 일 가운데 누구와 나눌 수 있는 것은 무엇인가요?' },
  정관: { head: '자리와 역할이 또렷해지는 해', body: '나를 다잡는 기운이 들어오는 해입니다. 역할과 규칙이 분명한 일이 어울립니다. 미뤄 둔 절차와 약속을 정리하기에 맞는 해로 읽습니다.', ask: '올해 내가 책임지고 지킬 약속 하나는 무엇인가요?' },
  편인: { head: '배우고 방향을 살피는 해', body: '나를 받치는 기운이 비스듬히 들어오는 해입니다. 새 분야를 살피고 혼자 궁리하는 시간이 늘어나기 쉽습니다. 실행은 한 박자 늦어질 수 있으니 서두르지 않아도 됩니다.', ask: '올해 시간을 들여 배워 보고 싶은 것은 무엇인가요?' },
  정인: { head: '도움과 배움이 드는 해', body: '나를 살리는 기운이 들어오는 해입니다. 가르침과 도움을 받기 쉽고, 서류와 공부처럼 차분한 일이 어울립니다. 받는 데 익숙해지면 움직임이 줄 수 있으니 작은 실행을 곁들이면 좋습니다.', ask: '올해 도움을 청하고 싶은 사람은 누구인가요?' },
};

const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const p2 = (n: number) => String(n).padStart(2, '0');
export const addDays = (ymd: string, k: number) => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10); };

export type DayRead = { ymd: string; label: string; ganji: string; ganjiKo: string; star: Star; underStar: Star; under: string; areas: Areas } & Text3;

// 그날 일진(천간·지지).
export function dayPillar(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  const i = ((jdn(y, m, d) + 49) % 60 + 60) % 60;
  return { gan: i % 10, zhi: i % 12 };
}

// 내 일간(me: 0~9)에게 그날이 어떤 날인가.
export function dayRead(me: number, ymd: string): DayRead {
  const [y, m, d] = ymd.split('-').map(Number);
  const p = dayPillar(ymd);
  const star = stemStar(me, p.gan);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const underStar = stemStar(me, ZHI_MAIN[p.zhi]);
  const under = `지지 ${ZHI_KO[p.zhi]}의 바탕에는 ${UNDER_TEXT[underStar]}`;
  return { ymd, label: `${m}월 ${d}일(${DOW[dow]})`, ganji: GAN[p.gan] + ZHI[p.zhi], ganjiKo: GAN_KO[p.gan] + ZHI_KO[p.zhi], star, underStar, under, areas: AREA_TEXT[star], ...DAY_TEXT[star] };
}
export const daysFrom = (me: number, ymd: string, n = 7): DayRead[] => Array.from({ length: n }, (_, k) => dayRead(me, addDays(ymd, k)));

// 내 일지와 그날 일지의 관계. 일간만 보는 공개 운세와 달리 생년월일이 있어야 보인다.
export type BranchTie = { kind: 'chung' | 'hap' | 'same'; line: string } | null;
const HAP: [number, number][] = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
// unit: 하루를 볼 때는 'day', 한 해를 볼 때는 'year'. 문장의 주어만 바뀐다.
export function branchTie(myZhi: number, zhi: number, unit: 'day' | 'year' = 'day'): BranchTie {
  const it = unit === 'day' ? '이날 일지' : '이 해의 지지', when = unit === 'day' ? '날' : '해';
  if (((myZhi - zhi) % 12 + 12) % 12 === 6) return { kind: 'chung', line: `내 일지 ${ZHI_KO[myZhi]}${josa(ZHI_KO[myZhi], '와')} ${it} ${ZHI_KO[zhi]}${josa(ZHI_KO[zhi], '가')} 마주 보는 ${when}입니다. 전통적으로 자리가 움직이기 쉬운 ${when}로 읽습니다. 일정에 여유를 두면 좋습니다.` };
  if (HAP.some(([x, y]) => (x === myZhi && y === zhi) || (y === myZhi && x === zhi))) return { kind: 'hap', line: `내 일지 ${ZHI_KO[myZhi]}${josa(ZHI_KO[myZhi], '와')} ${it} ${ZHI_KO[zhi]}${josa(ZHI_KO[zhi], '가')} 짝을 이루는 ${when}입니다. 사람과 뜻을 맞추는 일이 어울립니다.` };
  if (myZhi === zhi) return { kind: 'same', line: `내 일지와 ${it}가 같은 ${ZHI_KO[myZhi]}입니다. 익숙한 방식이 힘을 얻기 쉬운 ${when}로 읽습니다.` };
  return null;
}

// 오늘이 든 절기 달.
export type MonthRead = { from: string; to: string; ganji: string; ganjiKo: string; star: Star; head: string; line: string };
export function monthRead(me: number, ymd: string): MonthRead | null {
  const [y, m, d] = ymd.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  const mo = [y - 1, y].flatMap(monthsOf).find(x => x.start <= t && t <= x.end);
  if (!mo) return null;
  const fmt = (ms: number) => { const dt = new Date(ms); return `${dt.getUTCMonth() + 1}월 ${dt.getUTCDate()}일`; };
  const star = stemStar(me, mo.g);
  return { from: fmt(mo.start), to: fmt(mo.end), ganji: GAN[mo.g] + ZHI[mo.z], ganjiKo: GAN_KO[mo.g] + ZHI_KO[mo.z], star, ...MONTH_TEXT[star] };
}

// 한 해(입춘부터 다음 입춘 전까지)와 열두 달.
export type YearRead = {
  year: number; ganji: string; ganjiKo: string; name: string; start: string;
  stemStar: Star; branchStar: Star; head: string; body: string; ask: string; branchLine: string;
  months: { from: string; to: string; ganjiKo: string; star: Star; head: string }[];
};
export function yearRead(me: number, year: number): YearRead {
  const yg = yearGanji(year);
  const s = stemStar(me, yg.g);
  // 지지의 십성은 본기로 본다(lib/manse-view 와 같은 기준). 未 의 본기는 己.
  const MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];
  const b = starOf(GAN_EL[me], me % 2 === 0, GAN_EL[MAIN[yg.z]], MAIN[yg.z] % 2 === 0);
  const fmt = (ms: number) => { const dt = new Date(ms); return `${dt.getUTCFullYear() !== year ? dt.getUTCFullYear() + '년 ' : ''}${dt.getUTCMonth() + 1}월 ${dt.getUTCDate()}일`; };
  const ms = monthsOf(year);
  return {
    year, ganji: yg.ganji, ganjiKo: yg.ko, name: yg.name, start: fmt(ms[0].start),
    stemStar: s, branchStar: b, ...YEAR_TEXT[s],
    branchLine: `해의 지지 ${ZHI_KO[yg.z]}${josa(ZHI_KO[yg.z], '는')} ${b}입니다. ${YEAR_TEXT[b].head.replace(/ 해$/, ' 흐름')}이 바탕에 깔린다고 읽습니다.`,
    months: ms.map(mo => { const st = stemStar(me, mo.g); return { from: fmt(mo.start), to: fmt(mo.end), ganjiKo: GAN_KO[mo.g] + ZHI_KO[mo.z], star: st, head: MONTH_TEXT[st].head }; }),
  };
}

export const ymdOf = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export { ZHI_EL };
