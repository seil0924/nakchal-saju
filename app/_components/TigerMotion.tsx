// 복호랑이의 손, 눈, 꼬리와 까치 날개를 독립된 벡터로 그린다.
// 장식용 SVG에는 접근성 이름을 붙이지 않고 상태 문장은 외부에서 한 번만 읽는다.
function TigerHead() {
  return <g className="ft-head">
    <path fill="#ff962e" d="M65 45C42 35 54 12 70 19Q78 21 81 30M142 31C153 7 178 22 166 39L158 47" />
    <path fill="#9e3d22" d="M63 36Q55 24 65 25L74 32M149 31Q162 19 162 33L157 38" />
    <path fill="#ff9d2c" d="M59 52Q73 22 109 23Q147 20 163 56L170 54L167 65L173 69L169 78Q169 96 146 105Q111 119 74 105Q52 99 48 79L45 71L51 67L48 56Z" />
    <path fill="#ffbf44" stroke="none" d="M68 49Q95 20 140 36Q102 31 76 53Z" />
    <path fill="#372018" stroke="none" d="M102 24L109 39L116 24ZM91 26Q95 36 105 38L101 24ZM119 24L115 38Q128 33 129 26ZM52 54L73 61L56 47ZM48 69L73 71L50 62ZM50 80L70 77L54 88ZM162 54L146 61L158 46ZM168 63L147 71L170 69ZM166 80L146 76L163 87Z" />
    <path fill="#fff5d6" stroke="none" d="M53 82Q63 62 85 75Q100 66 110 74Q126 64 138 75Q156 66 166 81Q163 101 127 108Q69 116 53 82" />
    <path d="M85 47Q91 40 98 44M121 44Q129 39 135 46" stroke="#fff5d6" strokeWidth="5" />
    <g className="ft-eyes" fill="#301d10" stroke="none">
      <ellipse cx="86" cy="62" rx="4.7" ry="6.3"/><ellipse cx="134" cy="62" rx="4.7" ry="6.3"/>
      <circle cx="87" cy="60" r="1.6" fill="white"/><circle cx="135" cy="60" r="1.6" fill="white"/>
    </g>
    <g fill="#ff8061" stroke="none"><ellipse cx="74" cy="79" rx="9" ry="5"/><ellipse cx="146" cy="79" rx="9" ry="5"/></g>
    <path fill="#bd4328" d="M99 83Q110 108 123 83Q116 79 110 77Z" />
    <path fill="#fff8e2" d="M91 77Q91 67 110 70Q128 67 129 77Q129 91 110 83Q91 91 91 77Z" />
    <path fill="#301d10" d="M104 71Q110 69 116 71L110 76Z" /><path d="M110 77V82" />
    <path strokeWidth="1.8" d="M82 81L61 77M82 86L64 90M138 81L158 77M138 86L155 91" />
  </g>;
}

export function TigerGlyph() {
  return <svg className="ft-glyph" aria-hidden="true" viewBox="41 13 137 102" fill="none" stroke="#301d10" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><TigerHead /></svg>;
}

export function LuckyCoin() {
  return <svg className="ft-coin" aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="#753818" strokeWidth="2.4">
    <circle cx="20" cy="20" r="18" fill="#ffb023" />
    <circle cx="20" cy="19" r="14" fill="#ffdf60" />
    <path d="M11 13Q15 7 22 9" stroke="#fff5bb" strokeLinecap="round" strokeWidth="3" />
    <path fill="#fff7e3" d="M15 14H25V24H15Z" />
  </svg>;
}

