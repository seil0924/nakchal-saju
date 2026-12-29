import 'server-only';
import type { Place } from './lucky-places';
import {fields} from './lucky-personal';
export type Terrain='walk'|'open'|'temple'|'quiet'|'water'|'coast'|'stairs';
type Story={scene:string;terrain:Terrain;background:string;onsite:string;source?:string};

// 장소를 특정하는 방문 지점과 출처 URL은 열람권 확인 후에만 보낸다.
export const stories:Record<string,Story>={
  '경복궁':{
    scene:'궁궐의 너른 마당', terrain:'open',
    background:'옛 궁궐의 큰 행사 때는 마당에 세운 돌이 각자 설 자리를 알려 주었어요. 사람이 많아도 자기 자리를 찾도록 빈 공간에 질서를 둔 거예요.',
    onsite:'마당 가장자리에서 돌이 늘어선 줄을 따라 눈길을 옮겨 보세요. 요즘 혼자 도맡은 일 중 다른 사람과 나눌 수 있는 일을 하나 골라 보세요.',
    source:'https://royal.khs.go.kr/ROYAL/contents/R404000000.do?page=3&schGroupCode=gbg',
  },
  '창덕궁':{
    scene:'지형을 따라 이어지는 숲길', terrain:'walk',
    background:'이 궁궐의 정원은 낮은 산의 굴곡을 그대로 살려 만들었어요. 나무와 건물이 서로 자리를 내어 주는 모습이 남아 있어요.',
    onsite:'전각과 나무 사이로 길이 굽는 곳에서 잠시 걸음을 늦춰 보세요. 좋아하는 사람의 속도에 맞춰 기다려 줄 일은 무엇인가요? 후원은 별도 관람 조건을 확인하세요.',
    source:'https://royal.khs.go.kr/ROYAL/contents/R404000000.do?page=7&schGroupCode=cdg',
  },
  '봉은사':{
    scene:'나무와 석불이 함께 있는 뜰', terrain:'temple',
    background:'조선 시대에 선종의 중심 사찰을 맡았던 곳이에요. 지금은 빌딩 사이에서 숲길을 걷다가 커다란 석불 앞에 서게 돼요.',
    onsite:'움직이는 나뭇잎과 가만히 있는 석불을 번갈아 바라보세요. 내 힘으로 바꿀 수 있는 일과 오늘은 놓아도 될 일을 나눠 보세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0024921',
  },
  '조계사':{
    scene:'서로 다른 두 나무가 있는 뜰', terrain:'temple',
    background:'오래된 절 마당을 지키는 두 나무는 잎 모양도 줄기 빛깔도 달라요. 그중 흰 껍질이 돋보이는 소나무는 천연기념물로 보호받고 있어요.',
    onsite:'나무 두 그루가 만든 그늘을 각각 살펴보세요. 나와 다르지만 곁을 지켜 준 사람에게 무슨 말을 건네고 싶나요?',
    source:'https://korean.visitseoul.net/palace/%EC%9D%B8%EC%82%AC%EB%8F%99-%EC%9A%B4%ED%98%84%EA%B6%81-%EC%BD%94%EC%8A%A4/KON000653',
  },
  '강릉 선교장':{
    scene:'고택과 연못이 마주한 자리', terrain:'walk',
    background:'이 옛집에는 조선 후기에 다시 지은 정자가 있어요. 손님을 맞는 뜰 가까이에 물을 담아 두는 연못을 두었지요.',
    onsite:'뜰에서 연못 쪽으로 시선을 옮기며 기꺼이 쓸 돈과 꼭 남겨 둘 돈을 하나씩 떠올려 보세요. 관람 가능한 구역에서만 둘러보세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0001103',
  },
  '오대산 월정사':{
    scene:'곧은 나무가 잇따르는 숲길', terrain:'temple',
    background:'숲길 끝에는 고려 때 세운 여러 층의 돌탑이 있어요. 한 그루씩 이어지는 나무와 한 층씩 쌓인 돌을 같은 길에서 만날 수 있어요.',
    onsite:'나무 사이를 천천히 걷다 탑 앞에서 아래층부터 올려다보세요. 내가 이미 해낸 공부를 세 가지 떠올린 뒤 오늘 복습할 한 가지만 골라요.',
    source:'https://encykorea.aks.ac.kr/Article/E0041063',
  },
  '도담삼봉':{
    scene:'강물 위로 솟은 바위들', terrain:'water',
    background:'조선 건국에 참여한 한 학자가 자신의 호와도 인연이 깊었다고 전해지는 풍경이에요. 서로 다른 높이의 바위가 하나의 물길 안에 서 있어요.',
    onsite:'전망 자리에서 봉우리 사이의 간격을 살펴보세요. 누군가와 가까워지려는 마음과 서로에게 필요한 거리를 함께 생각해 보세요.',
    source:'https://access.visitkorea.or.kr/cos/detail.do?cotId=b4e002cc-a629-4639-8d63-459a121fefbe',
  },
  '의림지':{
    scene:'소나무가 감싼 저수지', terrain:'water',
    background:'오래전부터 농사를 위해 물을 모아 두던 곳이에요. 물이 넉넉할 때 담아 두었다가 논에 꼭 필요한 때에 쓸 수 있게 했어요.',
    onsite:'물가 산책로에서 소나무와 수면이 함께 보이는 곳을 찾아보세요. 목돈이 꼭 필요했던 때를 떠올리고 다음에는 무엇을 미리 준비할지 정해 보세요.',
    source:'https://access.visitkorea.or.kr/ms/detail.do?cotId=d5a0f1b7-0544-431d-83a0-0f13080cc1e1',
  },
  '탄금대':{
    scene:'강을 굽어보는 언덕', terrain:'walk',
    background:'옛 악사가 가야금을 탔다고 전해지는 강가예요. 연주 이야기가 언덕 이름에도 남아 있어요.',
    onsite:'강물이 잘 보이는 산책로에서 눈앞을 흐르는 물과 주위 소리에 차례로 집중해 보세요. 생각이 다시 몰려오면 들리는 소리 하나로 돌아오세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0058228',
  },
  '수덕사':{
    scene:'나무 기둥이 지붕을 받치는 산사', terrain:'temple',
    background:'보수 중 발견된 글 덕분에 고려 때 지은 해를 확인할 수 있는 목조 전각이에요. 기둥과 그 위에 맞물린 나무가 긴 세월 지붕을 받쳐 왔어요.',
    onsite:'마당에서 처마를 올려다본 뒤 그 아래 기둥으로 눈길을 내려 보세요. 눈에 잘 띄지 않아도 내 일을 지탱해 온 습관을 하나 찾아보세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0031276',
  },
  '궁남지':{
    scene:'연못 한가운데로 이어지는 다리', terrain:'water',
    background:'백제의 왕이 궁궐 남쪽에 연못을 파고 버드나무를 심었다는 기록과 연결되는 곳이에요. 지금은 물가에서 정자까지 다리가 이어져요.',
    onsite:'다리를 건너기 전에 정자 쪽을 보고, 건넌 뒤에는 출발한 쪽을 돌아보세요. 먼저 안부를 묻기 어려웠던 상대의 입장도 한 번 떠올려 보세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0006773',
  },
  '공산성':{
    scene:'강과 마을이 함께 보이는 성곽', terrain:'walk',
    background:'백제가 도읍을 옮겨 왕성으로 쓰던 산성이에요. 높은 곳에서 성 안과 강 건너의 움직임을 함께 살필 수 있는 자리예요.',
    onsite:'지정된 전망 지점에서 가까운 지붕과 먼 강을 차례로 보세요. 당장 바쁜 일과 오래 이어 가고 싶은 일이 같은 방향인지 생각해 보세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0004450',
  },
  '정림사지':{
    scene:'돌탑을 둘러싼 넓은 옛 절터', terrain:'open',
    background:'백제의 장인들은 나무로 짜던 탑의 형태를 돌로 옮겼어요. 건물이 사라진 뒤에도 탑에는 옛 건축의 선이 남아 있어요.',
    onsite:'탑에서 몇 걸음 물러나 빈 절터까지 시야에 담아 보세요. 생활을 단순하게 줄여도 꼭 남기고 싶은 즐거움 하나를 정해 보세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0024447',
  },
  '용미리 마애이불입상':{
    scene:'두 형상이 새겨진 큰 바위', terrain:'temple',
    background:'하나의 자연 암벽에 나란히 새긴 불상은 머리에 얹은 갓의 모양부터 달라요. 같은 바탕 위에서도 각자의 모습이 또렷해요.',
    onsite:'두 얼굴을 번갈아 바라보며 내가 당연하다고 여겼지만 상대에게는 다를 수 있는 한 가지를 떠올려 보세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0059609',
  },
  '강화 정수사':{
    scene:'꽃무늬 나무 문과 산사의 빛', terrain:'temple',
    background:'1957년 법당을 보수하다가 오래된 기록을 찾았어요. 거기에는 세종 때인 1423년에 이 법당을 다시 지었다는 이야기가 남아 있지요. 가운데 문을 보세요. 꽃병에서 줄기가 뻗어 꽃으로 피어나는 모습을 나무에 새겨 놓았어요.',
    onsite:'마니산 숲에서 절집으로 들어오면, 예배하는 분들의 길을 비켜 서서 가운데 문을 가만히 바라보세요. 꽃병부터 꽃잎까지 눈으로 줄기를 따라가며 생각해 보세요. 요즘 결과가 더뎌도 내가 매일 조금씩 키워 온 것은 무엇인가요?',
    source:'https://encykorea.aks.ac.kr/Article/E0050456',
  },
  '동궁과 월지':{
    scene:'불빛이 물에 비치는 연못', terrain:'water',
    background:'신라 왕실이 경사를 기념하고 귀한 손님과 연회를 열던 곳이에요. 저녁이면 누각의 불빛과 물에 비친 모습이 한 쌍처럼 보여요.',
    onsite:'누각과 그 아래 반영을 차례로 보세요. 같은 날을 함께 보낸 사람이 나와는 어떻게 다르게 기억할지 물어볼 말을 생각해 보세요.',
    source:'https://gyeongju.go.kr/tour/page.do?chaNo=3236&cmd=2&mnu_uid=4798',
  },
  '첨성대':{
    scene:'하늘이 넓게 열리는 돌 건축물', terrain:'open',
    background:'신라 시대에 하늘의 움직임을 살피던 곳으로 알려져 있어요. 농사철을 가늠하는 데에도 하늘의 변화가 중요한 단서였지요.',
    onsite:'돌을 쌓은 선을 따라 천천히 하늘까지 올려다보세요. 새 일을 시작하기 전 무엇을 조금 더 지켜보면 마음이 놓일지 하나만 정해요.',
    source:'https://gyeongju.go.kr/tour/page.do?mnu_uid=4745',
  },
  '황룡사지':{
    scene:'주춧돌이 남은 넓은 절터', terrain:'open',
    background:'신라에 큰 목탑을 세울 때 이웃 나라의 장인도 힘을 보탰어요. 지금은 남은 기초를 따라 사라진 건물의 규모를 짐작해 볼 수 있어요.',
    onsite:'관람로에서 주춧돌 사이의 간격을 눈으로 짚어 보세요. 지금 가진 것 가운데 다시 시작할 때에도 나를 받쳐 줄 것이 무엇인지 생각해 보세요.',
    source:'https://gyeongju.go.kr/tour/page.do?cmd=2&con_uid=181&mnu_uid=4715',
  },
  '선운사':{
    scene:'절집 뒤 붉은 꽃이 피는 숲', terrain:'temple',
    background:'옛사람들이 산불에서 절을 지키려고 불이 잘 붙지 않는 나무를 심었다는 설이 있어요. 꽃이 지는 계절에도 짙은 잎은 자리를 지켜요.',
    onsite:'꽃이 보이는 날엔 꽃을, 다른 날엔 잎이 이어진 모습을 보세요. 특별한 날보다 평범한 날에 내 편이 되어 준 사람을 떠올려 보세요.',
    source:'https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=e9294ac9-7955-43ad-9e2a-4837c8fc8cd9',
  },
  '전동성당':{
    scene:'창 사이로 빛이 드는 벽돌 건물', terrain:'quiet',
    background:'신앙을 지키다 목숨을 잃은 이들을 기리는 터에 세운 성당이에요. 두꺼운 벽 사이로 난 창이 조용히 빛을 들여보내요.',
    onsite:'미사나 기도가 진행 중이면 밖에서 조용히 머무세요. 누군가와 나눈 작은 약속 중 내가 먼저 지킬 것을 떠올려 보세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0049684',
  },
  '소쇄원':{
    scene:'물길을 품은 대숲 정원', terrain:'walk',
    background:'조선의 한 선비가 스승의 유배 뒤 고향에 돌아와 가꾼 정원이에요. 바깥에서 들어오는 물길과 대나무를 그대로 풍경에 들였어요.',
    onsite:'대숲에서 물길이 이어지는 방향을 살펴보세요. 새로 무언가를 사들이기 전에 이미 내 곁에 있는 것 하나를 달리 써 볼 방법을 찾아보세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0013811',
  },
  '무위사':{
    scene:'마당에 선 담백한 목조 전각', terrain:'temple',
    background:'조선 초에 세운 목조 전각과 그 앞의 비어 있는 뜰이 만나는 곳이에요. 화려한 장식보다 처마의 선과 나무의 결이 가까이 들어와요.',
    onsite:'마당 가장자리에서 처마 끝을 따라 시선을 옮겨 보세요. 이번 주 일정에서도 이 뜰처럼 비워 두고 싶은 시간을 정해 보세요.',
    source:'https://encykorea.aks.ac.kr/Article/E0019187',
  },
  '천지연폭포':{
    scene:'상록수 사이로 만나는 물줄기', terrain:'water',
    background:'계곡을 따라 따뜻한 기후에 사는 나무들이 숲을 이뤄요. 이곳에는 천연기념물로 보호하는 나무 자생지도 있어요.',
    onsite:'숲길에서 물소리가 처음 들리는 순간을 알아차려 보세요. 전망 지점에서는 머릿속 걱정 대신 물이 떨어지는 소리에 잠시 귀를 기울여요.',
    source:'https://www.visitjeju.net/kr/detail/view?contentsid=CONT_000000000500618&menuId=DOM_000001',
  },
  '산방산':{
    scene:'멀리서 윤곽이 드러나는 바위산', terrain:'open',
    background:'화산 활동으로 만들어진 둥근 산이에요. 산 아래에서 거리를 두고 봐야 종처럼 솟은 모양이 한눈에 들어와요.',
    onsite:'정상으로 오르지 말고 아래에서 전체 윤곽을 바라보세요. 가까이 붙들고 있던 걱정을 친구의 이야기라고 생각하면 어떤 말을 건네고 싶나요?',
    source:'https://www.visitjeju.net/kr/themtour/view?contentsid=cnts_200000000012115&menuid=dom_000002000000000221',
  },
  '불국사':{
    scene:'나무 조각과 돌탑이 있는 절', terrain:'temple',
    background:'절집의 높은 현판 뒤에 작은 동물을 새겨 두었어요. 사람들은 무심코 지나치기 쉬운 그 나무 조각에 풍요를 바라는 마음을 담아 왔어요.',
    onsite:'극락전 현판 뒤의 복돼지를 눈으로 찾아본 뒤 두 탑의 다른 모습을 살펴보세요. 이미 곁에 있지만 잊고 있던 내 살림의 여유 한 가지를 떠올려요.',
  },
  '남해 보리암':{
    scene:'바위 사이로 섬과 물길이 보이는 산사', terrain:'temple',
    background:'수행하던 스님과 큰 뜻을 품고 산 아래에서 기원한 이의 이야기가 전해져요. 사람들은 이 산에서 관세음보살에게 마음속 어려움을 털어놓곤 했어요.',
    onsite:'바위와 그 너머 섬 사이 물길이 함께 보이는 관람 자리에 서 보세요. 한 가지는 바위처럼 지키고 한 가지는 물길처럼 바꿀 수 있다면 각각 무엇일까요?',
  },
  '팔공산 갓바위':{
    scene:'산등성이에 앉은 돌부처', terrain:'stairs',
    background:'정성을 들여 한 가지 소원을 빌면 들어준다는 이야기가 전해지는 곳이에요. 시험철이면 가족을 위해 긴 계단을 오르는 이들이 있어요.',
    onsite:'계단을 오르기 전 여러 바람 중 하나를 고르세요. 관봉 석불 앞에서는 다른 사람의 기도를 방해하지 않도록 마음속으로 한 문장만 전해 보세요.',
  },
  '사성암':{
    scene:'절벽과 나란히 선 바위 기도처', terrain:'temple',
    background:'먼 길을 떠난 남편과 그를 기다린 아내의 사연이 바위에 전해 내려와요. 서로의 무사함을 바라는 마음이 오래 남은 자리예요.',
    onsite:'지정된 관람로에서 소원바위를 바라보세요. 기다리는 동안 듣고 싶었던 말 한마디를 오늘 내가 먼저 건넬 수 있을지 생각해 보세요.',
  },
  '약천사':{
    scene:'샘과 나무가 있는 너른 절 마당', terrain:'temple',
    background:'샘물과 약수가 흐르는 연못에서 절 이름이 유래했어요. 한 식구가 매일 마시는 물처럼, 평범해서 지나치기 쉬운 안녕을 떠올리게 해요.',
    onsite:'대적광전 앞마당에서 나무를 바라보며 가족 한 사람의 얼굴을 떠올려 보세요. 그 사람이 요즘 편히 쉬는지 물어보는 것부터 시작해 보세요.',
  },
  '낙산사':{
    scene:'아침빛이 번지는 바닷가 절벽', terrain:'coast',
    background:'절을 세운 스님이 바다를 바라보며 터를 살피고 마음을 가다듬었다는 이야기가 전해져요. 이후 이 바닷가는 관세음보살에게 소원을 비는 기도처가 됐어요.',
    onsite:'의상대에서 먼 수평선을 보고 홍련암 쪽으로 시선을 옮겨 보세요. 멀리 바라는 한 가지가 있다면 그 길에서 오늘 내디딜 가장 작은 걸음은 무엇인가요?',
  },
  '해동용궁사':{
    scene:'바다에서 아침 해를 맞는 절', terrain:'coast',
    background:'파도가 닿는 해안에 자리한 소원 기도처예요. 같은 자리에서 물이 들어왔다 빠지는 모습과 아침이 밝아오는 모습을 볼 수 있어요.',
    onsite:'파도가 보이는 경내의 안전한 자리에서 물이 다가왔다 물러나는 모습을 지켜보세요. 지난달 기쁘게 쓴 돈과 습관처럼 쓴 돈을 하나씩 떠올려요.',
  },
  '향일암':{
    scene:'좁은 돌문 너머로 열리는 바다', terrain:'stairs',
    background:'해를 향한다는 뜻을 이름에 담은 암자예요. 큰 바위 사이를 통과한 뒤 넓은 바다를 마주하도록 길이 이어져요.',
    onsite:'좁은 석문에서는 멈추지 말고 지나세요. 시야가 트인 자리에서 생각보다 좁게 보고 있던 내 선택지가 무엇인지 돌아보세요.',
  },
  '석모도 보문사':{
    scene:'바다를 굽어보는 절벽의 불상', terrain:'stairs',
    background:'돌출된 바위 아래에 사람들의 어려움을 살펴준다는 관음보살을 새겼어요. 서쪽 바다를 바라보며 가족의 평안을 기원해 온 자리예요.',
    onsite:'계단은 천천히 오르세요. 눈썹바위 아래에 이르면 가족 한 사람의 이름을 마음으로 부르고, 그 사람에게 가장 필요한 하루를 그려 보세요.',
  },
  '마이산 탑사':{
    scene:'봉우리 사이에 모인 돌탑', terrain:'temple',
    background:'한 사람이 오랜 세월 돌을 골라 쌓았다는 탑들이 남아 있어요. 작은 돌 하나가 다른 돌을 받치면서 큰 모양을 이루는 곳이에요.',
    onsite:'탑에 돌을 보태거나 만지지 말고 아래쪽의 작은 돌부터 눈으로 따라가 보세요. 지금 바라는 일의 첫 돌이 될 작은 행동 하나를 정해 보세요.',
  },
  '칠장사':{
    scene:'숲길 끝에 놓인 작은 전각과 마당', terrain:'temple',
    background:'과거를 보러 가던 선비가 공양을 올린 뒤 꿈에서 시험에 관한 귀띔을 얻었다는 설화가 전해져요. 시험을 앞둔 사람들이 찾는 데에는 이 이야기가 있어요.',
    onsite:'나한전으로 향하는 길에서 이미 준비한 것을 떠올리고 마당에 이르면 딱 한 번 더 확인할 것을 고르세요. 완벽하게 해내야 한다는 부담은 잠시 내려놓아요.',
  },
  '예천 용문사':{
    scene:'경전을 품은 나무 구조물', terrain:'temple',
    background:'경전을 넣은 나무 책장을 돌리는 일에 독경의 공덕이 깃든다고 여긴 불교 전통이 있어요. 글을 읽기 어려운 이들도 마음을 낼 수 있는 방법이었어요.',
    onsite:'대장전의 관람 가능 여부부터 확인하세요. 윤장대는 임의로 돌리지 말고 나무의 짜임을 눈으로 살피며 매일 반복할 작은 실천을 정해 보세요.',
  },
  '경주 계림':{
    scene:'오래된 나무가 어우러진 숲', terrain:'walk',
    background:'숲에서 닭 울음소리를 따라가다 금빛 상자에 든 아이를 발견했다는 설화가 있어요. 한 아이를 맞이한 이야기가 숲 이름에 남았어요.',
    onsite:'고목 사이에서 가족과 처음 만났던 날의 모습을 떠올려 보세요. 그때 꼭 해 주고 싶던 말 가운데 지금 전해도 좋은 말을 골라 보세요.',
  },
  '통도사':{
    scene:'소나무 길과 바위가 있는 산사', terrain:'temple',
    background:'이 절의 한 암자에는 스님이 바위에 작은 생물이 살 자리를 내주었다는 설화가 전해요. 작은 생명도 지낼 자리를 얻는 이야기예요.',
    onsite:'본사의 소나무 길을 걸으며 내 소원이 들어설 자리를 하루 중 어디에 마련할지 생각해 보세요. 금개구리 설화가 전하는 자장암은 본사와 떨어져 있어요.',
  },
  '인왕산 선바위':{
    scene:'두 사람이 서 있는 듯한 바위', terrain:'walk',
    background:'사람을 닮은 두 바위 앞에서 자녀를 바라며 기도하는 풍습이 전해져요. 누군가의 앞날을 위해 대신 마음을 쓰는 이들이 찾은 자리예요.',
    onsite:'다른 사람의 기도 자리를 피해 두 바위를 나란히 볼 수 있는 곳에 서 보세요. 내가 바라는 모습과 그 사람이 바라는 모습이 어떻게 다른지 생각해 보세요.',
  },
};
export function placeStory(p:Place):Story {
  if(stories[p.name])return stories[p.name];
  const [background,onsite]=fields[p.name];
  const terrain:Terrain=p.prayer?'quiet':p.access===4?'stairs':p.tags.includes('수')?'water':p.tags.includes('목')?'walk':'open';
  return {scene:p.guide.sights[p.tags[0]],terrain,background,onsite};
}
