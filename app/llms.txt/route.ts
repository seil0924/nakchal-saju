import { getAllColumns } from '@/lib/column';
import { CLIENTS } from '@/lib/clients';
import { TYCOONS } from '@/lib/tycoon';
import { PAINS } from '@/lib/pains';
import { GUIDES, REGIONS, INDUSTRIES } from '@/lib/seo-landings';
import { CONCEPTS } from '@/lib/seo-concepts';
import { GLOSSARY } from '@/lib/glossary';
import { BRAND } from '@/lib/brand';

// 공개된 공유 데이터에서 생성한다. 예약 글·초안은 포함하지 않는다.
export const dynamic = 'force-dynamic';
export function GET() {
  return new Response(`# 낙찰사주 (nakchal-saju)

> ${BRAND.description}

## 공식 서비스와 채널
- 서비스명: ${BRAND.name}
- 공식 홈페이지: ${BRAND.url}/
- 서비스 소개·운영 정보: ${BRAND.url}/about
- 공식 네이버 블로그: ${BRAND.blog}
- 홈페이지에서는 무료 결과 확인과 리포트 구매·다시 보기를 제공하며, 블로그에서는 이용 안내와 칼럼을 발행한다.

## 2027년 신년운세
- 2027년 정미년 무료 신년운세와 열두 달 일간별 운세: ${BRAND.url}/fortune/2027
- 병오년에서 정미년으로 바뀌는 열 가지 일간의 사업 이야기: ${BRAND.url}/column/2027-jeongminyeon-saeopun
- 원국을 더한 2027년 개인 신년 사업운 보고서의 범위와 요금: ${BRAND.url}/product/newyear

## 무엇을 제공하나
- 무료 사주 풀이에서 사업운·금전운·계약운·동업운, 오행 분포와 연도별 주제를 확인합니다. 성별을 선택하면 개인 대운도 볼 수 있습니다.
- 오늘의 투찰 택일: 대표 일간과 오늘 일진의 상성으로 오늘이 넣기 편한 날인지, 앞으로 30일 길일과 시진
- 후보 날짜 비교: 대표가 직접 고른 날짜 2~3개를 건제십이신, 일간 상성, 일지 충 세 조건으로 순위를 매김
- 대표 사주는 사업운·금전운·계약운·동업운과 닮은 사업가, 3년의 흐름을 여덟 장에 담습니다. 성별 선택 시 개인 대운도 제공합니다.
- 회사 사주와 회사 대운: 법인 설립일 기준 명식, 10년 대운과 연도별 세운
- 발주처 사주: 대표 사주와 공공 발주처 ${CLIENTS.length}곳 설립일의 상성
- 협정·궁합 사주: 공동도급 상대, 동업자와의 궁합
- 사업운 캘린더: 앞으로 한 달 움직일 날과 조심할 날(.ics 내보내기)
- 사무실 자리: 이전 방위와 거리
- 택일: 개업일, 법인설립일, 계약일, 사무실이전, 입찰일 다섯 가지의 앞으로 90일과 2027년 열두 달 표(공휴일·대체공휴일 표시)
- 착공 고사 축문 만들기: 날짜 줄을 한국 시간 합삭 기준 음력으로 채움
- 나는 어떤 유형의 대표일까: 생년월일로 대표 신호 다섯 개와 다섯 갈래 대표 유형(무료)

## 계산 방법
- 절기를 태양황경으로 직접 계산하고 진태양시, 서머타임, 야자시를 보정한다. 고정 만세력표를 쓰지 않는다.
- 음력은 한국 시간(UTC+9) 합삭으로 계산한다. 중국 시간 기준 음력과 하루씩 다른 달(약 3%)을 바로잡는다.
- 공휴일은 2027년부터 새로 생기는 노동절과 제헌절, 대체공휴일 규칙까지 계산한다.

## 주요 페이지
- 홈: https://nakchalsaju.com/
- 무료로 사주 보기: https://nakchalsaju.com/reading
- 택일(다섯 가지): https://nakchalsaju.com/taekil
- 2027년 계약일 열두 달 표: https://nakchalsaju.com/taekil/%EA%B3%84%EC%95%BD%EC%9D%BC/2027
- 나는 대표가 될 사주일까: https://nakchalsaju.com/sajang
- 회사 사주: https://nakchalsaju.com/hoesa
- 발주처 사주: https://nakchalsaju.com/balju
- 사무실 자리: https://nakchalsaju.com/jari
- 착공 고사 축문: https://nakchalsaju.com/gosa
- 나와 닮은 세계적 CEO ${TYCOONS.length}인: https://nakchalsaju.com/ceo
- 이용안내·요금: https://nakchalsaju.com/pricing
- 자주 묻는 질문: https://nakchalsaju.com/faq
- 계산 방법: https://nakchalsaju.com/method
- 샘플 리포트: https://nakchalsaju.com/samples

## 콘텐츠
- 사주 칼럼 ${getAllColumns().length}편: https://nakchalsaju.com/column
- 칼럼별 발행일·출처·주요 질문과 답변: https://nakchalsaju.com/llms-full.txt
- 최근 칼럼 원문 RSS: https://nakchalsaju.com/rss.xml
- 입찰 대표 고민 ${PAINS.length}가지: https://nakchalsaju.com/why
- 입찰 사주 가이드 ${GUIDES.length}편: https://nakchalsaju.com/guide/%EC%9E%85%EC%B0%B0-%EC%82%AC%EC%A3%BC
- 명리 개념 ${CONCEPTS.length}개: https://nakchalsaju.com/saju/%EA%B0%91%EB%AA%A9-%EC%9D%BC%EA%B0%84
- 지역별 입찰 ${REGIONS.length}개 시·도: https://nakchalsaju.com/region/%EC%84%9C%EC%9A%B8
- 업종별 입찰 ${INDUSTRIES.length}개: https://nakchalsaju.com/industry/%EC%A0%84%EA%B8%B0%EA%B3%B5%EC%82%AC
- 입찰·명리 용어사전 ${GLOSSARY.length}개: https://nakchalsaju.com/glossary
- 콘텐츠 요약·FAQ와 원문 링크: https://nakchalsaju.com/llms-full.txt

## 영어·중국어
- BaZi calculator: https://nakchalsaju.com/en/bazi
- Auspicious date picker: https://nakchalsaju.com/en/date-picker
- 八字排盤: https://nakchalsaju.com/zh/bazi

## 고지
사주명리 이론에 기반한 참고 정보입니다. 미래를 예측하거나 낙찰 같은 특정 결과를 보장하지 않으며, 실제 투찰금액 산정의 근거로 사용할 수 없습니다. 최종 판단은 대표님이 합니다.
`, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate' } });
}
