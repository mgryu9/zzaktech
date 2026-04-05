-- researchpool Supabase에 실행
-- Supabase 대시보드 > SQL Editor에서 직접 실행

create table if not exists waitlist (
  id          uuid        default gen_random_uuid() primary key,
  email       text        not null,
  project     text        not null default 'zzaktech',
  source      text,
  created_at  timestamptz default now()
);

-- (email, project) 조합 unique: 동일 이메일이 다른 프로젝트에는 등록 가능
create unique index if not exists waitlist_email_project_unique
  on waitlist (email, project);

-- RLS: 서비스 롤만 insert/select 가능
alter table waitlist enable row level security;
