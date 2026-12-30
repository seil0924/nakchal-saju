// lib/reviews.ts — 이용 후기.
//
// **지어내지 않는다.** 2026-08-21 결정("사회적 증명은 지어내지 않는다")이 여기에도 그대로 걸린다.
// 그래서 시드 데이터가 없고, 후기가 0건이면 0건이라고 말하는 화면이 나간다.
// 없는 것을 있는 척하는 순간 나머지 숫자까지 못 믿게 된다.
//
// 검증은 순수 함수로 떼어 두고(테스트 가능), 저장은 서버에서만 한다.

import {listings, type ListingKey} from './offer-menu';
import {ownerConcerns} from './owner-concern';
import {ownerContents} from './owner-topics';

export const BIZ = [
  '건설·토목', '전기공사', '정보통신공사', '소방시설', '기계설비',
  '조경', '시설관리·용역', '물품·구매', 'IT·콘텐츠', '교육·컨설팅', '제조·가공', '유통·소매', '음식·숙박', '전문 서비스', '기타',
] as const;

export type ReviewInput = { nickname: string; biz: string; rating: number; body: string };
// 보고서별 결제 내역으로 대조할 수 있는 현행 상품만 선택할 수 있다.
export const reviewProducts = ['daepyo','annual','solo','strategy','calendar','daeun','ijeon','balju','gunghap','duo'] as const satisfies readonly ListingKey[];
export type ReviewProduct = typeof reviewProducts[number];
export type CaseAnswers = {chapter:string; difference:string};
export type Review = ReviewInput & {
  id:number; created_at:string; verifiedBuyer?:boolean; verifiedOwner?:boolean;
  /** 현재 상품의 구매를 대조하고 상품명 표시에 동의한 경우에만 설정한다. */
  product?:ReviewProduct;
  /** 작성자가 별도 공개에 동의하고 관리자가 승인한 두 답변. */
  caseAnswers?:CaseAnswers;
  /** 선택 답변을 상품 안내에 쓰는 데 별도 동의한 경우만 채운다. */
  publicAnswers?:ReviewAnswer[];
};

export const DIFFERENCE_MIN=10;
export const DIFFERENCE_MAX=180;

export const publicPartTitles:Record<string,string>={
  '財序':'10년 재물운','年序':'열두 절기월','丁序':'2027년 신년 풀이','策':'90일 자금 계획',
  '同點':'기본 궁합','伴序':'동업 심층','率':'30일 투찰','曆':'30일 계약 일정',
  '曆年要':'연간 일정표','較':'후보일 비교',
};
const publicTitles=new Set<string>([...ownerContents,...Object.values(publicPartTitles)]);
// 책의 목차에는 개인화한 제목이 섞여 있다. 장 번호와 고정된 공개 목차명만 보낸다.
export function publicChapter(index:number, title:string) {
  return (index+1)+'장'+(publicTitles.has(title)?' · '+title:'');
}

export function caseAnswers(chapter:unknown, comparison:unknown):CaseAnswers|undefined {
  if(typeof chapter!=='string'||typeof comparison!=='string')return;
  const n=Number(/^([1-9]\d?)장/.exec(chapter)?.[1]);
  if(!n || chapter!==publicChapter(n-1,chapter.split(' · ')[1]))return;
  const difference=comparison.trim().replace(/\s+/g,' ');
  if(difference.length<DIFFERENCE_MIN||difference.length>DIFFERENCE_MAX||looksPromotional(difference)||containsPrivateInfo(difference))return;
  return {chapter,difference};
}

export function reviewBadge(review:Pick<Review,'verifiedBuyer'|'verifiedOwner'|'product'>) {
  if (!review.verifiedBuyer) return '일반 이용 후기';
  return (review.product ? listings[review.product].name : review.verifiedOwner ? '대표 사주' : '리포트')+' 구매 확인';
}

