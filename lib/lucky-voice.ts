// 목·화·토·금·수 순으로, 기원할 때 자신과 맺을 약속과 일상에 남길 한 가지.
import {wishes,type Wish} from './lucky-guides';
import {voice1} from './lucky-voice-1';
import {voice2} from './lucky-voice-2';
import {voice3} from './lucky-voice-3';
import {motifs} from './lucky-motifs';
import {vow1} from './lucky-vow-1';
import {vow2} from './lucky-vow-2';
import {vow3} from './lucky-vow-3';
const vows={...vow1,...vow2,...vow3};

export function fillPhrase(template:string,topic:string){
  const coda=(topic.charCodeAt(topic.length-1)-0xac00)%28;
  return template.replace(/@(으로|[을를이가은는과와로])?/,(_,j:string|undefined)=>{
    if(!j)return topic;
    if(j==='로'||j==='으로')return topic+(coda===0||coda===8?'로':'으로');
    const pair=['을를','이가','은는','과와'].find(p=>p.includes(j))!;
    return topic+pair[coda?0:1];
  });
}

export const voices={...voice1,...voice2,...voice3};
type Resolve=[string,string];
const resolve:Record<Wish,[Resolve,Resolve,Resolve,Resolve,Resolve]>={
  재물운:[
    ['한 푼씩 모으는 꾸준함','작게 시작할 저축의 목적을'],
    ['돈 걱정을 나눌 용기','돈 걱정을 털어놓을 때 꺼낼 첫마디를'],
    ['살림의 바탕을 지키는 힘','매달 먼저 챙겨 둘 생활비 항목을'],
    ['쓰임을 가려내는 눈','다시 써도 아깝지 않을 돈의 쓰임을'],
    ['돈의 흐름을 살필 여유','이번 달 지출 중 다시 살펴볼 한 가지를']],
  사업운:[
    ['새 일을 시작할 용기','이번 주에 처음 해 볼 일을'],
    ['내 재능을 드러낼 자신감','내가 해낸 일 중 누군가에게 들려주고 싶은 한 가지를'],
    ['꾸준히 일할 힘','바빠도 놓치지 않을 나만의 시간을'],
    ['내 몫을 구분하는 지혜','다음 부탁을 받기 전에 생각할 기준을'],
    ['다른 길을 살펴볼 여유','가 보지 않은 길에 대해 묻고 싶은 질문을']],
  '계약·낙찰운':[
    ['다음을 준비하는 마음','답이 오기 전에 해 둘 작은 준비를'],
    ['먼저 물어보는 용기','소식이 오면 제일 먼저 건넬 말을'],
    ['처음 약속을 지키는 정성','처음에 나눈 약속 중 꼭 지킬 한 가지를'],
    ['조건을 살필 신중함','대답하기 전에 꼭 확인할 조건 한 가지를'],
    ['답을 기다릴 여유','답을 기다리는 동안 나를 위해 할 일을']],
  합격운:[
    ['날마다 익히는 끈기','다시 생각해 볼 문제의 핵심을'],
    ['배운 것을 표현할 자신감','긴장한 순간에도 자신 있게 할 첫마디를'],
    ['평소의 침착함','시험 전날 꼭 챙길 한 가지를'],
    ['문제를 끝까지 읽는 습관','자꾸 놓치는 문제의 조건을'],
    ['다시 생각할 여유','막혔을 때 마음을 다잡는 나만의 말을']],
  인연운:[
    ['먼저 다가갈 용기','새로운 사람에게 건넬 첫인사를'],
    ['고마움을 전하는 마음','가까워지고 싶은 사람에게 전할 말을'],
    ['작은 약속을 지키는 성실함','함께 보내고 싶은 평범한 하루를'],
    ['서로의 거리를 존중하는 마음','관계에서 서로 지켰으면 하는 약속을'],
    ['상대의 말을 들을 여유','다음 만남에서 마음을 열고 묻고 싶은 한 가지를']],
  가족운:[
    ['가족의 성장을 기다려 줄 마음','재촉하는 대신 건네고 싶은 응원 한마디를'],
    ['사랑을 말할 용기','가족에게 미뤄 온 다정한 말 한마디를'],
    ['함께할 시간을 내는 정성','식구와 함께 지키고 싶은 작은 습관을'],
    ['식구의 선택을 존중하는 마음','내가 대신 결정하지 않고 지켜봐 줄 일을'],
    ['가족의 이야기를 들을 여유','가족의 속마음을 듣기 위해 먼저 건넬 질문을']],
  소원성취:[
    ['첫걸음을 뗄 용기','소원을 위해 지금 시작할 첫걸음을'],
    ['바라는 것을 말할 자신감','소원이 이뤄진 날 꼭 전하고 싶은 한마디를'],
    ['매일 실천하는 끈기','매일 조금씩 이어 갈 한 가지를'],
    ['소중한 것을 가려낼 눈','여러 바람 가운데 가장 간절한 한 가지를'],
    ['새 방법을 찾는 유연함','처음 세운 계획을 대신할 다른 방법을']],
  마음정리:[
    ['작은 기쁨을 발견하는 눈','다시 누리고 싶은 소소한 기쁨을'],
    ['내 감정을 마주할 용기','지금 가장 듣고 싶은 위로 한마디를'],
    ['일상을 돌보는 정성','흔들릴 때 나를 편안하게 해 줄 일상을'],
    ['걱정을 내려놓는 지혜','걱정을 내려놓는 데 힘이 될 한마디를'],
    ['나를 쉬게 해 줄 여유','오늘만큼은 결정을 미뤄도 좋은 고민을']],
};

export function localVoice(name:string,wish:Wish,need:number){
  const copy=voices[name];
  const [image,activity]=motifs[name];
  const [intent,subject]=resolve[wish][need];
  const vow=fillPhrase(vows[name],intent);
  const wishLine=copy[wishes.indexOf(wish)+2];
  return {lesson:copy[0],ritual:copy[1],wishLine,image,
    prayer:wishLine+'\n'+vow,vow,
    after:activity.replace('@',subject)};
}
