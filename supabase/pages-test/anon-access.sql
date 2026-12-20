-- GitHub Pages 테스트 배포용 권한 (정적 빌드에는 서버가 없어서 브라우저가 공개 키로 함수를 직접 부른다)
-- client/supabase-rest.ts가 record_result, type_counts를 부를 수 있게 한다.
--
-- 쓰는 곳: 테스트용 Supabase 프로젝트에만. migrations/의 SQL을 먼저 적용한 뒤 SQL Editor에서 한 번 실행한다.
-- 운영 DB에는 적용하지 않는다. 누구나 공개 키로 record_result를 불러 가짜 결과를 넣을 수 있게 되기 때문이다.
--
-- 표(test_results)는 계속 막아 두고 두 함수만 연다. 함수를 만든 사람 권한(security definer)으로 돌게 해서,
-- 공개 키로 들어온 요청도 함수 안에서만 표를 읽고 쓸 수 있다. search_path는 migrations에서 public으로 고정했다.

alter function public.record_result(uuid, text, smallint, smallint, smallint, smallint, text, smallint)
  security definer;
alter function public.type_counts() security definer;

grant execute on function public.record_result(uuid, text, smallint, smallint, smallint, smallint, text, smallint)
  to anon;
grant execute on function public.type_counts() to anon;

-- Supabase API가 바뀐 권한을 바로 알게 한다
notify pgrst, 'reload schema';
