-- supabase/reviews-source.sql
-- 관리자가 직접 입력하는 후기용. Supabase → SQL Editor 에서 한 번 실행.
--
-- 일반 후기에는 null, 관리자가 옮긴 글에는 연락 경로만 남긴다.
-- 구매 확인 후기는 서버에서 site_buyer_v1 등으로 구분한다.
-- site_buyer_{상품키}_v2는 해당 상품 결제 대조와 상품별 게시 동의를 모두 확인한 경우다.
-- 주문 번호, 리포트 ID, 구매자 식별 정보는 저장하지 않는다.
alter table public.reviews add column if not exists source text;
