'use client';

import {useId,useRef,useState} from 'react';
import {invitation,sendInvite,type Invitation} from '@/lib/invitation';
import {gaEvent} from '@/lib/ga';
import './invite-share.css';

function ShareIcon(){
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>
  </svg>;
}
type Props={invite?:Invitation;place:'home'|'founder'|'reading'|'report'|'paid'|'finish';compact?:boolean;other?:boolean;save?:()=>void};
const feedback={cancelled:'',shared:'',link:'링크를 복사했어요. 카카오톡이나 문자에 붙여넣으세요.',message:'문구와 링크를 복사했어요. 대화방에 붙여넣으세요.',manual:'아래 내용을 길게 누르거나 선택해 복사하세요.'};
export default function InviteShare({invite,place,compact,other=false,save}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const title=useId();
  const [bare,setBare]=useState(false);
  const [result,setResult]=useState<keyof typeof feedback>('cancelled');
  const [manual,setManual]=useState('');
  const [busy,setBusy]=useState(false);
  const match=invite && 'slug' in invite ? invite:undefined;
  const product=invite && 'product' in invite ? invite.product:undefined;
  const packet=invitation(invite,bare||other);
  const event={place,kind:product?'product':match&&!bare&&!other?'compare':'test'};
  function open(){
    setBare(false);setResult('cancelled');setManual('');
    dialog.current?.showModal();
    gaEvent('invite_open',{place});
  }
  async function send(copy:boolean){
    if(busy)return;
    const url=new URL(packet.path,window.location.origin).href;
    setBusy(true);setManual('');
    const state=await sendInvite({url,title:packet.title,text:packet.text},copy);
    setBusy(false);
    if(state==='manual')setManual(copy?url:packet.text+'\n'+url);
    setResult(state);
    gaEvent('invite_action',{...event,action:state});
    if(state==='shared')dialog.current?.close();
  }
  const label=product?'풀이 소개 공유하기':other?'무료 테스트 공유하기':'친구에게 공유하기';
  return <div className={'invite-wrap no-print invite-'+place+(compact?' invite-mini':'')}>
    {compact ? <button type="button" className="iv-button iv-compact" aria-haspopup="dialog" onClick={open}><ShareIcon/>{place==='paid'?'공유하기':label}</button> :
      <div className="iv-panel">
        <div className="iv-tease">
          <img src="/tiger/smile.webp" width="64" height="64" alt=""/>
          <div><b>{product?'이 풀이가 필요한 분이 있나요?':other?'주변 사장님도 궁금해할까요?':match?'우리 중 누가 더 닮았을까요?':'친구는 누구와 닮았을까요?'}</b>
          <p>{product?'상품 소개만 보낼 수 있어요.':match&&!other?match.name+' · 내 사주와 6개 중 '+match.count+'개 일치':'생년월일로 닮은 사업가 세 명을 찾아봐요.'}</p></div>
        </div>
        <div className="iv-actions"><button type="button" className="iv-button iv-send" aria-haspopup="dialog" onClick={open}><ShareIcon/>{label}</button>
        {save && <button type="button" className="iv-button iv-copy" onClick={save}>카드 저장</button>}</div>
      </div>}
    <dialog ref={dialog} aria-labelledby={title} className="iv-dialog" onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
      <div className="iv-body">
        <div className="iv-head"><h2 id={title}>공유할 내용</h2>
          <button type="button" className="iv-button iv-close" aria-label="공유 창 닫기" onClick={()=>dialog.current?.close()}>×</button>
        </div>
        <div className="iv-preview"><div><img src="/brand/pwa-192.png" width="44" height="44" alt=""/><b>낙찰사주</b></div>
          <p>{packet.text}</p><small>nakchalsaju.com</small>
        </div>
        {match&&!other && <label className="iv-choice"><input type="checkbox" checked={bare} onChange={e=>{setBare(e.target.checked);setResult('cancelled');setManual('');}}/>내 결과 빼고 무료 테스트만 보내기</label>}
        <p className="iv-private">이름과 생년월일, 사주 원문은 공유되지 않아요.</p>
        <button type="button" className="iv-button iv-send" disabled={busy} onClick={()=>send(false)}><ShareIcon/>카카오톡·문자 등으로 공유</button>
        <button type="button" className="iv-button iv-copy" disabled={busy} onClick={()=>send(true)}>링크 복사</button>
        <div className="iv-status" role="status">{feedback[result]}</div>
        {manual&&<textarea aria-label="직접 복사할 내용" readOnly value={manual} onFocus={e=>e.currentTarget.select()}/>}
      </div>
    </dialog>
  </div>;
}