export function TigerScene({ mood = 'read' }: { mood?: 'read' | 'match' | 'celebrate' }) {
  return <svg viewBox="0 0 238 175" className={'ft-scene ft-' + mood} aria-hidden="true" fill="none" stroke="#301d10" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="117" cy="161" rx="94" ry="8" fill="#db9c33" opacity=".25" stroke="none"/>
    <g className="ft-tail">
      <path d="M79 148C52 156 16 139 29 113C36 98 57 103 51 116" strokeWidth="18"/>
      <path d="M79 148C52 156 16 139 29 113C36 98 57 103 51 116" stroke="#ff9721" strokeWidth="12"/>
      <path d="M51 154L55 142M31 142L42 134M26 121L38 123M39 108L43 115" strokeWidth="5" />
    </g>
    <path d="M78 87Q46 106 65 145Q78 161 109 154Q148 162 157 142Q170 108 141 87" fill="#ff982c"/>
    <path d="M78 107Q109 90 140 107L133 148L89 151Z" fill="#fff7db" stroke="none"/>
    <path d="M62 111L77 116M61 123L72 127M157 110L144 115M159 122L147 126" strokeWidth="5"/>
    <TigerHead />
    <g className="ft-bird">
      <path d="M195 54L219 28L209 56L227 47L204 65Z" fill="#133d66"/>
      <path d="M184 50Q175 25 191 24Q207 24 205 53Q193 74 178 62Z" fill="#154674"/>
      <path d="M181 43Q199 47 193 62Q165 77 181 43Z" fill="#fff9db"/>
      <path d="M181 35L168 42L183 42Z" fill="#ffce3e"/>
      <circle cx="189" cy="34" r="2.7" fill="white" stroke="none"/>
      <path className="ft-wing" fill="#2e80b9" d="M195 51Q204 26 227 22L220 35L225 34Q215 52 195 51Z"/>
    </g>
    <g className="ft-spark" fill="#ffbc21" stroke="#c1601c" strokeWidth="1.6"><path d="M30 34Q31 46 42 48Q31 50 30 63Q28 51 18 48Q28 46 30 34Z"/><path d="M193 81Q194 91 204 93Q194 95 193 106Q192 95 182 93Q192 91 193 81Z"/></g>
    {mood === 'celebrate' ? <g className="ft-medal">
      <circle cx="111" cy="131" r="32" fill="#ffb721"/><circle cx="111" cy="129" r="26" fill="#ffe46a" stroke="#bf611d"/>
      <path d="M95 129L106 140L127 118" strokeWidth="7" stroke="#aa3415" />
    </g> : <g className="ft-book">
      <path fill="#c34824" d="M57 119Q87 111 110 125Q133 111 165 119L164 158Q136 154 111 165Q82 154 57 158Z"/>
      <path fill="#fff8d9" d="M62 114Q89 110 110 122Q135 108 159 114L157 151Q132 147 110 159Q86 148 65 151Z"/>
      <path d="M110 122V158" stroke="#a35b25" strokeWidth="2"/>
      {mood === 'match' ? <g strokeWidth="2.5" fill="#ffd856"><circle cx="87" cy="133" r="10"/><circle cx="134" cy="133" r="10"/>
        <path d="M83 129H91V137H83ZM130 129H138V137H130Z" fill="#fff9db"/></g>
        : <path className="ft-ink" d="M79 125L99 129M78 132L99 136M79 139L91 141M121 129L141 125M121 136L141 132M121 143L134 140" strokeWidth="2.7" stroke="#9a491f"/>}
    </g>}
    <path d="M66 117C47 108 49 138 63 138Q79 137 72 125L66 124M154 117C174 108 173 138 158 138Q143 137 149 125L154 124" fill="#fff6dd"/>
    <path d="M62 129L68 130M158 129L152 130" strokeWidth="2"/>
  </svg>;
}

// 첫 프레임에도 일곱 별을 보여 주고, 응답이 올 때까지만 별자리를 잇는다.
const dipper = [[78,58],[100,44],[125,44],[148,34],[159,54],[196,45],[201,20]] as const;
const trace = dipper.map(([x,y])=>x+','+y).join(' ')+' 148,34';

function StarDial({match}:{match:boolean}) {
  return <div className="ft-sky" aria-hidden="true">
    <div className="ft-halo"/>
    <svg className="ft-dial" viewBox="0 0 300 250" fill="none" stroke="#ffdc93" strokeLinecap="round">
      <g className="ft-heavens">
        <circle cx="150" cy="145" r="111" strokeDasharray="1 6.265" strokeWidth="2"/>
        <circle cx="150" cy="145" r="104" opacity=".54"/>
        <circle cx="150" cy="145" r="94" strokeDasharray="20 5 3 5" opacity=".55"/>
        {Array.from({length:12},(_,i)=><g key={i} transform={'rotate('+30*i+' 150 145)'}>
          <path d="M150 33V51M145 41L150 34L155 41L150 48Z" fill="#ffda87" strokeWidth=".6"/>
        </g>)}
        <path d="M45 145H255M150 40V249M76 71L224 219M224 71L76 219" opacity=".32"/>
      </g>
      <circle cx="150" cy="145" r="82" fill="#ffdf96" strokeWidth="1.5" opacity=".28"/>
      <circle cx="150" cy="145" r="78" fill="#ffe2a0"/>
      <path d="M85 112H124Q126 106 120 105Q118 94 107 98Q102 94 96 99M181 122H220Q210 117 205 118Q195 106 181 122" fill="#fff6d7" stroke="none"/>
      <polyline points={trace} stroke="#ffda91" strokeWidth="1" opacity=".42"/>
      <polyline className="ft-trace" points={trace} pathLength="1" strokeWidth="1.5"/>
      {dipper.map(([x,y],i)=><g key={x} transform={'translate('+x+' '+y+')'}>
        <circle r="2.1" fill="#fff8d7" stroke="none"/>
        <path className="ft-pulse" style={{animationDelay:(i*.25)+'s'}} d="M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8" fill="#ffedb5" stroke="none"/>
      </g>)}
    </svg>
    <TigerScene mood={match ? 'match' : 'read'} />
    <i className="ft-mist"/><i className="ft-mist ft-east"/>
  </div>;
}

export function TigerLoader({ label, match = false }: { label: string; match?: boolean }) {
  return <div className="ft-loader" role="status" aria-atomic="true">
    <StarDial match={match} />
    <span>{label}</span>
  </div>;
}

export function TigerBusy({ children }: { children: React.ReactNode }) {
  return <span className="ft-busy" role="status"><TigerGlyph />{children}</span>;
}

export function ReadingMeter({ open, total }: { open: number; total: number }) {
  if (!total) return null;
  const ratio = Math.min(100, Math.round(open * 100 / total)) + '%';
  return <div className="ft-read-meter" role="meter" aria-label="열람 가능한 장" aria-valuemin={0} aria-valuenow={open} aria-valuemax={total}>
    <TigerGlyph />
    <div className="ft-track"><i style={{ width: ratio }} /><span style={{ left: ratio, position:'absolute', top:0 }}><LuckyCoin /></span></div>
    <small>{total}장 중 {open}장 열림</small>
  </div>;
}
