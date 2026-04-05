# 인프라 결정: 페이크도어 Supabase 전략

**작성일:** 2026-04-05
**결정자:** PM (Planner Agent)

---

## 결정 요약

**선택: 옵션 A — researchpool Supabase에 waitlist 테이블 추가 (project 컬럼으로 서비스 구분)**

---

## 옵션별 비교

| 옵션 | 설명 | 설정 비용 | 반복 가능성 | 충돌 위험 | 판정 |
|------|------|-----------|-------------|-----------|------|
| A. researchpool에 waitlist 추가 | project 컬럼으로 구분 | 낮음 (테이블 1개) | 높음 (project명만 바꾸면 됨) | 없음 (researchpool 운영 DB와 테이블명 충돌 없음) | **선택** |
| B. kindergarten에 waitlist 추가 | 동일 방식 | 낮음 | 높음 | 없음 (테이블명 충돌 없음) | 차선 |
| C. 별도 무료 계정 생성 | 새 이메일 계정 필요 | 높음 (계정 관리 분산) | 중간 (계정 2개 한도 동일 문제) | 없음 | 비추 |
| D. Google Sheets / Airtable | DB 없이 이메일 수집 | 낮음 | 높음 | 없음 | 차선 |

---

## 옵션 A를 선택한 이유

1. **설정 비용 0에 수렴.** researchpool Supabase에 테이블 하나만 추가하면 끝. 새 계정 생성이나 외부 서비스 연동 없음.

2. **페이크도어 반복 사용 가장 쉬움.** 다음 페이크도어를 할 때 `project` 값만 `zzaktech2`, `researchtest`, `whatever` 등으로 바꾸면 동일 테이블에서 프로젝트별 데이터 분리 완료. SQL 수정, 마이그레이션 재실행 없음.

3. **kindergarten 대신 researchpool을 선택한 이유.** kindergarten은 실 서비스가 운영 중인 프로젝트이므로 가급적 건드리지 않는다. researchpool도 운영 중이지만 DB 구조가 상대적으로 단순하고, `waitlist` 테이블명이 researchpool 기존 스키마와 충돌하지 않는다.

4. **옵션 D(Sheets/Airtable)가 설정은 쉽지만** 코드가 이미 Supabase 기준으로 작성 완료된 상태이므로 변경 비용이 더 크다. 현행 코드 그대로 쓰는 것이 낫다.

---

## 최종 waitlist 테이블 스키마

기존 `supabase/migrations/001_waitlist.sql`에 `project` 컬럼을 추가해야 한다.

```sql
-- researchpool Supabase에 실행
-- Supabase 대시보드 > SQL Editor에서 직접 실행

create table if not exists waitlist (
  id          uuid        default gen_random_uuid() primary key,
  email       text        not null,
  project     text        not null default 'zzaktech',  -- 페이크도어 프로젝트 구분용
  source      text,                                     -- UTM source (meta_ad, kakao, organic 등)
  created_at  timestamptz default now()
);

-- (email, project) 조합 unique: 같은 이메일로 다른 프로젝트 등록은 허용
create unique index if not exists waitlist_email_project_unique
  on waitlist (email, project);

-- RLS: 서비스 롤만 insert/select 가능
alter table waitlist enable row level security;
```

**핵심 변경점:**
- 기존 스키마: `email unique` (전체 테이블에서 이메일 중복 금지)
- 변경 후: `(email, project) unique` (동일 이메일이 다른 프로젝트에는 등록 가능)

---

## 코드 수정 내용

### 1. `/supabase/migrations/001_waitlist.sql` 업데이트

위 스키마로 전체 교체. (실제 DB에는 Supabase 대시보드 SQL Editor에서 직접 실행)

### 2. `/app/api/register/route.ts` 수정

`insert` 시 `project` 필드를 추가한다.

**변경 전:**
```typescript
.insert({ email: email.toLowerCase().trim(), source: source || null })
```

**변경 후:**
```typescript
.insert({
  email: email.toLowerCase().trim(),
  project: 'zzaktech',
  source: source || null,
})
```

중복 체크도 `(email, project)` 기준이므로 에러 코드 `23505` 핸들링은 그대로 유지한다.

### 3. `/lib/supabase.ts`

변경 없음. researchpool의 `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 값을 `.env.local`에 넣으면 된다.

---

## 다음 페이크도어 진행 시

1. `route.ts`에서 `project: 'zzaktech'` 부분만 새 프로젝트명으로 변경 (예: `project: 'codemate'`)
2. 동일 waitlist 테이블 재사용, 마이그레이션 불필요
3. 쿼리: `select * from waitlist where project = 'zzaktech'` 로 프로젝트별 분리 조회

---

*결정 근거: 설정 비용 최소화 + 반복 재사용 가능성 + 기존 코드 변경 최소 원칙*
