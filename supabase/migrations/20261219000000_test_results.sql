-- MBTI 테스트 결과 기록 (PRD 7.2, F-12, F-13)
-- 기기(익명 ID)마다 한 행. 다시 하면 결과를 덮어쓰고 take_count를 올린다. IP 등 개인정보는 저장하지 않는다.

create table if not exists public.test_results (
  id bigint generated always as identity primary key,
  anon_id uuid not null unique,
  type char(4) not null check (type ~ '^[EI][SN][TF][JP]$'),
  score_ei smallint not null check (score_ei between -6 and 6),
  score_sn smallint not null check (score_sn between -6 and 6),
  score_tf smallint not null check (score_tf between -6 and 6),
  score_jp smallint not null check (score_jp between -6 and 6),
  answers char(12) not null check (answers ~ '^[1-5]{12}$'),
  question_version smallint not null check (question_version >= 1),
  take_count integer not null default 1 check (take_count >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists test_results_type_idx on public.test_results (type);

-- 브라우저에서 직접 읽고 쓸 수 없게 한다. 서버는 service role 키로만 접근한다.
alter table public.test_results enable row level security;
revoke all on table public.test_results from anon, authenticated;

-- 결과 저장: 같은 기기면 덮어쓰고 응시 횟수를 올린다
create or replace function public.record_result(
  p_anon_id uuid,
  p_type text,
  p_score_ei smallint,
  p_score_sn smallint,
  p_score_tf smallint,
  p_score_jp smallint,
  p_answers text,
  p_version smallint
) returns void
language sql
security invoker
set search_path = public
as $$
  insert into public.test_results
    (anon_id, type, score_ei, score_sn, score_tf, score_jp, answers, question_version)
  values
    (p_anon_id, p_type, p_score_ei, p_score_sn, p_score_tf, p_score_jp, p_answers, p_version)
  on conflict (anon_id) do update set
    type = excluded.type,
    score_ei = excluded.score_ei,
    score_sn = excluded.score_sn,
    score_tf = excluded.score_tf,
    score_jp = excluded.score_jp,
    answers = excluded.answers,
    question_version = excluded.question_version,
    take_count = public.test_results.take_count + 1,
    updated_at = now();
$$;

-- 유형별 인원 (통계 화면용)
create or replace function public.type_counts()
returns table (type text, n bigint)
language sql
stable
security invoker
set search_path = public
as $$
  select type::text, count(*) from public.test_results group by type;
$$;

revoke execute on function public.record_result(uuid, text, smallint, smallint, smallint, smallint, text, smallint)
  from public, anon, authenticated;
revoke execute on function public.type_counts() from public, anon, authenticated;
grant execute on function public.record_result(uuid, text, smallint, smallint, smallint, smallint, text, smallint)
  to service_role;
grant execute on function public.type_counts() to service_role;
