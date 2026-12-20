import type {DemoPassage} from '@/lib/owner-concern';

export default function SamplePassage({passage}:{passage:DemoPassage}) {
  return <div className="demo-passage">
    <p className="demo-caption">가상 사례 · 양력 1980년 8월 4일 낮 12시생 현직 대표</p>
    <h3>{passage.title}</h3>
    {passage.lines.map((line,i)=><p key={i}>{line}</p>)}
  </div>;
}
