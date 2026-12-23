import type {purchaseStory} from '@/lib/purchase-story';
import './purchase-story.css';

export default function PersonalQuestions({story}:{story:NonNullable<ReturnType<typeof purchaseStory>>}){
 return <div className="personal-questions" data-personal-questions>
   <b>{story.dayName} 일주인 대표님이 이어서 읽을 세 가지</b>
   <ul role="list">{story.topics.map((topic,i)=><li key={i}><span className="pq-num" aria-hidden="true">{i+1}</span><span className="pq-text">{topic}</span></li>)}</ul>
 </div>;
}
