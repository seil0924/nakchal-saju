import { NextResponse } from 'next/server';
import { chartFromBirth } from '@/lib/engine';
import { judgeSajang } from '@/lib/sajang';
import { readPartnership } from '@/lib/partnership-reading';
import { monthNow, yearReading } from '@/lib/saeun-ilgan';
import { kstYmd } from '@/lib/kst';
import { businessBirthError, isBusinessTopic, type BusinessSheet } from '@/lib/business-reading';
import { businessYearAnswer } from '@/lib/business-year-calendar';

export async function POST(req: Request) {
  try {
    const { birth, cal, leap, topic } = await req.json();
    const asOf = kstYmd();
    if (!isBusinessTopic(topic) || !['solar', 'lunar'].includes(cal) || typeof leap !== 'boolean'
      || businessBirthError({ birth, cal, leap }, asOf)) {
      return NextResponse.json({ error: '입력한 생년월일과 달력을 확인해 주세요.' }, { status: 400 });
    }
    const chart = chartFromBirth(birth, null, cal, cal === 'lunar' && leap);
    const boss = judgeSajang(chart);
    let summary:Pick<BusinessSheet,'annual'|'answer'>;
    if(topic==='annual'){
      summary=businessYearAnswer(chart,asOf);
    }else{
      const year = yearReading(chart.dGan, Number(asOf.slice(0, 4)));
      const month = topic === 'schedule' ? monthNow(chart.dGan, asOf) : null;
      summary={annual:year.head,answer:month ? `${month.cur.from}부터 ${month.cur.to}까지는 ‘${month.cur.head}’로 풀이합니다. 계약 후보일을 정할 때 서류 검토와 상대방 회신에 필요한 시간도 함께 잡아 보세요.` : year.body};
    }
    const sheet: BusinessSheet = { asOf, topic, name: boss.type.name, nature: boss.type.one,
      strong: boss.type.strong[0], watch: boss.type.watch[0], ...summary,
      ...(topic === 'partner' ? readPartnership(boss) : {}) };
    return NextResponse.json(sheet, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: '풀이를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 400 });
  }
}
