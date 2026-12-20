/** 복호랑이 원화 바깥에만 놓이는 달과 산. 화면 높이가 달라져도 달은 원형을 유지한다. */
export default function MoonSky() {
  return <div className="moon-sky" aria-hidden="true">
    <i className="moon-disc"/><i className="moon-peaks"/>
    <i className="moon-glint"/><i className="moon-glint"/><i className="moon-glint"/>
  </div>;
}