export const reviewQuestions = [
  {name:'concern', label:'어떤 고민으로 구매하셨나요?', topic:'고민',
    choices:[...ownerConcerns.map(c=>c.brief),'입찰과 택일','발주처와의 관계','사업장 이전','기타']},
  {name:'difference', label:'무료 풀이와 비교했을 때 어떤 점이 달랐나요?', topic:'무료와 비교',
    choices:['시기를 더 자세히 봤어요','사업 사례를 볼 수 있었어요','다른 고민까지 살펴봤어요','차이가 크지 않았어요','무료 풀이가 더 좋았어요','비교하기 어려워요']},
  {name:'memorable', label:'가장 인상 깊었던 내용은 무엇인가요?', topic:'기억에 남은 내용',
    choices:['사업 성향','고민별 풀이','연도별 흐름','월별 계획','거래 사례와 질문','사람과의 관계','날짜별 풀이','계산기','딱히 없어요']},
  {name:'reflection', label:'사업을 돌아보는 데 도움이 된 부분이 있나요?', topic:'사업을 돌아본 부분',
    choices:['일을 맡는 방식','가격을 정하는 습관','돈을 관리하는 방식','사람을 대하는 태도','도움이 된 부분은 없었어요','잘 모르겠어요']},
  {name:'value', label:'가격 대비 만족도는 어떠셨나요?', topic:'가격 대비 만족도',
    choices:['매우 만족해요','만족해요','보통이에요','아쉬워요','매우 아쉬워요','판단하기 어려워요']},
] as const;

export type ReviewAnswer={topic:typeof reviewQuestions[number]['topic'];value:string};
// 원문과 함께 검수되고 삭제되도록, 허용한 선택지의 짧은 답만 후기 끝에 붙인다.
export function selectedAnswers(form:FormData):ReviewAnswer[] {
  return reviewQuestions.flatMap(q=>{
    const selected=form.get(q.name);
    const value=q.choices.find(choice=>choice===selected);
    return value ? [{topic:q.topic,value}] : [];
  });
}
const answerLines=(answers:ReviewAnswer[])=>answers.map(a=>a.topic+' · '+a.value).join('\n');
export function reviewBody(body:string, form:FormData) {
  const lines=answerLines(selectedAnswers(form));
  return lines ? body+'\n\n'+lines : body;
}

// v4 동의는 선택지에만 적용된다. 마지막 답변 묶음 전체가 허용된 형식일 때만 되살린다.
export function readPublicAnswers(body:string):ReviewAnswer[]|undefined {
  const start=body.lastIndexOf('\n\n');
  if(start<=0)return;
  const suffix=body.slice(start+2);
  const lines=suffix.split('\n');
  const answers=reviewQuestions.flatMap(q=>{
    const value=q.choices.find(choice=>lines.includes(q.topic+' · '+choice));
    return value ? [{topic:q.topic,value}] : [];
  });
  return answers.length && answerLines(answers)===suffix ? answers : undefined;
}

// 별점과 평가 방향은 순위에 쓰지 않는다. 같은 단계에서는 조회한 최신순을 지킨다.
export function reviewPriority(review:Review) {
  const answers=review.publicAnswers??readPublicAnswers(review.body)??[];
  const has=(topic:ReviewAnswer['topic'],...except:string[])=>answers.some(a=>a.topic===topic&&!except.includes(a.value));
  if(review.verifiedBuyer && review.product && (review.caseAnswers || has('기억에 남은 내용','딱히 없어요')))return 1;
  if(has('무료와 비교','비교하기 어려워요') || /무료.{0,45}유료|유료.{0,45}무료/.test(review.body))return 2;
  if(has('고민','기타') || has('사업을 돌아본 부분','잘 모르겠어요','도움이 된 부분은 없었어요') ||
    /계약|수금|미수금|동업|자금|인건비|창업|투찰|입찰|매출|견적/.test(review.body))return 3;
  return 4;
}

