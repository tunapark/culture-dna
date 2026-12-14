# 기술 결정 리서치 — "2026 문화생활 결산" 앱

> 작성일: 2026-12-13 · **공식 문서만** 사용. 모든 수치는 아래 URL에서 2026-12-13에 가져온 값.
> 가져오지 못한 정보는 "확인 못 함"으로 표시함.

## 범위 변경 메모
- **Claude API는 쓰지 않는다**(AI 비용 0, 결과 즉시 표시). 4개 이진 축 → 16 문화 캐릭터 + 미리 써둔 조건부 해석 문구로 결과 생성.
- 따라서 Claude 모델/가격은 **범위 밖**. 참고용 기록만 맨 끝 부록 A에 남김.

---

## 1. Supabase

### 1-1. Free 플랜 한도 (출처: https://supabase.com/pricing)
| 항목 | Free 한도 |
|---|---|
| DB 크기 | 프로젝트당 **500 MB** |
| 월 활성 사용자(MAU) | **50,000** |
| Egress | 5 GB (+ 캐시 egress 5 GB) |
| 파일 스토리지 | 1 GB |
| Edge Function 호출 | 월 **500,000** |
| Realtime 동시 접속 피크 | **200** |
| Realtime 메시지 | 월 **200만** |
| 활성 프로젝트 수 | **2개** |
| 일시정지 | **1주일 비활성 시 일시정지** (pricing 페이지 표기) |
| 유료 전환 | Pro **월 $25부터** (Pro 조직 프로젝트는 일시정지 안 됨 — billing 문서) |

