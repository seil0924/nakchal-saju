import 'server-only';
import { type Chart, type Seun, seunOf } from './engine';
import { EL, EL_HEX, pil, relation } from './manse-core';
import { ILGAN, stemStar } from './ilgan';
import { decisionMonths } from './decision-months';
import { type Star } from './siksin';
import { barsSvg, radarSvg, ringSvg } from './report-charts';
import { PARTNER_EXCERPT } from './partnership-reading';
import { josa } from './josa';

type Pair = {question:string;intro:string;test:string;signal:string;talk:string};
const partner:Record<string,Pair>={
  bi:{question:'둘 다 고객에게 답을 줬는데 금액이 다르다면요?',intro:'두 사람이 모두 자기 이름으로 책임지려 하면 작은 할인도 각자 약속하기 쉬워요.',
    test:'한 사람은 견적의 첫 금액을 쓰고 다른 사람은 최소한 남길 금액을 적어 보세요. 두 금액이 뒤집힌 이유가 서로의 일당을 빼먹어서인지부터 살펴보세요.',
    signal:'고객이 같은 내용을 두 사람에게 따로 묻기 시작할 때',talk:'가격 얘기는 한 사람이 맡고, 예외를 약속하기 전에 둘이 확인하면 어떨까요?'},
  in:{question:'처음 소개해 준 거래처가 다시 주문하면 누구 몫일까요?',intro:'상대가 건넨 경험과 소개가 대표님 일의 출발점이 되기 쉬운 조합입니다. 두 번째 거래부터는 누가 관계를 이어 왔는지도 중요해져요.',
    test:'첫 소개와 이후 관리에 든 시간을 따로 적어 보세요. 처음 만나는 자리에 동행한 일과 1년 동안 문의를 받는 일의 대가를 구분할 수 있습니다.',
    signal:'소개해 준 게 미안해서 손해인 주문까지 계속 맡을 때',talk:'첫 소개에 대한 보수와 이후 관리비를 이번 정산부터 나눠 적어 볼까요?'},
  jae:{question:'매출을 정한 쪽과 원가를 책임진 쪽이 다르면요?',intro:'대표님 눈에는 거래의 크기가 먼저 보이고, 상대는 그 조건에 맞춰 일할 방법을 찾는 역할에 머물 수 있어요.',
    test:'가격을 제안할 사람과 납기를 약속할 사람이 각각 초안을 만들어 보세요. 추가 인력이 필요한 날짜는 매출을 확정하기 전에 원가부터 다시 넣어 보세요.',
    signal:'매출이 늘어도 상대가 견적 회의에 들어오지 않을 때',talk:'이 조건을 맞추려면 무엇을 더 써야 하는지 먼저 알려 줄래요?'},
  sik:{question:'처음엔 도와준 일인데 매번 내 일이 됐나요?',intro:'대표님이 가진 기술을 상대가 활용하는 관계로 읽습니다. 설명해 준 시간과 직접 대신한 시간을 구별해 보세요.',
    test:'지난 납품의 마지막 두 시간을 시간순으로 적어 보세요. 대신 고친 사람이 다음번에도 마감 확인을 맡는다면 그 시간을 정식 작업으로 잡아야 견적이 맞습니다.',
    signal:'상대가 일정을 잡을 때 대표님 저녁 시간을 먼저 비워 둘 때',talk:'다음에는 직접 끝내 보고 저는 마지막 확인만 맡으면 어떨까요?'},
  gwan:{question:'한 사람이 재촉할 때 다른 사람은 어디서 멈출 수 있을까요?',intro:'상대가 제시한 기준이 대표님에게는 책임으로 다가오는 관계입니다. 일정을 앞당기는 결정에는 거절할 수 있는 조건도 필요해요.',
    test:'가장 최근에 급하게 받은 일을 놓고 누가 날짜를 약속했고 누가 초과 비용을 냈는지 살펴보세요. 둘이 다르다면 예외 승인부터 함께 해 보세요.',
    signal:'결정은 이미 났는데 확인 서명만 부탁받을 때',talk:'일정은 맞춰 보고 싶어요. 추가 비용까지 확인하고 오늘 안에 답할게요.'},
};
const alliance:Record<string,Pair>={
  bi:{question:'두 회사가 같은 실적을 준비하고 있지는 않나요?',intro:'대표님과 상대 회사가 비슷한 강점을 앞세우면 공통으로 잘하는 일 옆에 빈 업무가 남을 수 있습니다.',
    test:'제출 서류 목록에 작성자와 제출자를 한 명씩 표시하세요. 둘 다 준비한 자료보다 어느 쪽도 맡지 않은 확인서 한 장을 먼저 찾을 수 있어요.',
    signal:'마감 전에 서로 상대가 접수했을 거라 생각할 때',talk:'공동으로 확인할 문서와 최종 제출할 담당자를 따로 정해 둘까요?'},
  in:{question:'상대 회사의 실적이 우리 몫에도 인정될까요?',intro:'상대의 경험을 빌려 기회를 여는 관계로 읽습니다. 참가 자격과 각자 인정받는 실적은 서로 다른 문제예요.',
    test:'공고의 실적 인정 기준과 실제 분담 범위를 나란히 적으세요. 공동수급 방식에 따라 달라지는 부분은 공식 답변을 받아 두세요.',
    signal:'협정서에 적힌 분담과 현장에서 하는 일이 달라질 때',talk:'우리 회사 수행분을 입증할 서류를 준공 전부터 어떻게 나누어 남길까요?'},
  jae:{question:'대표님이 따낸 조건을 상대 회사가 감당할 수 있을까요?',intro:'대표님이 규모와 단가를 정할 때 상대 회사의 인력 투입 조건을 같이 봐야 하는 조합입니다.',
    test:'분담표에 인력이 가장 많이 필요한 일주일을 표시하세요. 두 현장에 같은 장비를 약속했다면 대체 비용을 누가 부담할지도 같이 적으세요.',
    signal:'견적은 확정됐는데 투입 명단은 계속 바뀔 때',talk:'현장별 투입 가능일과 대체 장비 비용을 먼저 맞춰 보시죠.'},
  sik:{question:'우리가 준비한 설계 변경 자료가 정산에도 남을까요?',intro:'대표님이 먼저 만든 자료나 기술이 상대 회사의 결과에 보태지는 관계입니다. 승인 전의 준비에도 시간이 들어갑니다.',
    test:'마지막으로 도면을 바꾼 요청부터 승인까지 메일과 작업일지를 대조해 보세요. 요청 근거와 비용 승인 근거가 모두 있는지 확인하세요.',
    signal:'구두 요청이 늘어도 변경 내역에는 원래 수량만 남을 때',talk:'변경 요청과 비용 반영 여부를 회의록에 각각 남겨 주실 수 있을까요?'},
  gwan:{question:'상대 회사의 검사 기준이 추가되면 누가 비용을 낼까요?',intro:'상대의 기준이 대표님 쪽에 새로운 책임으로 돌아올 수 있습니다. 품질을 확인하는 절차와 추가 작업 지시를 구분해 보세요.',
    test:'공고와 협정서에서 재검사 조건을 먼저 찾으세요. 새로 요청받은 시험이 기존 항목에 드는지 확인한 뒤 비용과 일정을 협의하세요.',
    signal:'새 검사 요청에 회신하기도 전에 납기부터 확정될 때',talk:'기존 항목과 달라진 부분을 표시해서 비용과 납기를 함께 검토해 주시겠어요?'},
};
const themes:Record<Star,string>={
  비견:'스스로 정할 범위',겁재:'나누어 부담할 비용',식신:'다시 낼 수 있는 품질',상관:'새롭게 바꿀 절차',편재:'새로 들어온 거래',
  정재:'받기로 한 잔금',편관:'예상 밖의 책임',정관:'계약에 적은 약속',편인:'예외를 처리할 방법',정인:'다음 담당자에게 건넬 기록',
};
const years:Record<Star,string>={
  비견:'각자 단독으로 답해도 되는 금액을 적고 두 기준이 다르면 낮은 쪽부터 시험해 보세요.',
  겁재:'수익을 배분하기 전에 취소 비용이 생겼을 때의 부담 순서도 정해 보세요.',
  식신:'두 번째 납품까지 같은 품질을 낼 수 있는지 확인한 뒤 물량을 다시 의논하세요.',
  상관:'기존 작업을 바꾸기 전, 추가 견적을 내야 하는 변경의 범위를 표시하세요.',
  편재:'새 고객 때문에 기존 납기를 옮겨야 한다면 누구에게 먼저 연락할지 정하세요.',
  정재:'입금일과 각자의 지급일 사이에 필요한 금액을 현금으로 누가 마련할지 비교하세요.',
  편관:'긴급 요청을 받아도 중단할 수 있는 조건을 한 줄씩 써 보세요.',
  정관:'계약상 최종 서명자와 현장 승인자가 다를 때 확인 순서를 정하세요.',
  편인:'기존 기준으로 답하기 어려웠던 예외 한 건을 골라 처리비를 다시 계산하세요.',
  정인:'다음 담당자가 같은 결정을 내릴 수 있게 남겨야 할 증빙을 대조하세요.',
};
const labels={bi:'비겁',in:'인성',sik:'식상',jae:'재성',gwan:'관성'};
const work=['새 고객 찾기','제안과 시연','일정과 자금 관리','검수와 계약','조사와 기획'];

