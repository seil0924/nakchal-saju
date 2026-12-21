import 'server-only';
import type {Chart} from './engine';
import type {OwnerCycle} from './owner-cycle';
import {CEO_ROLE_FOCUS, ENTRY_QUESTIONS, type Focus} from './reading-focus';
import {stageQuestion,type OwnerStage} from './owner-stage';
import {startAdvice} from './start-reading';
import {ownerAdvice} from './owner-advice';
import {delegationAdvice, growthAdvice} from './interpretation-copy';
import {birthReading} from './owner-fortune';
import {bookOpening} from './owner-opening';
import {characterChapter,businessChapter} from './owner-character';
import {moneyChapter,contractChapter,partnerChapter} from './owner-cases';
import {founderChapter} from './founder-chapter';
import {ownerLedger,ownerYearCheck} from './owner-ledger';
import {readTiming} from './owner-timing';
import {ownerTopics,topicFocus} from './owner-topics';
import type {Star} from './siksin';

type Chapter={label:string;title:string;paragraphs:string[];years?:{title:string;body:string[]}[]};

const strength:Record<Star,string>={
  비견:'내가 고른 일을 내 이름으로 끝내는 힘',
  겁재:'혼자서 망설이던 일도 좋은 상대를 만나면 해 보고 싶어지는 마음',
  식신:'되풀이할수록 솜씨가 깊어지는 일에 오래 마음을 쓰는 힘',
  상관:'모두가 익숙해진 불편을 그냥 지나치지 않는 눈',
  편재:'낯선 사람의 부탁에서 생각지 못한 일거리를 찾아내는 눈',
  정재:'손님이 다음 달에도 마음 놓고 찾아올 자리를 지키는 꾸준함',
  편관:'다들 망설이는 순간에 한 걸음 먼저 나서는 용기',
  정관:'처음 한 약속을 끝까지 기억하는 성실함',
  편인:'다른 사람의 답을 듣고도 스스로 한 번 더 짚어 보는 끈기',
  정인:'내가 배운 덕에 다음 사람이 덜 헤매도록 돕는 마음',
};

function lastWord(id:string,start:boolean) {
  switch(id) {
    case 'card-money':
    case 'jae':return start ? '첫 손님이 오기 전, 돈을 쓰지 않고도 그 손님의 마음을 알아볼 방법을 한 번 써 보세요. 어디에 먼저 돈을 쓸지 정하는 일은 그 답을 들은 다음에도 할 수 있습니다.'
      : '오늘은 가장 반가웠던 주문 하나만 다시 꺼내 보세요. 그 일을 같은 값에 다음 달에도 하고 싶은가요? 망설이게 한 대목 하나가 다음번에 값을 다시 매길 자리입니다.';
    case 'card-contract':
    case 'gwan':return start ? '첫 손님에게 견적을 보내기 전에 가장 입이 떨어지지 않던 조건을 소리 내 읽어 보세요. 그 말을 편하게 주고받을 수 있는 사람이면 일을 시작할 때도 마음이 한결 가볍습니다.'
      : '다음번에 같은 손님에게 먼저 꺼낼 한마디를 남겨 두세요. “지난번에는 여기서 서로 애를 먹었죠. 이번에는 어떻게 하면 둘 다 편할까요?”';
    case 'card-partner':
    case 'bi':return start ? '함께하자는 말이 반가웠던 이유를 떠올려 보세요. 그 사람이 해 주길 바라는 일을 내 입으로 말하고, 상대가 내게 바라는 일까지 들어 보면 둘이 꾸릴 일이 보입니다.'
      : '다음에 함께 일할 사람과 한 가지만 바꿔 보세요. 내가 맡아 줘서 고마웠던 일과 다음에도 기꺼이 맡을 일을 서로 물어보는 겁니다. 두 대답이 겹치는 곳에서 오래 갈 인연을 찾을 수 있어요.';
    case 'ceo-role':
    case 'ceo':return start ? '첫 손님에게 직접 건넨 말 한마디를 적어 두세요. 훗날 나 대신 누군가 그 자리에 섰을 때도 지켜 주길 바라는 약속이 거기 있습니다.'
      : '다음에 하루 자리를 비운 뒤에는 내게 오지 않은 연락부터 물어보세요. 누가 어떤 판단으로 잘 마쳤는지 알면 그 사람에게 안심하고 맡길 다음 일도 보입니다.';
    case 'card-growth':return start ? '첫 사람을 맞기 전 그 사람의 평범한 화요일을 그려 보세요. 한가한 주에도 부탁할 일이 떠오른다면 몇 시간씩 얼마나 자주 필요한지부터 가늠할 수 있어요.'
      : '더 받을 수 있다면 어떤 일을 늘릴까요? 그 일을 받기 위해 그동안 해 오던 일 하나를 줄여야 한다면 무엇부터 놓을까요? 두 대답이 함께 떠오를 때 확장의 모양이 선명해집니다.';
    default:return start ? '처음 떠올렸던 그 한 사람에게 연락해 보세요. “그때 부탁하신 일, 요즘은 어떻게 하고 계세요?” 여전히 불편하다는 답이 돌아온다면 첫 제안을 건넬 기회입니다.'
      : '다음에 단골이 누군가를 데려오면 물어보세요. “저희 이야기를 어떻게 해 주셨어요?” 오래 해 온 내 일의 값어치를 손님이 나보다 더 짧고 또렷하게 말해 줄 때가 있습니다.';
  }
}