// 별명, 본문, 공개 비교 답변에 모두 적용한다. 이름·주소 등 맥락이 필요한 항목은 관리자가 추가로 확인한다.
export function containsPrivateInfo(text:string) {
  const s=text.normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g,'');
  const compact=s.replace(/[\s().·\-‐–—]/g,'');
  return /(?:0(?:1[016789]|2|[3-6]\d|70)|\+8210)\d{7,8}/.test(compact)
    || /[\w.+-]+\s*@\s*[\w.-]+\s*\.[a-z]{2,}/i.test(s)
    || /(?:^|\D)(?:19|20)\d\d(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?:\D|$)/.test(s)
    || /(?:^|\D)(?:19|20)?\d\d[년./\s-]+(?:0?[1-9]|1[0-2])[월./\s-]+(?:0?[1-9]|[12]\d|3[01])(?:\D|$)/.test(s)
    || /(?:생년월일|생일|태어난 날|출생일)\D{0,8}\d|\d{6}[-\s]?[1-4]\d{6}|\/report\/|[?&](?:t|token)=/i.test(s);
}

export const NICK_MAX = 20;
export const BODY_MIN = 15;
export const BODY_MAX = 600;

// 판별 유니온이 아니라 한 모양으로 돌려준다 — tsconfig 가 strict:false 라
// { ok:true } | { ok:false } 를 써도 좁혀지지 않아 호출부마다 캐스팅이 붙는다.
export type ReviewCheck = { ok: boolean; value: ReviewInput | null; reason: string };

const no = (reason: string): ReviewCheck => ({ ok: false, value: null, reason });

/**
 * 후기 입력 검증. 통과하면 정리된 값을, 아니면 사람이 읽을 이유를 돌려준다.
 * 공개 폼이라 길이·범위를 여기서 자르고, 저장 쪽에서는 이 함수만 믿는다.
 */
export function validateReview(raw: Partial<Record<keyof ReviewInput, unknown>>): ReviewCheck {
  const nickname = String(raw.nickname ?? '').trim().replace(/\s+/g, ' ');
  const bizRaw = String(raw.biz ?? '').trim();
  const body = String(raw.body ?? '').trim();
  const rating = Number(raw.rating);

  if (!nickname) return no('표시할 이름을 적어 주세요.');
  if (nickname.length > NICK_MAX) return no(`이름은 ${NICK_MAX}자까지입니다.`);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return no('별점을 골라 주세요.');
  if (body.length < BODY_MIN) return no(`후기를 ${BODY_MIN}자 이상 적어 주세요.`);
  if (body.length > BODY_MAX) return no(`후기는 ${BODY_MAX}자까지입니다.`);
  if (containsPrivateInfo(nickname) || containsPrivateInfo(body)) return no('별명과 후기에서 생년월일, 전화번호, 이메일, 개인 링크를 빼 주세요.');

  // 업종은 선택이지만, 목록에 없는 값이 들어오면 버린다(폼을 우회한 입력).
  const biz = (BIZ as readonly string[]).includes(bizRaw) ? bizRaw : '';
  return { ok: true, value: { nickname, biz, rating, body }, reason: '' };
}

/** 링크·연락처가 박힌 글은 대개 광고다. 자동 반려가 아니라 관리자에게 표시만 한다. */
export function looksPromotional(body: string): boolean {
  const s = String(body || '');
  return /https?:\/\/|www\.|@[a-z0-9-]+\.|010[- ]?\d{3,4}[- ]?\d{4}|카톡|오픈채팅/i.test(s);
}

export const stars = (n: number) => '★'.repeat(Math.max(0, Math.min(5, n))) + '☆'.repeat(5 - Math.max(0, Math.min(5, n)));

/** 평균 별점. 후기가 없으면 null · 0.0 을 띄우면 "0점짜리 서비스"로 읽힌다. */
export function averageRating(list: { rating: number }[]): number | null {
  if (!list.length) return null;
  return Math.round((list.reduce((a, r) => a + r.rating, 0) / list.length) * 10) / 10;
}
