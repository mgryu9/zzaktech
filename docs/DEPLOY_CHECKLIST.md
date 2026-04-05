# 짝테크 배포 체크리스트

**기준:** INFRA_DECISION.md 결정 사항 (researchpool Supabase 사용)
**작성일:** 2026-04-05

---

## Step 1. Supabase SQL 실행 (5분)

researchpool Supabase 대시보드에서 실행한다.

**접속 경로:** https://supabase.com/dashboard/project/bsburenwdifnixrnrmxu/sql/new

아래 SQL을 복사해서 SQL Editor에 그대로 붙여넣고 실행한다.

```sql
create table if not exists waitlist (
  id          uuid        default gen_random_uuid() primary key,
  email       text        not null,
  project     text        not null default 'zzaktech',
  source      text,
  created_at  timestamptz default now()
);

create unique index if not exists waitlist_email_project_unique
  on waitlist (email, project);

alter table waitlist enable row level security;
```

**실행 후 확인:** Table Editor에서 `waitlist` 테이블이 생성됐는지 확인.

---

## Step 2. Supabase 키 확인 (2분)

**접속 경로:** https://supabase.com/dashboard/project/bsburenwdifnixrnrmxu/settings/api

아래 두 값을 복사해둔다.

| 키 이름 | 위치 | 환경변수명 |
|---------|------|-----------|
| Project URL | "Project URL" 섹션 | `NEXT_PUBLIC_SUPABASE_URL` |
| anon (public) key | "Project API keys" 섹션 | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| service_role key | "Project API keys" 섹션 (숨겨진 키, 클릭해서 표시) | `SUPABASE_SERVICE_ROLE_KEY` |

---

## Step 3. .env.local 설정 (2분)

`/Users/ryu/mgside/apptech-community/.env.local` 파일을 생성하고 아래 내용을 채운다.

```
NEXT_PUBLIC_SUPABASE_URL=https://bsburenwdifnixrnrmxu.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=[Step 2에서 복사한 anon key]
SUPABASE_SERVICE_ROLE_KEY=[Step 2에서 복사한 service_role key]
RESEND_API_KEY=[Resend 대시보드에서 복사]
NEXT_PUBLIC_META_PIXEL_ID=[Meta 픽셀 ID — 아래 Step 5 참조]
```

**Resend API Key 위치:** https://resend.com/api-keys
- 기존 키가 있으면 그대로 사용
- 없으면 "Create API Key" → Name: zzaktech → Permission: Sending Access

---

## Step 4. Vercel 배포 (10분)

### 4-1. GitHub 레포 생성

```bash
cd /Users/ryu/mgside/apptech-community
git init
git add .
git commit -m "feat: 짝테크 페이크도어 랜딩페이지"
```

GitHub에서 새 레포 생성: https://github.com/new
- Repository name: `zzaktech` (또는 `apptech-community`)
- Visibility: Private 권장 (소스 비공개)

```bash
git remote add origin https://github.com/mgryu9/zzaktech.git
git branch -M main
git push -u origin main
```

### 4-2. Vercel 연결

https://vercel.com/new 에서 GitHub 레포 import

**필수 설정:**
- Framework Preset: **Next.js** (자동 감지되면 그대로)
- Root Directory: `.` (루트, 변경 없음)
- Build Command: `next build` (기본값)

### 4-3. Vercel 환경변수 설정

Vercel 프로젝트 > Settings > Environment Variables에서 아래 5개를 추가.
.env.local과 동일한 값, Environment는 Production + Preview + Development 모두 체크.

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
RESEND_API_KEY
NEXT_PUBLIC_META_PIXEL_ID
```

### 4-4. 배포 실행

```bash
# 터미널에서 직접 배포 (권장)
npx vercel --prod

# 또는 git push로 자동 배포
git push origin main
```

**Deployment Protection 확인:** Vercel 프로젝트 > Settings > Deployment Protection > 비활성화 (퍼블릭 접근 허용)

---

## Step 5. Meta 픽셀 ID 얻는 방법 (5분)

1. https://business.facebook.com/events_manager 접속
2. 좌측 "데이터 소스" 클릭
3. "+ 연결" 또는 "데이터 소스 추가" 클릭
4. "웹" 선택 → "Meta 픽셀" 선택
5. 픽셀 이름 입력: `짝테크 픽셀`
6. 웹사이트 URL 입력 (Vercel 배포 URL 또는 커스텀 도메인)
7. 생성 완료 후 **픽셀 ID** (15자리 숫자) 확인
8. 해당 ID를 `NEXT_PUBLIC_META_PIXEL_ID` 환경변수에 입력

**픽셀 이미 있는 경우:** Events Manager 좌측 목록에서 기존 픽셀 클릭 → 상단에 픽셀 ID 표시

---

## Step 6. 배포 후 동작 확인

- [ ] Vercel URL 접속 → 랜딩페이지 정상 로드
- [ ] 이메일 입력 후 "사전등록" 클릭 → 성공 메시지 출력
- [ ] Supabase Table Editor → waitlist 테이블에 해당 이메일 저장 확인
- [ ] mgryu9@gmail.com 받은 편지함 → 운영자 알림 이메일 수신 확인
- [ ] 사전등록한 이메일 → 확인 이메일 수신 확인
- [ ] Meta Events Manager → 픽셀 활성 상태 확인

---

## Step 7. 커스텀 도메인 (선택, 10분)

도메인 구매 후 연결하면 광고 신뢰도 상승.

추천 도메인: `zzaktech.com` 또는 `zzaktech.co.kr`
- 구매처: [가비아](https://www.gabia.com), [Namecheap](https://namecheap.com)
- Vercel 프로젝트 > Settings > Domains → 도메인 추가 → DNS 설정 안내 따라 적용

---

## 빠른 시작 요약 (전체 30분)

```
1. Supabase SQL 실행   (5분)
2. .env.local 채우기   (3분)
3. GitHub 레포 + push  (5분)
4. Vercel import + 환경변수 + 배포  (10분)
5. Meta 픽셀 생성 + 환경변수 업데이트 + 재배포  (5분)
6. 동작 확인  (2분)
```

---

## 광고 소재 파일

Meta 광고 이미지 (브라우저에서 열어 스크린샷):

- `ad-creatives/a1.html` — 감성 카피 (중앙 집중형)
- `ad-creatives/b1.html` — 숫자 카피 (비포/애프터)

**PNG 저장 방법:**
1. 브라우저(Chrome)에서 해당 HTML 파일 열기
2. 개발자 도구 > Device Toolbar(모바일 아이콘) 클릭
3. 해상도 1080x1080 입력
4. Full Page Screenshot 또는 Mac 기준 Cmd+Shift+4 로 캡처
5. 파일명: `zzaktech_feed_A1_v1.png`, `zzaktech_feed_B1_v1.png`

---

*이 문서는 페이크도어 1회성 테스트 기준. 다음 페이크도어 시 `route.ts`의 `project: 'zzaktech'` 값만 변경.*