export function ownerBook(c:Chart,rhythm:OwnerCycle,focus:Focus|null,stage?:OwnerStage) {
  const reading=birthReading(c);
  const {r,il,scene}=reading;
  const timing=readTiming(c,rhythm,stage);
  const id=focus?.id??'';
  const starting=stage==='starting';
  const adviceFor=(key:string)=>starting && key!=='card-growth'
    ? startAdvice(key===CEO_ROLE_FOCUS?r.themes[0].group:scene.group,key)
    : key===CEO_ROLE_FOCUS ? delegationAdvice(r)
    : key==='card-growth' ? growthAdvice(rhythm) : ownerAdvice(scene,key);
  // 이전 질문과 기본 주문은 사업 사례로 시작한다. 질문 문구가 바뀌어도 같은 사례를 두 번 싣지 않는다.
  const firstCase=id===CEO_ROLE_FOCUS || id==='card-growth' || ownerTopics.some(([key])=>topicFocus(key)===id)
    ? id : topicFocus('business');
  const advice=adviceFor(firstCase);
  const extraAnswers=ownerTopics.flatMap(([key,topic])=>{
    const caseId=topicFocus(key);
    if(caseId===firstCase)return [];
    const {preview,steps}=adviceFor(caseId);
    const question=stageQuestion(stage,caseId,ENTRY_QUESTIONS[caseId].question);
    const {answer}=bookOpening(reading,rhythm,caseId,stage);
    return [{topic,question,answer,caseQuestion:preview.question,steps}];
  });

  // 과거 주문에 저장된 질문을 보존한다. 무료 발췌는 웹·PDF 모두 제목과 두 후속 사례로 이어진다.
  const defaultQuestion=Object.prototype.hasOwnProperty.call(ENTRY_QUESTIONS,id)
    ? ENTRY_QUESTIONS[id as keyof typeof ENTRY_QUESTIONS].question
    : '내 사업을 키우고 돈을 모으려면 무엇부터 살필까요?';
  const question=focus?.question || stageQuestion(stage,id,defaultQuestion);
  const {title,answer}=bookOpening(reading,rhythm,id,stage);
  const chapters:Chapter[]=[
    characterChapter(c,reading,id,stage),
    businessChapter(reading,stage),
    moneyChapter(c,reading,stage,timing.point),
    {label:'대운과 재물의 시기',title:timing.headline,paragraphs:[
      ...timing.past,timing.turning,...timing.windows,
      starting ? timing.point
        ? '재성이 보이는 해에 맞춰 창업할 필요는 없어요. 작은 주문에서 손님이 어디에 값을 치르는지 알아 두면 다음 제안을 고르기 쉬워요.'
        : '첫 손님이 다시 주문할 이유가 있다면 언제쯤 한 번 더 필요할지 물어보세요. 그 간격에 맞춰 다음 주문을 준비할 여유가 있는지도 함께 짚어 봅니다.'
        :'매출이 가장 컸던 해와 연말에 쓸 돈이 가장 넉넉했던 해가 같았나요? 재물의 기운이 움직인다는 말에는 나가는 돈도 들어갑니다. 매출이 커졌을 때 미처 받지 못한 돈까지 나란히 놓고 읽어 보세요.',
    ].filter(Boolean)},
    contractChapter(reading,stage),
    partnerChapter(reading,stage),
    founderChapter(c,stage),
    {label:'올해부터 3년',title:starting?'첫 손님을 맞고 사람을 들이는 때':'언제 넓히고 언제 내실을 다질까요?',paragraphs:[
      `${il.slug} 일간에 해마다 어떤 기운이 더해지는지 살펴볼게요. 사주에서 한 해가 바뀌는 경계는 양력 2월 초 입춘입니다.`,
      starting?'처음부터 직원을 두기 어렵다면 손님이 겹치는 날에만 누군가의 도움이 필요한지, 한가한 날에도 꼭 맡길 일이 있는지 가려 보세요.'
        :'사람을 더 뽑을지 고민이라면 가장 바빴던 주와 한가했던 주를 나란히 보세요. 두 주 모두 밀린 일이 있다면 그 일부터 누구에게 맡길지 정해 볼 만합니다.',
    ],years:timing.three},
  ];
  // 같은 거래가 장마다 다른 질문으로 이어진다. 기존 무료 발췌와 구매자의 질문은 그대로 둔다.
  const ledger=ownerLedger(c,rhythm,stage);
  chapters[0].paragraphs.splice(-1,0,ledger.mind);
  chapters[1].paragraphs.push(ledger.work);
  chapters[2].paragraphs.push(ledger.money);
  chapters[3].paragraphs.push(ledger.timing);
  chapters[4].paragraphs.push(ledger.bill);
  chapters[5].paragraphs.splice(-1,0,ledger.partner);
  chapters[7].years?.forEach((y,i)=>y.body.push(ownerYearCheck(c,rhythm.years[i])));
  const closing=`${reading.day} 일주인 대표님에게서 읽은 강점은 ${strength[reading.seat]}입니다. ${lastWord(id,starting)}`;
  return {advice,title,question,answer,chapters,extraAnswers,closing};
}
export type OwnerBook=ReturnType<typeof ownerBook>;