- 일시정지된 프로젝트는 무료 프로젝트 2개 한도에 포함되지 않음 (https://supabase.com/docs/guides/platform/billing-on-supabase).
- **일시정지 후 복구 가능 기간(며칠 내 복구 등)은 공식 문서에서 확인 못 함** (관련 문서 URL 404).
- 💡 **운영 팁**: 행사 전후 1주 넘게 비면 정지될 수 있음 → 행사 직전 대시보드에서 상태 확인, 또는 행사 기간 동안만 쓸 거면 문제 없음.

**규모 판단:** 18명 방 × 응답 50문항 ≈ 수십 KB. 500 MB, 50,000 MAU, 동시 접속 200 모두 여유가 매우 큼. 병목이 될 가능성이 있는 건 **Realtime 동시 접속 200** 정도(방 10개 이상이 동시에 프레젠테이션 모드를 띄울 때).

### 1-2. Realtime 한도 (Free) (출처: https://supabase.com/docs/guides/realtime/limits)
| 항목 | 값 |
|---|---|
| 동시 접속 | 200 |
| 초당 메시지 | 100 |
| 초당 채널 가입 | 100 |
| 접속당 채널 | 100 |
| Presence: 객체당 키 | 10 |
| Presence: 초당 메시지 | 20 |
| Presence: 클라이언트당 호출 | 30초에 5회 |
| Broadcast 페이로드 | 256 KB |
| Postgres Changes 페이로드 | 1,024 KB (초과 시 64바이트 이하 필드만 포함) |

**적용:** 프레젠테이션 모드의 "다음 슬라이드" 동기화는 **Broadcast**(DB 거치지 않음), 방 접속자 표시는 **Presence**, 제출 완료 카운트는 Postgres Changes 또는 Broadcast. Presence 호출 제한(30초 5회)이 있으니 상태 변경을 자주 보내지 말 것.

### 1-3. Anonymous Sign-ins (출처: https://supabase.com/docs/guides/auth/auth-anonymous)
- **켜는 법:** 대시보드 → Authentication → Providers(https://supabase.com/dashboard/project/_/auth/providers)에서 Anonymous sign-ins 활성화. 로컬/셀프호스트는 CLI config.
- **코드:**
  ```js
  const { data, error } = await supabase.auth.signInAnonymously()
  ```
- **`is_anonymous` 클레임:** 익명 사용자 JWT는 `is_anonymous: true`, 정식 사용자는 `false`. 둘 다 Postgres 역할은 `authenticated` (anon 키 요청만 `anon` 역할). → **"로그인한 사용자용" 정책은 익명 사용자에게도 그대로 적용됨**에 주의.
- **RLS 예시 (공식 access-control 문서, https://supabase.com/docs/guides/auth/auth-anonymous/access-control):**
  ```sql
  create policy "Only permanent users can post to the news feed"
  on news_feed as restrictive for insert
  to authenticated
  with check ((select (auth.jwt()->>'is_anonymous')::boolean) is false);
  ```
  - 익명 → 정식 전환 직후엔 세션 갱신 전까지 여전히 익명으로 보여 `42501` 오류가 날 수 있음 → 문서는 `auth.users`의 `is_anonymous` 확인을 권장.
  - 우리 앱은 **전원 익명 사용**이 기본이므로 이 클레임은 "방장(호스트) 기능은 정식 계정만" 같은 정책을 원할 때만 필요.
- **남용 방지:** 익명 사용자는 DB에 저장되므로 공격자가 DB를 부풀릴 수 있음 → 공식 문서가 **invisible CAPTCHA 또는 Cloudflare Turnstile 사용을 권장**.
- **레이트 리밋:** 익명 로그인 기본 **IP당 시간당 30회** (대시보드 Rate limits에서 조정). ⚠️ 모임 장소에서 18명이 **같은 와이파이(같은 공인 IP)** 로 접속하면 30회 안이긴 하지만, 재접속·새로고침이 겹치면 닿을 수 있음 → 행사 전 한도를 올려두거나 세션을 localStorage에 유지해 재로그인을 피할 것.
- **정리:** 익명 사용자는 자동 삭제되지 않음. 공식 예시:
  ```sql
  delete from auth.users
  where is_anonymous is true and created_at < now() - interval '30 days';
  ```
- **나중에 정식 계정 연결:** 이메일/전화/OAuth 연결로 영구 사용자 전환 가능(https://supabase.com/docs/guides/auth/auth-anonymous/convert).
- **Next.js 주의:** 정적 렌더링이 사용자 메타데이터를 캐시해 다른 익명 사용자에게 보여줄 수 있음 → 동적 렌더링 사용.

### 1-4. CAPTCHA 연동 (출처: https://supabase.com/docs/guides/auth/auth-captcha)
- 지원: **hCaptcha, Cloudflare Turnstile**.
- 설정: 대시보드 Auth 설정 → Bot and Abuse Protection → **Enable CAPTCHA protection** → 공급자 선택 → 시크릿 키 입력.
- 프론트: Turnstile `onSuccess` 콜백에서 받은 토큰을 auth 호출의 `options.captchaToken`으로 전달 (문서 예시는 `signUp`). `signInAnonymously`에 같은 옵션을 넣는 방식은 **이 문서에선 확인 못 함** → supabase-js 레퍼런스에서 `signInAnonymously({ options: { captchaToken } })` 지원 여부 구현 시 확인 필요.
- 주의: CAPTCHA를 켜면 **모든** auth 호출에 토큰이 필요해짐.
- **Turnstile 무료 플랜** (https://developers.cloudflare.com/turnstile/plans/): 무료, 계정당 위젯 20개, 위젯당 호스트명 10개, **챌린지 무제한**.

### 1-5. Edge Functions (서버 측 응답 재검증·채점용)
**한도** (https://supabase.com/docs/guides/functions/limits)
| 항목 | 값 |
|---|---|
| 벽시계 시간 | Free **150초** / Pro 400초 |
| CPU 시간 | 워커당 **2초** (비동기 I/O 제외) |
| 메모리 | 256 MB |
| 요청 유휴 타임아웃 | 150초 (응답 없으면 504) |
| 함수 개수 | Free 프로젝트당 100개 |

→ 4축 점수 계산은 수 ms 수준이라 여유 충분. 월 50만 호출도 충분.

**시크릿** (https://supabase.com/docs/guides/functions/secrets)
- 로컬: `supabase/functions/.env`에 `KEY=value` (반드시 `.gitignore`), `supabase start` 또는 `supabase functions serve <fn> --env-file <path>`.
- 운영: 대시보드 Edge Function Secrets 페이지, 또는
  ```bash
  supabase secrets set --env-file .env
  supabase secrets set MY_SECRET=...
  supabase secrets list
  ```
  배포된 함수는 **재배포 없이 즉시** 새 시크릿 반영. 이름은 `SUPABASE_`로 시작 불가(예약).
- 코드: `Deno.env.get('MY_SECRET')`
- 기본 제공 변수: `SUPABASE_URL`, `SUPABASE_DB_URL`, `SUPABASE_PUBLISHABLE_KEYS`, `SUPABASE_SECRET_KEYS`(RLS 우회, 서버 전용), `SUPABASE_JWKS`(사용자 JWT 검증용). 레거시 `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`도 제공.

**권장 흐름 (재검증 + 채점)**
1. 클라이언트는 응답을 `submit-responses` Edge Function에 POST (Authorization: 사용자 JWT).
2. 함수가 JWT 검증 → `user_id`, 방 멤버십 확인.
3. 서버에 저장된 **문항 정의(정답 범위·선택지 ID)** 로 응답 검증: 문항 수, 선택지 ID 유효성, 숫자 범위(예: 영화 0~365편), 중복 제출 방지.
4. 서버에서 4축 점수·유형 코드·조건부 문구 키를 **직접 계산**해 `results`에 저장(secret key 사용).
5. 클라이언트는 `results`를 **읽기만** 가능(RLS로 insert/update 금지).
→ 클라이언트가 유형을 조작해 넣는 것을 원천 차단. 채점 로직은 프론트와 공유 모듈로 두되 **최종값은 서버값만 신뢰**.

### 1-6. RLS / 보안 정책 (출처: https://supabase.com/docs/guides/database/postgres/row-level-security)
공식 권고 요약:
- 노출 스키마(`public`)의 **모든 테이블에 RLS 활성화**, 불필요한 `anon`/`authenticated` 기본 grant는 revoke.
- `select/insert/update/delete` **작업별로 정책 분리** (`for all` 지양).
- 모든 정책에 **`to authenticated` 등 역할 명시** (생략 시 `public` = anon 포함).
- `auth.uid()` 대신 **`(select auth.uid())`** 로 감싸 성능 확보.
- 정책이 필터링하는 컬럼(`room_id`, `user_id`)에 **btree 인덱스**.
- `auth.uid() is null` 분기 금지(전체 행 노출).
- 권한 판단에 **`user_metadata` 사용 금지** (사용자가 수정 가능) → `raw_app_meta_data` 사용.
- security definer 함수: `search_path = ''`, 이름 스키마 한정, 노출 스키마에 만들지 말 것. 순환 정책(42P17) 회피용으로 사용.
- 뷰는 Postgres 15+에서 `security_invoker = true`.
- secret/service role 키는 **절대 브라우저로 보내지 말 것**.

**우리 앱 테이블별 정책 초안 (💭 설계안)**
| 테이블 | select | insert | update/delete |
|---|---|---|---|
| `rooms` | 멤버만 (`exists(select 1 from members where room_id = rooms.id and user_id = (select auth.uid()))`) | Edge Function(방 생성) 또는 authenticated 본인 `host_id` | 호스트만 |
| `members` | 같은 방 멤버만 (순환 방지 위해 security definer 함수 `is_room_member(room_id)` 사용) | 방 코드 검증 후 Edge Function `join-room`에서만 | 본인 닉네임만 update |
| `responses` | **본인만** | 본인만, `submitted_at` 이전 | 제출 후 잠금 |
| `results` | 같은 방 멤버 (그룹 비교용) | **정책 없음 = 금지** (Edge Function이 secret key로만 작성) | 금지 |

추가 보안 체크리스트:
- 방 코드: 추측 어려운 6~8자(혼동 문자 제외) + 참가 함수에서 시도 횟수 제한.
- 방 최대 인원(예: 30명) 서버에서 강제.
- 닉네임 길이·금칙어 서버 검증. 결과 공유 URL에는 닉네임·응답 등 개인정보 넣지 않음(방 ID/유형 코드만).
- 익명 사용자 정리 cron(위 SQL) + 방 만료(예: 30일) 후 데이터 삭제 고지.

---

## 2. Cloudflare Pages (출처: https://developers.cloudflare.com/pages/platform/limits/)
| 항목 | Free |
|---|---|
| 동시 빌드 | 1 |
| 월 빌드 | **500** |
| 사이트당 파일 수 | **20,000** |
| 파일당 최대 크기 | 25 MiB |
| 프로젝트당 커스텀 도메인 | 100 |
| 계정당 프로젝트 | 100 |
| Pages Functions | Workers 플랜 요청 쿼터·CPU 한도에 합산 |

**Workers Free 한도** (Pages Functions에 적용, https://developers.cloudflare.com/workers/platform/limits/): 하루 **100,000 요청**(UTC 자정 리셋, 초과 시 Error 1027), 요청당 CPU **10 ms**, 호출당 서브리퀘스트 50.
- 정적 자산 요청이 무료/무제한인지는 **이 limits 페이지에서 확인 못 함**.
- 공식 문서는 100개 넘는 사이트가 필요하면 Workers(Static Assets)를 권함. Cloudflare는 신규 프로젝트에 Workers Static Assets를 점점 권장하는 추세이나, 소규모 정적 SPA는 Pages로 충분.

**판단:** 정적 SPA(Vite + React) 배포에 Free로 충분. 서버 로직은 Supabase Edge Functions에 두면 Pages Functions는 불필요.

---

## 3. 더 단순한 대안 검토

| 대안 | 장점 | 단점 | 판단 |
|---|---|---|---|
| **A. Supabase + Cloudflare Pages (기본안)** | 익명 인증·RLS·Realtime·Edge Function 한 곳에서. 무료 한도 넉넉 | 1주 비활성 시 일시정지, 두 서비스 관리 | ✅ 권장 |
| **B. Cloudflare 올인원 (Pages/Workers + D1 + Durable Objects)** | 한 계정, 일시정지 없음. D1 Free: 하루 읽기 500만 행, 쓰기 10만 행, 저장 5 GB, DB 10개 (https://developers.cloudflare.com/d1/platform/pricing/) | 인증·실시간을 직접 구현(Durable Objects WebSocket), RLS 없음 → 모든 권한을 Worker 코드로 | 개발량 증가. 실시간이 꼭 필요 없으면 고려 |
| **C. Supabase만 (프론트도 Supabase Storage 호스팅 등)** | 서비스 1개 | SPA 호스팅 경험이 Pages보다 불편 | ✗ |
| **D. 실시간 제거 (폴링)** | Realtime 한도 걱정 없음, 단순 | 프레젠테이션 동기화 지연 | 프레젠테이션 모드를 **호스트 화면 1대만** 쓰면 실시간 불필요 → 가장 단순 |

💡 **최소 구현 제안:** 프레젠테이션 모드는 호스트 노트북 1대가 큰 화면에 띄우고 키보드로 넘기면 **Realtime 없이도 성립**. 참가자 폰과의 "예측 투표" 같은 동기화 기능을 넣을 때만 Broadcast 추가.

---

## 부록 A. (범위 밖) Claude API 참고 기록 — 2026-12-13 공식 문서
> 앱에서는 사용하지 않음. 나중에 다시 고려할 때를 위한 기록.

출처: https://platform.claude.com/docs/en/about-claude/pricing · https://platform.claude.com/docs/en/about-claude/models/overview · https://platform.claude.com/docs/en/build-with-claude/structured-outputs

| 모델 | API ID | 입력 $/MTok | 출력 $/MTok |
|---|---|---|---|
| Claude Fable 5.2 | `claude-fable-5-2` | 8 | 40 |
| Claude Opus 5.5 | `claude-opus-5-5` | 4 | 20 |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | 2 | 10 |
| Claude Haiku 5.5 | `claude-haiku-5-5` | 0.10 (프롬프트 ≤10만 토큰) | 0.50 |
| Claude Haiku 4.5 | (레거시) | 1 | 5 |

- Batch API 50% 할인. Claude API엔 무료 티어 없음(최소 $5 충전).
- **Structured outputs: GA**, `output_config.format = {type: "json_schema", schema: ...}`, 베타 헤더 불필요. 위 모든 현행 모델 지원. `additionalProperties: false` 필수, 첫 요청 시 스키마 컴파일 지연(24시간 캐시).
- 가상 비용(19회 × 입력 2k / 출력 1k): Haiku 5.5 ≈ **$0.013**, Sonnet 5.5 ≈ **$0.27**, Opus 5.5 ≈ $0.53. (4.7 이후 모델은 신 토크나이저로 같은 텍스트가 약 30% 더 많은 토큰이 될 수 있음)
