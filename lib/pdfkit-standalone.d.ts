// pdfkit 의 브라우저용 묶음. 타입은 pdfkit 것과 같다 (app/_components/ReportDownload.tsx 가 누를 때만 불러온다).
declare module 'pdfkit/js/pdfkit.standalone' {
  import PDFDocument from 'pdfkit';
  export default PDFDocument;
}