export function agreement(a:Chart,b:Chart,company:boolean){
  const r=relation(a.dayMasterEl,b.dayMasterEl);
  return {...(company?alliance:partner)[r],group:labels[r]};
}
export function agreementOpening(a:Chart,b:Chart,company:boolean,score:number){
  const x=agreement(a,b,company);
  const left=ILGAN[a.dGan].slug,right=ILGAN[b.dGan].slug;
  const unit=company?'상대 회사 설립일':'동업 상대의 생일';
  return '<div class="cverdict"><div class="cvs"><div class="cnm">대표님</div><div class="cpl" style="color:#183553;background:transparent">'+pil(a.dGan,a.dZhi)+'</div></div>'+
    '<div class="cvscore"><div class="n cvring">'+ringSvg(score,'#194466',84)+'</div><div class="g2">'+x.group+'</div></div>'+
    '<div class="cvs"><div class="cnm">'+(company?'상대 회사':'동업 상대')+'</div><div class="cpl" style="color:#183553;background:transparent">'+pil(b.dGan,b.dZhi)+'</div></div></div>'+
    '<h3>'+x.question+'</h3><p>대표님의 '+left+' 일간에서 '+unit+'의 '+right+' 일간을 보면 '+stemStar(a.dGan,b.dGan)+'입니다. '+x.intro+'</p>'+
    '<p class="twinnote">점수는 두 날짜의 일간 관계와 상대 일주, 기준 연도의 대표님 세운을 반영한 참고 지표입니다. 실제 계약 성사나 협업의 성공 확률을 뜻하지 않습니다.</p>';
}
const short=(v:string)=>Number(v.slice(5,7))+'월 '+Number(v.slice(8,10))+'일';
export function agreementDetail(a:Chart,b:Chart,company:boolean,year:number,from:string,score:(s:Seun)=>number){
  const x=agreement(a,b,company);
  const other=company?'상대 회사':'동업 상대';
  const right=company?'설립일':'상대 일간';
  const aJob=work[a.dayMasterEl],bJob=work[b.dayMasterEl];
  const title='대표님과 '+other+'의 오행';
  const chart=radarSvg(EL.map(e=>e),[{values:a.dist,color:'#142f51',name:'대표님'},{values:b.dist,color:'#ac4518',name:other}],Math.max(3,...a.dist,...b.dist),{labelColors:EL_HEX,title});
  const rows=EL.map((e,i)=>'<div class="axrow"><div class="axmid"><div class="axlb">'+e+'<span>'+work[i]+'</span></div></div><div class="axsc">'+a.dist[i]+'<em> : '+b.dist[i]+'</em></div></div>').join('');
  const missing=a.dist.flatMap((n,i)=>!n&&!b.dist[i]?[work[i]]:[]);
  const role=aJob===bJob?'두 일간에서 함께 읽는 일은 ‘'+aJob+'’입니다. 한쪽에서 초안을 내고 다른 쪽에서 빠진 조건을 찾은 뒤 다음 거래에서는 순서를 바꿔 보세요.':
    '일간의 오행에 빗대면 대표님은 ‘'+aJob+'’, '+other+josa(other,'은')+' ‘'+bJob+'’부터 맡아 볼 수 있어요. 전에 맡았던 일의 소요 시간과 재작업 횟수도 함께 비교하세요.';
  const annual=Array.from({length:3},(_,i)=>{
    const s=seunOf(a,year+i);
    const mine=stemStar(a.dGan,s.gan),theirs=stemStar(b.dGan,s.gan);
    return {label:s.year+'년',v:score(s),mine,theirs};
  });
  const months=decisionMonths(a,from).slice(0,6);
  const theirs=decisionMonths(b,from);
  const tasks=['이번 주문에서 허락 없이 바꿀 수 있는 것은 무엇인가요?','견적에 빠진 수고 한 가지를 골라 얼마로 적을지 의논해 보세요.','검수가 지연돼도 먼저 지급할 항목이 있나요?','처음 정한 납기를 옮기려면 누구의 동의가 필요한가요?','담당자가 바뀌어도 인정받을 기록을 하나 골라 보세요.','다음 거래에서 바꾸고 싶은 조건을 각자 적어 비교해 보세요.'];
  const terms=months.map((m,i)=>{
    const key=theirs[i].star;
    const focus=m.star===key?'두 쪽 모두 ‘'+themes[key]+'’에 관심이 모일 때입니다. '+tasks[i]:
      '대표님은 ‘'+themes[m.star]+'’, 상대는 ‘'+themes[key]+'’에 무게를 둔다고 읽습니다. '+tasks[i];
    return '<p><b>'+m.from.slice(0,4)+'년 '+short(m.from)+' '+m.term+' · '+m.name+'월</b><br>대표님 '+m.star+' · '+right+' '+key+'<br>'+focus+'</p>';
  });
  const checklist=company?[
    '공고에 허용된 공동수급 방식과 구성원별 자격을 확인했습니까?',
    '실제 수행분을 남길 증빙과 각 회사의 보관 책임자는 누구입니까?',
    '추가 공사나 재검사 요청을 승인할 사람은 누구입니까?',
    '기성 대금이 늦을 때 선투입비를 어떻게 기록합니까?',
    '하자 접수와 보수 내역은 어느 쪽에서 모읍니까?',
  ]:[
    '돈을 낸 몫과 직접 일한 보수를 각각 어떻게 정합니까?',
    '공동 명의의 새 비용을 혼자 승인할 수 있는 한도는 얼마입니까?',
    '거래처에서 덜 받은 돈은 어느 시점에 나눕니까?',
    '둘의 의견이 끝내 다를 때 누가 어떤 자료로 다시 검토합니까?',
    '한 사람이 나가면 고객 응대와 남은 비용을 어떻게 넘깁니까?',
  ];
  return '<h3>'+(company?'회신 전에 나눠 적을 일':'이번 거래에서 시험할 역할')+'</h3><p>'+x.test+'</p><p>'+x.signal+' 꺼내 볼 말입니다.</p><p>“'+x.talk+'”</p>'+
    (company?'<p>'+PARTNER_EXCERPT+'</p>':'')+
    '<h3>'+title+'</h3><p>'+role+'</p><p>겉에 드러난 글자 수입니다. 대표님은 '+(a.hGan==null?'시각을 빼고 여섯':'시각을 포함해 여덟')+' 글자, '+other+josa(other,'은')+' 여섯 글자입니다.</p>'+
    chart+'<div class="axiscard">'+rows+'</div>'+
    (missing.length?'<p>양쪽에서 함께 비어 있는 오행을 일로 옮기면 ‘'+missing.join('’, ‘')+'’입니다. 실제로도 서로 상대가 해 줄 거라고 생각한 일이 있는지 확인해 보세요.</p>':'')+
    '<h3>'+year+'년부터 3년간 함께 볼 일</h3>'+
    barsSvg(annual.map(({label,v})=>({label,v,color:'#194466'})),100,{title:'대표님 세운을 반영한 궁합 지수'})+
    annual.map(r=>'<p><b>'+r.label+' · '+r.v+'점</b><br>대표님 '+r.mine+' · '+right+' '+r.theirs+'<br>'+years[r.theirs]+'</p>').join('')+
    '<h3>지금부터 여섯 절기월 동안 맞춰 볼 조건</h3><p>위의 연도 선택과 별도로 조회일이 속한 절기월부터 봅니다. 매달 첫 날짜는 절기가 시작되는 날이며, 양쪽 일간에서 그달의 천간을 읽었습니다.</p>'+
    terms.join('')+'<h3>'+(company?'협정서':'동업 계약서')+'를 쓰기 전 다섯 가지 질문</h3>'+checklist.map((s,i)=>'<p>'+(i+1)+'. '+s+'</p>').join('');
}
