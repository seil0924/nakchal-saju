export const stageNames = { starting:'예비창업자', running:'현직 대표' } as const;
export type OwnerStage = keyof typeof stageNames;
export function ownerStageOf(value: unknown): OwnerStage | undefined {
  return value === 'starting' || value === 'running' ? value : undefined;
}

const prompts: Record<string, Record<OwnerStage,string>> = {
  'card-business': { starting:'어떤 일로 첫 고객을 만나면 좋을까요?', running:'지금 하는 일 중 무엇을 더 키우면 좋을까요?' },
  'card-money': { starting:'첫 매출이 들어오기 전까지 어떤 비용을 살필까요?', running:'매출은 늘었는데 왜 손에 남는 돈은 적을까요?' },
  'card-contract': { starting:'첫 계약에서 어디까지 약속하면 좋을까요?', running:'거래처의 추가 요청을 받을 때 무엇부터 확인할까요?' },
  'card-partner': { starting:'혼자 시작할까요, 동업자와 함께할까요?', running:'어떤 일을 맡기고 어떤 결정은 직접 할까요?' },
  'ceo-role': { starting:'창업할 때 내가 직접 맡을 일은 무엇일까요?', running:'직원에게 어디까지 맡기고 언제 직접 나설까요?' },
  'card-growth': { starting:'첫 3년, 언제 사람을 뽑고 일을 늘릴까요?', running:'앞으로 3년, 확장과 내실의 시기를 어떻게 나눌까요?' },
};
export function stageQuestion(stage:OwnerStage|undefined, id:string|undefined, fallback:string) {
  return stage && id ? prompts[id]?.[stage] ?? fallback : fallback;
}
export function stageTitle(stage:OwnerStage) {
  return stage==='starting' ? '예비창업자 · 창업 준비' : '현직 대표 · 사업 운영';
}
