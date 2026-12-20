// 무료 응답에 허용한 발췌만 담는다. 유료 본문/HTML 전체를 넣지 않는다.
export type PaidPreview = {
  timing?:import('./timing-preview').TimingPreview;
  ownerStage?:import('./owner-stage').OwnerStage;
  cat: 'daepyo' | 'sajeong';
  sectionMk: string;
  question: string;
  reason: string;
  fortune?: {question:string;body:string;detail:string;hook:string};
  advice?: { first: string; question: string };
  excerptTitle: string;
  excerpt: string;
  next: string[];
  action?: string;
};
