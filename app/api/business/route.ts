import { NextResponse } from 'next/server';
import { chartFromBirth } from '@/lib/engine';
import { judgeSajang, type Group } from '@/lib/sajang';
import { monthNow, yearReading } from '@/lib/saeun-ilgan';
import { kstYmd } from '@/lib/kst';
import { businessBirthError, isBusinessTopic, type BusinessSheet } from '@/lib/business-reading';

const partnership: Record<Group, string> = {
  bi: '먼저 현장을 돌며 공종별 역할을 제안하는 쪽에 강점이 있습니다. 회의가 끝날 때 누가 결정하고 누가 실행할지 상대와 함께 적어 보세요.',
  sik: '현장 기술을 설명하고 작업 순서를 짜는 역할이 잘 맞습니다. 견적과 일정까지 혼자 떠안기 전에 상대가 맡을 부분을 정해 보세요.',
  jae: '견적을 비교하고 비용 분담을 협의하는 자리에 강점이 있습니다. 두 회사가 생각한 작업 범위도 같은지 도면을 놓고 확인해 보세요.',
  gwan: '공정별 책임자와 마감 일정을 맞추는 역할이 잘 맞습니다. 현장에서 변경이 생기면 누구에게 먼저 알릴지도 함께 정해 보세요.',
  in: '공고와 협정서의 조건을 꼼꼼히 살피는 역할에 강점이 있습니다. 검토가 길어질 땐 꼭 합의할 항목부터 상대에게 건네 보세요.',
};

export async function POST(req: Request) {
  try {
    const { birth, cal, leap, topic } = await req.json();
    const asOf = kstYmd();
    if (!isBusinessTopic(topic) || !['solar', 'lunar'].includes(cal) || typeof leap !== 'boolean'
      || businessBirthError({ birth, cal, leap }, asOf)) {
      return NextResponse.json({ error: '입력한 생년월일과 달력을 확인해 주세요.' }, { status: 400 });
    }
    const chart = chartFromBirth(birth, null, cal, cal === 'lunar' && leap);
    const boss = judgeSajang(chart).type;
    const year = yearReading(chart.dGan, Number(asOf.slice(0, 4)));
    let answer = year.body;
    if (topic === 'partner') answer = partnership[boss.group];
    if (topic === 'schedule') {
      const month = monthNow(chart.dGan, asOf);
      answer = month ? `${month.cur.from}부터 ${month.cur.to}까지는 ‘${month.cur.head}’로 풀이합니다. 계약 후보일을 정할 때 서류 검토와 상대방 회신에 필요한 시간도 함께 잡아 보세요.` : year.body;
    }
    const sheet: BusinessSheet = { asOf, topic, name: boss.name, nature: boss.one,
      strong: boss.strong[0], watch: boss.watch[0], annual: year.head, answer };
    return NextResponse.json(sheet, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: '풀이를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 400 });
  }
}
