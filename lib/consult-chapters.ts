import type {OwnerConcern} from './owner-concern';

// 같은 질문·같은 소제목을 화면과 PDF에 같은 순서로 싣는다.
// 첫 두 문단은 이어서 읽는다. 계약은 비교, 체결·수금 월, 다음 해까지 이어진다.
const changes:Record<Exclude<OwnerConcern,'contracts'>, string>={
  income:'주문이 느는 달과 대금이 돌아오는 달',
  continue:'책임이 커질 때와 내 솜씨를 살릴 때',
  trust:'각자 결정할 일과 함께 나눌 몫',
  expand:'일감이 늘 때와 감당할 수 있을 때',
  relief:'책임이 겹칠 때와 도움을 받을 때',
  start:'경험을 알아줄 인연과 첫 제안의 시기',
};
export function consultChapters(id:OwnerConcern,lines:string[]) {
  const groups:[number,string][]=id==='contracts'?
    [[0,''],[2,'지난해와 올해, 무엇이 달라졌을까요?'],[4,'서명과 입금은 따로 봅니다'],[7,'내년으로 이어지는 인연']]:
    [[0,''],[2,changes[id]],[lines.length-2,'대표님의 일에 대입해 보면']];
  return groups.map(([start,title],i)=>({title,paragraphs:lines.slice(start,groups[i+1]?.[0])})).filter(g=>g.paragraphs.length);
}
