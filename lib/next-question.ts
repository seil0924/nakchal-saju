import 'server-only';
import {HIDDEN_STEMS} from './saju-interpretation';
import type {Chart} from './engine';
import {ILGAN,stemStar} from './ilgan';
import {ZHI_KO,type Star} from './siksin';
import type {OwnerConcern} from './owner-concern';
import type {CatKey} from './report-categories';
import type {NextProduct} from './next-reading';

// 일을 하는 방식은 월지의 본기에서, 동업 문제는 일지의 본기에서 출발한다.
// 상대의 성향과 결론은 아직 알 수 없으므로 한 사람에게서 읽은 질문까지만 보낸다.
type Prompt={meaning:string;collect:string;offer:string} & Record<NextProduct,string>;
const prompts:Record<Star,Prompt>={
  비견:{
    meaning:'스스로 기준을 정하고 끝까지 맡는 힘',
    collect:'대표님이 끝낸 일의 잔금, 이번 주 언제 직접 확인할까요?',
    offer:'내가 직접 견적을 설명한다면 언제 다시 연락할까요?',
    calendar:'직접 나설 거래 하나를 고른다면, 이번 주 언제가 좋을까요?',
    annual:'대표님 몫을 줄이고 일을 넘기는 연습은 어느 달에 시작할까요?',
    duo:'두 사람 다 직접 결정하고 싶을 때, 누가 마지막 답을 할까요?',
    daepyo:'손님이 대표님만 찾는 일, 어디까지 직접 맡는 게 좋을까요?',
    decade:'내 이름으로 받는 일의 값이 달라질 때, 어떤 일을 남길까요?',
    newyear:'2027년에는 단독으로 맡을 일과 나눌 일을 어떻게 가를까요?',
  },
  겁재:{
    meaning:'여럿이 기회와 부담을 나눠 갖는 힘',
    collect:'함께 한 일의 입금일과 나눌 몫은 언제 맞춰 볼까요?',
    offer:'소개받은 거래에서 금액과 조건을 언제 직접 확인할까요?',
    calendar:'함께 맡은 일의 비용을 나누는 얘기는 언제 꺼낼까요?',
    annual:'여럿이 맡을 큰 주문을 앞두고 어느 달에 정산 기준을 정할까요?',
    duo:'한쪽이 먼저 비용을 댄다면 첫 입금에서 누구 몫을 먼저 뺄까요?',
    daepyo:'사람을 통해 들어온 일이 정작 내 수입으로 남으려면 무엇이 필요할까요?',
    decade:'여럿이 매출을 키울 때와 내 몫을 지킬 때, 해마다 어떻게 다를까요?',
    newyear:'2027년에 사람을 더 쓰면 내 손에 남는 돈은 어떻게 따져야 할까요?',
  },
  식신:{
    meaning:'손에 익은 일로 꾸준히 결과를 내는 힘',
    collect:'지난 납품 건의 잔금과 다음 주문 이야기는 언제 나눌까요?',
    offer:'말로 설명하던 일을 직접 보여 준 뒤 언제 견적을 보낼까요?',
    calendar:'다시 맡기고 싶다는 손님에게 언제 견적을 건넬까요?',
    annual:'주문이 몰리기 전에 어느 달부터 반복 작업을 나눠 볼까요?',
    duo:'누가 만들어도 같은 품질을 내려면 누가 마지막 검수를 맡을까요?',
    daepyo:'매번 새로 해 주는 일 중 어떤 것을 단골 상품으로 만들까요?',
    decade:'지금처럼 직접 만들면서 오래 벌려면 어느 해부터 일의 양을 조절할까요?',
    newyear:'정미년에는 단골 주문을 더 받을까요, 새 품목을 먼저 시험할까요?',
  },
  상관:{
    meaning:'불편한 점을 알아채고 더 나은 방법을 제안하는 힘',
    collect:'견적에 없던 수정 작업의 비용은 언제 따로 이야기할까요?',
    offer:'“조금만 더 바꿔 주세요”라는 말에 새 견적을 언제 건넬까요?',
    calendar:'먼저 제안한 개선안에 값을 붙여 언제 다시 이야기할까요?',
    annual:'새 제안을 시험할 달과 정식으로 단가를 바꿀 달은 어떻게 나눌까요?',
    duo:'더 고치고 싶은 사람과 지금 끝내자는 사람, 누가 납기를 정할까요?',
    daepyo:'더 잘해 주려던 일이 무상 서비스로 남는 지점은 어디일까요?',
    decade:'새 방법을 팔 때와 이미 잘하는 일을 가르칠 때, 어느 해에 무게를 둘까요?',
    newyear:'정미년에는 거래 조건을 먼저 고칠까요, 새 제안부터 건넬까요?',
  },
  편재:{
    meaning:'새 판로와 큰 거래의 가능성을 알아보는 힘',
    collect:'새 물량을 받기 전, 밀린 대금은 언제 확인할까요?',
    offer:'큰 거래의 선금 조건을 언제 먼저 꺼내 볼까요?',
    calendar:'큰 제안에 답하기 전, 언제 첫 입금일을 확인할까요?',
    annual:'첫 입금보다 재료비가 먼저 나간다면 어느 달을 살펴야 할까요?',
    duo:'한 사람은 손님을 데려오고 다른 사람은 돈을 댄다면 어떻게 나눌까요?',
    daepyo:'큰 거래가 눈앞에 올 때 내가 놓치기 쉬운 비용은 무엇일까요?',
    decade:'판로를 넓힐 해와 먼저 쓴 돈을 회수할 해는 어떻게 구별할까요?',
    newyear:'2027년에는 큰 주문과 작은 단골 거래 중 어디에 먼저 힘을 쓸까요?',
  },
  정재:{
    meaning:'약속한 금액을 차근차근 거두고 남기는 힘',
    collect:'검수가 끝난 뒤 답이 없는 거래처에 언제 잔금을 물을까요?',
    offer:'오랫동안 같은 값으로 받던 거래, 언제 새 단가를 제안할까요?',
    calendar:'약속한 날에 돈을 받으려면 언제 검수부터 확인할까요?',
    annual:'단골의 재계약과 밀린 대금 회수, 어느 달에 무엇부터 할까요?',
    duo:'한 사람은 납품을, 한 사람은 정산을 맡아도 보수를 반씩 나눌까요?',
    daepyo:'매달 들어오는 돈에서 내 몫을 지키려면 어떤 약속을 먼저 바꿀까요?',
    decade:'꾸준한 주문이 실제로 쌓이는 돈이 되려면 해마다 무엇을 지켜야 할까요?',
    newyear:'2027년에 단골 거래를 이어 가려면 언제 조건을 다시 맞출까요?',
  },
  편관:{
    meaning:'갑자기 커진 책임과 어려운 일을 감당하는 힘',
    collect:'급하게 끝낸 일의 추가 인건비, 언제 정산을 요청할까요?',
    offer:'급한 주문을 받기 전에 납기와 비용을 언제 다시 맞출까요?',
    calendar:'급히 맡은 일의 기한과 책임 범위는 언제 확인할까요?',
    annual:'큰 현장을 새로 맡기 전, 어느 달에 인력과 비용을 점검할까요?',
    duo:'다급한 연락을 한쪽만 받는다면 두 사람의 책임을 어떻게 다시 나눌까요?',
    daepyo:'어려운 일일수록 내게 돌아온다면 어떤 책임부터 덜어 낼까요?',
    decade:'더 맡을 해와 버거운 책임을 덜어 낼 해는 어떻게 다를까요?',
    newyear:'2027년에는 새 책임을 맡기 전에 어느 조건부터 확인할까요?',
  },
  정관:{
    meaning:'약속과 책임의 경계를 분명히 하는 힘',
    collect:'청구서가 멈춘 곳을 언제 확인하고 누구에게 답을 받을까요?',
    offer:'견적에 대한 답이 늦어지면 언제 승인 절차를 물을까요?',
    calendar:'마지막 승인과 서명, 이번 주에 어느 날 먼저 확인할까요?',
    annual:'갱신 의사를 알릴 달과 계약을 확정할 달을 어떻게 나눌까요?',
    duo:'말로 정한 예외를 받아들일 때 누구에게 최종 결정권을 줄까요?',
    daepyo:'고객이 안심하고 맡기는 이유가 내 부담이 되지 않으려면 무엇이 필요할까요?',
    decade:'실적이 다음 계약으로 이어지려면 어느 해에 어떤 근거를 쌓을까요?',
    newyear:'정미년에는 새 계약과 기존 조건 갱신 중 무엇을 먼저 준비할까요?',
  },
  편인:{
    meaning:'남들이 지나친 원인과 해결책을 찾아내는 힘',
    collect:'진단은 끝났는데 작업은 미뤄졌다면 언제 비용을 청구할까요?',
    offer:'원인을 찾은 뒤 작업을 맡기기 전에 언제 진단비를 설명할까요?',
    calendar:'견적을 내기 전 마지막 질문은 언제 하는 게 좋을까요?',
    annual:'원인을 찾는 일과 고치는 일을 어느 달부터 나눠 받아 볼까요?',
    duo:'문제가 생길 때 한 사람만 찾는다면 어디까지 대신 맡길 수 있을까요?',
    daepyo:'짧은 답 하나에 담긴 몇 년의 경험, 어떻게 가격에 담을까요?',
    decade:'오래 쌓은 전문성을 따로 팔려면 어느 해부터 준비할까요?',
    newyear:'2027년에는 더 배울 일과 경험에 값을 붙일 일을 어떻게 나눌까요?',
  },
  정인:{
    meaning:'익힌 일을 정리하고 다른 사람에게 전하는 힘',
    collect:'입금을 위해 보완할 서류는 언제 한 번 더 확인할까요?',
    offer:'거래처가 다시 묻는 자료를 언제 한 장으로 정리해 보낼까요?',
    calendar:'새 견적과 지난 실적을 함께 보여 줄 날은 언제일까요?',
    annual:'직원을 가르치는 시간이 새 일을 받을 여유가 되려면 어느 달부터 준비할까요?',
    duo:'한쪽이 자리를 비워도 같은 답을 하려면 무엇부터 서로 알려 줄까요?',
    daepyo:'손님에게 설명하던 일이 그 자체로 상품이 될 수 있을까요?',
    decade:'내가 익힌 일을 넘겨주고도 수입을 이어 가려면 언제부터 준비할까요?',
    newyear:'2027년에 직접 가르칠 일과 새로 맡을 일, 어떤 순서로 준비할까요?',
  },
};

export function nextQuestion(c:Chart,source:CatKey,target:NextProduct,focus?:string,concern?:OwnerConcern) {
  // 마음이 힘든 경우에는 먼저 쉬어갈 수 있게 기존의 짧은 안내만 둔다.
  if(concern==='relief')return;
  const partner=target==='duo'||source==='duo'||source==='gunghap';
  const branch=partner?c.dZhi:c.mZhi;
  const core=HIDDEN_STEMS[branch].at(-1)!;
  const star=stemStar(c.dGan,core), line=prompts[star];
  const lens=target!=='calendar'?target:
    concern==='contracts'||focus==='card-contract'?'offer':
    concern==='income'||focus==='card-money'?'collect':'calendar';
  return {
    lead:ILGAN[c.dGan].slug+' 일간에게 '+(partner?'일지':'월지')+' ‘'+ZHI_KO[branch]+'’의 중심 기운은 '+star+'입니다. '+line.meaning+'으로 읽어요.',
    question:line[lens],
  };
}
