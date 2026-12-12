import { KOREA, type Birthplace } from './manse-core';

// 시청 부근의 경도(도). 주소를 묻지 않고 분 단위의 지역 평균시를 구한다.
export const KOREAN_CITIES = {
  서울: 126.98, 인천: 126.71, 수원: 127.03, 성남: 127.13, 안양: 126.96, 안산: 126.83,
  용인: 127.18, 부천: 126.77, 고양: 126.83, 파주: 126.78, 의정부: 127.03, 평택: 127.11,
  화성: 126.83, 남양주: 127.22, 김포: 126.72, 광명: 126.86, 이천: 127.44,
  춘천: 127.73, 원주: 127.92, 강릉: 128.88, 속초: 128.59,
  대전: 127.38, 세종: 127.29, 청주: 127.49, 충주: 127.93, 천안: 127.11, 아산: 127.00,
  광주광역시: 126.85, 전주: 127.15, 군산: 126.74, 익산: 126.96, 목포: 126.39, 여수: 127.66, 순천: 127.49,
  부산: 129.08, 대구: 128.60, 울산: 129.31, 창원: 128.68, 진주: 128.11, 김해: 128.89,
  포항: 129.34, 경주: 129.22, 안동: 128.73, 구미: 128.34, 제주: 126.53, 서귀포: 126.56,
} as const;
export type KoreaCity = keyof typeof KOREAN_CITIES;
export function koreaCity(value: unknown): KoreaCity | undefined {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(KOREAN_CITIES, value) ? value as KoreaCity : undefined;
}
export function birthPlace(city?: string): Birthplace {
  const key = koreaCity(city);
  return key ? { lng: KOREAN_CITIES[key], tz: KOREA.tz, label: key } : KOREA;
}
