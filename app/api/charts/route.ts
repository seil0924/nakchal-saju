// /api/charts — 저장된 사주/대상. 회원 로그인을 걷어낸 뒤(2026-12-09)에는 계정이 없으므로
// 서버에 저장하지 않는다. 생년월일을 주인 없는 행으로 DB 에 쌓아 둘 이유가 없다.
// 화면(ReadingForm)은 이 기기(localStorage)에 저장한 것을 그대로 쓴다.
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ charts: [] });
}

export async function POST() {
  return NextResponse.json({ ok: true, stored: false });
}
