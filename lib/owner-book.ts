import 'server-only';
import type {Chart} from './engine';
import {josa} from './josa';
import {GAN_KO,ZHI_KO} from './siksin';
import {monthScenes} from './owner-reading';
import type {OwnerCycle} from './owner-cycle';
import type {Focus} from './reading-focus';
import {CEO_ROLE_FOCUS, ENTRY_QUESTIONS} from './reading-focus';
import {stageQuestion,type OwnerStage} from './owner-stage';
import {firstJob,startAdvice} from './start-reading';
import {businessExamples, ownerAdvice} from './owner-advice';
import {delegationAdvice, growthAdvice} from './interpretation-copy';
import {shortlist} from './tycoon';
import {founderLens} from './founder-lens';
import {birthReading,element,lens,origin} from './owner-fortune';
import {readTiming} from './owner-timing';

function founder(c:Chart){
  const pick=shortlist(c).all[0];
  const {tycoon,rows,count,total}=pick;
  const look=founderLens(pick);
  const same=rows.filter(r=>r.same).map(r=>r.key==='sinsal'?pick.matched.at(-1)!:r.label+' '+r.me);
  const diff=rows.find(r=>!r.same && r.key==='sip')??rows.find(r=>!r.same && r.key!=='sinsal');
  const traits=diff?`차이는 ${diff.label}에서 보입니다. 대표님 쪽은 ${diff.me}, ${tycoon.name} 쪽은 ${diff.them}입니다.`:
    '큰 분류가 비슷해도 세부 글자의 위치나 살아온 환경까지 같아지는 것은 아니에요.';
  return {label:'닮은 사업가',title:`${tycoon.name}${josa(tycoon.name,'과')} 나는 어디가 닮았을까요?`,paragraphs:[
    `공개된 생년월일로 비교한 사업가 ${total}명 중 가장 가까운 명식은 ${tycoon.name}(${tycoon.co})입니다. ${tycoon.story}`,
    `두 사람 모두 태어난 시간을 빼고 생년월일의 여섯 글자로 비교했어요. 여섯 항목 가운데 ${count}개가 겹쳐요. ${same.length?'공통점은 '+same.join(', ')+'입니다.':pick.matched.join('·')}`,
    traits+' '+look.why,
    `${look.story} 이 비교는 두 사람이 같은 부를 얻게 된다는 예측이 아니에요. 내가 어떤 일에 힘을 쓸 때 가장 자연스러운지에 초점을 맞춰 보세요.`,
  ]};
}
type Chapter={label:string;title:string;paragraphs:string[];years?:{title:string;body:string[]}[]};
export function ownerBook(c:Chart,rhythm:OwnerCycle,focus:Focus|null,stage?:OwnerStage){
  const {r,il,day,voice:v,seat,seen,hidden,wealth,lead,pattern,scene}=birthReading(c);
  const examples=businessExamples[scene.group];
  const timing=readTiming(c,rhythm);
  const dayBranch=ZHI_KO[c.dZhi];
  const match=founder(c);
  const flow=seat===r.monthStar?
    `태어난 날의 아래 글자 ${dayBranch} 속에도 ${seat}의 힘이 가장 크게 자리합니다. 바깥에서 보여 주는 모습과 마음속에서 원하는 ‘${lens[seat]}’${josa(lens[seat],'이')} 한 방향을 보는 셈이에요.`:
    `가까운 사람이 보는 모습은 조금 다를 수 있습니다. 태어난 날의 아래 글자 ${dayBranch} 안에서 중심을 잡는 기운은 ${seat}입니다. 밖에서는 ‘${lens[r.monthStar]}’에 끌려도 혼자 결정을 내릴 때는 ‘${lens[seat]}’도 포기하기 어려워요.`;
  const visible=seen.map(s=>s.position.replace('년간','연간')+' '+GAN_KO[s.gan]+'('+s.star+')').join('·');
  const pots=hidden.flatMap(b=>b.stems.filter(s=>s.group===2).map(s=>s.star));
  const kind=new Set([...seen.map(s=>s.star),...pots]);
  const income=kind.size===2?'편재와 정재가 모두 보입니다. 한 번 크게 움직이는 거래와 오래 쌓이는 수입 양쪽에 인연이 있어요. 새 손님을 데려오는 일과 그 손님이 다시 찾아오는 일 사이가 대표님 재물운의 갈림길이에요.':
    kind.has('정재')?'정재는 이미 쌓은 신뢰를 통해 거듭 들어오는 돈입니다. 일을 새로 따낼 때의 기쁨보다 같은 곳에서 다시 입금될 때 마음이 놓인다면 정재의 모습에 가까워요.':
    kind.has('편재')?'편재는 정해진 울타리 밖에서 움직이는 돈입니다. 예정에 없던 소개나 낯선 시장에서 건진 인연이 생각보다 큰 거래로 이어질 여지가 있어요.':
    '같은 능력이라도 누구를 통해 세상에 내놓느냐에 따라 수입의 차이가 크게 느껴질 수 있어요. 내 이름을 믿고 소개해 준 사람이 있었다면 그 인연부터 돌아볼 만합니다.';
  const pot=visible?`겉으로는 ${visible}의 모습으로 드러납니다.`:'';
  const root=hidden.length && (visible||r.counts[2])?' 지지인 '+hidden.map(b=>b.position+' '+ZHI_KO[b.zhi]).join('·')+' 속에도 재성이 들어 있습니다.':'';
  const strength=r.support===3?'태어난 계절과 뿌리, 겉에서 돕는 기운이 함께 받쳐 줍니다. 내 뜻을 오래 끌고 가는 데 유리하지만 남의 말을 듣기 전에 마음을 정해 버리는 완고함도 같은 데서 나와요.':
    r.support===0?'계절과 뿌리, 겉에서 받쳐 주는 기운이 모두 약한 편이에요. 일감이 쏟아진다고 해서 그 일을 혼자 끝까지 감당할 여력까지 바로 생기지는 않아요. 곁에 누가 있느냐가 중요해집니다.':
    '스스로를 받쳐 주는 기운과 밖으로 힘을 쓰는 기운이 섞여 있습니다. 일이 잘 풀릴 때 오히려 지친다면 능력의 한계보다 그 능력을 어디까지 직접 써야 하는지 돌아볼 때예요.';
  const authority=r.counts[3]?'약속과 책임을 보는 관성이 '+r.counts[3]+'자리 드러납니다. 이름을 걸고 일을 맡을수록 신뢰가 따라오는 대신, 내 이름 때문에 한발 물러서기 어려운 순간도 생깁니다.':
    r.hidden.some(b=>b.stems.some(s=>s.group===3))?'약속과 책임을 뜻하는 관성은 겉보다 지지 안에 숨어 있어요. 첫 만남에서는 자유롭게 길을 열어 두고, 인연이 깊어지면 뒤늦게 무거운 책임을 느끼기 쉬운 모습입니다.':
    '이번 명식에는 책임과 규칙을 뜻하는 관성이 잘 보이지 않아요. 처음부터 정해진 조건에 나를 맞추기보다 대화를 통해 여지를 남기고 싶을 수 있어요.';
  const ink=r.counts[4]?'문서와 보호를 뜻하는 인성도 눈에 들어옵니다. 그동안의 경력이나 실적을 상대가 먼저 알아보고 찾아올 때, 말로 설득하던 때보다 편안하게 계약을 맺기 쉬워요.':
    '문서와 보호를 뜻하는 인성은 겉에 보이지 않아요. 이야기가 잘 통하는 사람을 만나도 서로 다르게 기억할 만한 약속은 한 번 더 짚는 편이 마음을 지켜 줍니다.';
  const peers=r.counts[0]?'나와 같은 편에 서기도 하고 내 몫을 두고 겨루기도 하는 비겁이 '+r.counts[0]+'자리 보입니다. 동료와 함께 있을 때 힘이 나다가도 나만의 영역이 필요해지는 이유를 여기서 찾을 수 있어요.':
    '나와 나란히 서는 동료를 뜻하는 비겁이 겉에서 두드러지지 않아요. 스스로 해내는 데 익숙할수록 누군가를 믿고 맡기기까지 시간이 걸릴 수 있습니다.';
  const output=element[(c.dayMasterEl+1)%5];
  const river=r.counts[1] && r.counts[2]?
    `이 관계를 대표님의 오행에 대입하면 ${element[c.dayMasterEl]}에서 ${output}${josa(output[0],'을')} 거쳐 ${wealth}${josa(wealth[0],'으로')} 이어져요. ${r.counts[1]>r.counts[2]?'재주를 뜻하는 '+output+' 기운은 '+r.counts[1]+'자리인데, 그 대가를 뜻하는 '+wealth+' 기운은 '+r.counts[2]+'자리예요. 기꺼이 해 줄 수 있는 일의 폭에 비해 실제로 돈을 받는 일의 폭은 좁게 느껴질 수 있습니다.':r.counts[1]<r.counts[2]?'대가를 뜻하는 재성이 식상보다 많습니다. 팔 기회는 여럿인데 정작 내가 정성을 들여 끝낼 수 있는 일은 한정된 모습으로 읽어요.':'식상과 재성이 같은 수로 드러나요. 내 솜씨를 알아주는 사람과 거듭 인연을 맺을수록 일의 재미와 실속이 같이 커질 여지가 있어요.'}`:'';
  const year=timing.three[0];
  const dates=(star:'정재'|'편재')=>rhythm.years.filter(y=>y.star===star||y.branchStar===star).map(y=>y.year+'년').join('·');
  const open=dates('편재'),steady=dates('정재');
  const moneyLead=[
    open?'새 거래를 통해 돈이 움직이는 편재는 '+open+'에 들어와요.':'',
    steady?'꾸준히 벌어 내 몫으로 쌓는 정재는 '+steady+'에 보입니다.':'',
    timing.point && open && steady && [timing.point.star,timing.point.branchStar].every(s=>s==='정재'||s==='편재') && timing.point.star!==timing.point.branchStar?
      '두 흐름이 만나는 '+timing.point.year+'년에는 새로 들어온 일 중 어떤 것이 단골로 이어지는지가 관건입니다.':'',
    !open&&!steady?'앞으로 여덟 해는 거래의 크기보다 내 이름을 알아보고 다시 찾아오는 인연에 무게를 두고 읽어요.':'',
  ].filter(Boolean).join(' ');
  const answers:Record<string,string>={
    'card-money':moneyLead,
    'card-business':'대표님에게는 '+v.field+josa(v.field,'이')+' 잘 맞습니다. '+(timing.now?timing.now.start+' 무렵 시작한 '+timing.now.ganjiKo+' 대운의 주제는 ‘'+timing.now.title+'’입니다.':'이 사주에서 업종을 가르는 단서는 태어난 달의 '+r.monthStar+' 기질입니다.'),
    'card-contract':ink+' 대표님은 특히 ‘'+lens[r.monthStar]+'’에 마음이 기울 때 약속이 커지기 쉬워요.',
    'card-partner':'대표님은 혼자 결정할 영역을 남겨 두고 협력할 때가 편합니다. 곁에 두면 좋은 사람은 '+v.ally+'입니다.',
    'card-growth':year.title+'입니다. '+year.body[1],
    ceo:v.calling+' '+v.nature,
    'ceo-role':v.partner+' '+v.contrast,
    bi:peers+' '+v.partner,sik:v.calling+' '+v.partner,jae:v.income+' '+moneyLead,gwan:authority+' '+v.partner,in:v.fork,
  };
  const id=focus?.id??'';
  const starting=stage==='starting';
  const job=firstJob[scene.group];
  const advice = starting && id!=='card-growth' ? startAdvice(id===CEO_ROLE_FOCUS?r.themes[0].group:scene.group,id)
    : id === CEO_ROLE_FOCUS ? delegationAdvice(r)
    : id === 'card-growth' ? growthAdvice(rhythm) : ownerAdvice(scene, id);
  const specific=Object.prototype.hasOwnProperty.call(answers,id);
  const defaultQuestion=specific?ENTRY_QUESTIONS[id as keyof typeof ENTRY_QUESTIONS].question:'내 사업을 키우고 돈을 모으려면 어떤 때를 눈여겨볼까요?';
  const question=stage && focus ? focus.question : stageQuestion(stage,id,defaultQuestion);
  const chapters:Chapter[]=[
    {label:'타고난 기질',title:day+' 일주, 남들이 보는 나와 속마음',paragraphs:[
      v.before,
      `대표님의 중심 글자는 ${il.slug}(${il.hanja})입니다. 예부터 ${il.image}에 빗대어 왔어요. ${origin[c.dGan]}`,
      `대표님이 태어난 ${r.season}, 월지 ${ZHI_KO[c.mZhi]}의 중심 기운은 ${r.monthStar}입니다. ${monthScenes[r.monthStar]}`,
      flow,
      `나를 뜻하는 일간을 빼고 ${r.hourKnown?'일곱':'다섯'} 자리를 세면 가장 많이 나타나는 기질은 ${lead}입니다. ${v.nature}`,
    ]},
    {label:'사업운',title:'어떤 일을 내 손에 남기고 키울까요?',paragraphs:[
      v.fork,`${id==='card-business'?'어떤 업종이든 대표님이 맡을 자리가 그 일의 중심에 있는지가 중요합니다. 사람을 많이 뽑아 그 자리에서 물러나야만 커지는 사업이라면, 규모가 커질수록 오히려 내 강점을 쓰기 어려워질 수 있어요.':v.calling+' 이런 기질이 잘 살아나는 분야는 '+v.field+'입니다.'}`,
      ...(!stage || stage==='running'?['이미 사업을 운영 중이라면 · '+examples.running]:[]),
      ...(!stage || starting?['창업을 준비 중이라면 · '+examples.starting]:[]),
      strength,`그래서 대표님의 사업을 읽을 때는 ‘${lens[seat]}’${josa(lens[seat],'을')} 내 손에 남길 수 있는지가 중요해요. 그걸 얻기 위해 시작한 일이 오히려 그것을 빼앗아 간다면, 매출이 늘어도 마음이 편치 않을 수 있습니다.`,
    ]},
    {label:'금전운',title:'돈을 버는 복과 모으는 복은 어떻게 다를까요?',paragraphs:[
      `명리에서는 내가 다룰 수 있는 오행을 재성이라고 합니다. ${il.slug}인 대표님에게는 ${wealth}입니다. ${pot}${root}`,
      pattern,river,income,starting?'첫 주문부터 내 시간을 비용에 포함해 보세요. 첫 시도에서 얼마를 남겼는지 알아야 같은 값으로 한 번 더 맡을지 결정할 수 있습니다.':v.income,
    ].filter(Boolean)},
    {label:'대운과 재물의 시기',title:timing.headline,paragraphs:[
      ...timing.past,id==='card-money' && timing.point?'첫머리에서 짚은 재물운을 한 해씩 조금 더 들여다볼게요.':timing.turning,...timing.windows,
      '대운은 열 해 동안 놓이는 환경이고, 세운은 그 안에서 해마다 달라지는 기회입니다. 재성이 오는 해에는 수입과 함께 지출도 움직일 수 있어요. 가장 큰돈이 오가는 해와 가장 많이 남는 해가 꼭 같지는 않습니다.',
    ].filter(Boolean)},
    {label:'계약운',title:'어떤 약속이 복이 되고 어떤 약속이 짐이 될까요?',paragraphs:[
      authority,id==='card-contract'?'처음 마음에 걸렸지만 굳이 말로 꺼내지 않은 조건이 있었다면 그 부분부터 다시 보세요. 서명하는 날보다 약속을 바꿔야 하는 날에 서로가 어디까지 책임질 사람인지 드러납니다.':v.terms,id==='card-contract'?'':ink,
      `특히 상대가 ‘${lens[r.monthStar]}’${josa(lens[r.monthStar],'을')} 약속할 때 마음이 먼저 움직일 수 있습니다. 그 약속이 사라져도 내가 기꺼이 맡을 일인지 생각해 보면, 사람에 대한 믿음과 일 자체에 대한 확신을 구분하기 쉬워요.`,
    ].filter(Boolean)},
    {label:'동업운',title:'내 곁에 오래 남을 사람',paragraphs:[
      peers,v.partner,
      id==='card-partner'?v.contrast+' 처음 마음이 잘 맞는 날보다 둘 중 한 사람이 더 많이 일한 날을 떠올려 보세요. 그날의 서운함을 말로 꺼낼 수 있는 사이가 대표님에게 힘이 됩니다.':'눈여겨볼 상대는 '+v.ally+'입니다. '+v.contrast,
      '이 대목은 대표님의 사주에서 본 동업 성향입니다. 실제 상대와의 궁합은 두 사람의 명식을 함께 놓고 봐야 합니다.',
    ]},
    match,
    {label:'올해부터 3년',title:'언제 넓히고 언제 내실을 다질까요?',paragraphs:[
      `${il.slug} 일간을 기준으로 해마다 들어오는 두 글자를 읽습니다. 명리에서 한 해가 바뀌는 경계는 양력 1월 1일이 아니라 입춘입니다.`,
    ],years:timing.three},
  ];
  if(stage) {
    // 명식과 시기 계산은 같아도, 각 장의 질문과 적용 사례는 구매 시 선택한 상황으로 고정한다.
    const apply=(index:number,title:string,body:string)=>{
      chapters[index].title=title;
      if(!advice.steps.some(step=>body.includes(step))) chapters[index].paragraphs.push(body);
    };
    if(starting){
      answers['card-business']='첫 상품은 '+v.field+'에서 찾아보세요. 처음부터 모든 과정을 맡기보다 '+job.role+'에 강점을 쓰기 좋습니다.';
      answers['card-money']=v.calling+' 첫 매출이 생기기 전에는 주문이 없어도 나가는 돈과 첫 주문을 받아야 나가는 돈을 나눠 보세요. '+moneyLead;
      answers['card-contract']=v.terms+' 첫 거래에서 서로 다르게 이해할 만한 부분은 바로 '+job.boundary+'입니다.';
      answers['card-partner']=v.partner+' 처음부터 같이 회사를 세우기 전에 혼자 맡아도 되는 일과 다른 사람의 판단이 필요한 일을 나눠 보세요.';
      answers['ceo-role']=v.calling+' 함께 시작하는 사람이 각자 고객에게 답하면 약속이 달라질 수 있어요. 최종 답변을 맡을 사람을 정해 두세요.';
      apply(0,day+' 일주, 내 첫 일감의 단서','아직 고객이 없어도 괜찮아요. 지인이나 동료가 내게 거듭 부탁한 일 가운데 '+job.role+'에 가까운 일이 있었는지 떠올려 보세요.');
      apply(1,'어떤 일로 첫 주문을 받아볼까요?',job.test+' '+job.proof);
      apply(2,'첫 매출 전에 필요한 돈은 얼마일까요?',job.expense+'처럼 시작 전에 나갈 돈을 먼저 적어 보세요. 첫 주문이 취소될 경우 돌려받을 수 있는 금액도 표시하면 감당할 부담이 보입니다.');
      apply(3,'창업을 준비할 때와 주문을 받아 볼 때','기회가 보이는 해에는 고객 한 명에게 유료로 제안해 보세요. 관심을 보인 사람 수와 실제로 값을 낸 사람 수를 구분하면 다음에 무엇을 바꿀지 알 수 있습니다.');
      apply(4,'첫 견적에서 어디까지 약속할까요?',startAdvice(scene.group,'card-contract').steps[0]);
      apply(5,'혼자 시험할 일과 동업자에게 부탁할 일','처음부터 지분을 나누기 전에 '+job.ally+'과 일 한 건을 시험해 보세요. 한 사람이 일을 중단하면 누가 고객에게 마무리할지도 정해 두세요.');
      apply(6,'닮은 사업가의 출발에서 무엇을 배울까요?','이미 커진 회사의 모습보다 처음 어떤 불편을 해결했는지 봐 주세요. 지금 가진 도구로 고객 한 사람에게 보여 줄 수 있는 결과를 하나 고르세요.');
      apply(7,'첫 3년, 언제 시작하고 무엇을 확인할까요?','아래 연도별 풀이를 읽을 때 첫 유료 주문, 두 번째 주문, 혼자 감당하기 힘든 주문량을 차례로 떠올려 보세요. 실제 수요가 생겼는지 확인한 뒤에 고정비를 늘리는 편이 좋습니다.');
    } else {
      answers['card-business']=v.calling+' 새 업종을 찾기 전에 기존 고객이 다시 맡긴 일부터 보세요. 지금 사업에서 '+job.role+'에 얼마나 시간을 쓰고 계신가요?';
      answers['card-partner']=v.partner+' 지금 곁에 필요한 사람은 '+v.ally+'입니다. 먼저 한 가지 결정을 맡기고 언제 보고받을지 정해 보세요.';
      apply(0,day+' 일주, 대표가 자리를 비운 날','지난달에 대표님 결재를 기다리느라 멈춘 일을 떠올려 보세요. '+job.role+'은 직접 하더라도 나머지 일은 직원이 판단할 조건을 한 줄씩 남겨 보세요.');
      apply(1,'기존 거래처에서 어떤 일을 키울까요?',ownerAdvice(scene,'card-business').steps[1]);
      apply(2,'바쁜 달에도 남는 돈이 적은 이유',scene.check);
      apply(3,'규모를 키울 때와 현금을 지킬 때','새 주문을 받았던 달과 잔금이 실제로 들어온 달을 나눠 보세요. 다음 확장에 앞서 대금 회수가 늦어져도 직원 급여와 고정비를 지급할 수 있는지 확인하세요.');
      apply(4,'추가 요청을 재계약 조건에 어떻게 담을까요?',ownerAdvice(scene,'card-contract').steps[1]);
      apply(5,'어디까지 맡기고 언제 다시 나설까요?',delegationAdvice(r).steps[1]);
      apply(6,'닮은 경영자의 방식과 내 회사의 차이','그 사업가가 직접 결정한 일 가운데 대표님 회사에서도 꼭 직접 해야 하는 일은 무엇인가요? 팀의 규모와 경험이 다르다면 작게 맡긴 뒤 결과를 확인하세요.');
      apply(7,'앞으로 3년, 채용과 확장은 언제 검토할까요?','각 해의 기회 옆에 단골 매출, 미수금, 인건비를 나란히 놓아 보세요. 일회성 주문이 빠진 뒤에도 같은 인원이 필요한지 따져 보면 채용과 외주를 구별하기 쉬워요.');
    }
  }
  return {
    advice,
    title:stage ? day+' 일주, '+(starting?'내 강점으로 첫 주문을 만드는 법':'사업을 키우고 내 몫을 지키는 법') : id==='card-money'?day+' 일주, 내 재물운이 움직이는 때':id==='card-contract'?'신뢰가 좋은 계약으로 이어지려면':id==='card-partner'?'내게 힘이 되는 인연의 조건':v.title,question,answer:specific?answers[id]:v.calling+' '+moneyLead,chapters,
    closing:`${day} 일주인 대표님에게는 ‘${lens[seat]}’${josa(lens[seat],'이')} 오래 일할 힘이 됩니다. ${timing.next?timing.next.from.y+'년 '+timing.next.from.m+'월 무렵 '+timing.next.ganjiKo+' 대운으로 넘어갈 때에도, ':''}${starting?'처음부터 큰돈을 들이기 전에 누구에게 어떤 도움을 줄 수 있을지 한 문장으로 써 보세요.':'지금 하는 일 가운데 무엇을 내 이름으로 계속하고 싶은지 떠올려 보세요.'} ${timing.point?'앞서 짚은 '+timing.point.year+'년의 재물운도 그 일에 어떤 인연이 찾아오는지와 함께 읽어 보세요.':''}`,
  };
}
export type OwnerBook=ReturnType<typeof ownerBook>;
