// GET /api/auth/me — 회원 로그인을 걷어냈다(2026-12-09). 옛 화면이 부르면 비로그인으로 답한다.
import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json({ loggedIn: false });
}
