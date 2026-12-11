# 백로그 — 일부러 미룬 일 (워크스페이스 전체)

> 이번에 하지 않고 남긴 일을 **여기 한 곳**에 모은다. 레포 3개(`inote`·`inote-server`·`inote-ai`)에 걸친 항목이 섞여 있어서 항목마다 대상 레포를 적었다.
> 2026-11-13 정리: 기능마다 흩어져 있던 후속 파일 17개와 `inote-ai/CLAUDE.md`의 "다음 할 일"을 이 파일로 합쳤다(합친 내용은 `git log`로 복구 가능 — 맨 아래 "정리하며 지운 것" 참고).

## 다른 PC에서 이어갈 때
1. 세 레포를 **같은 부모 폴더**에 받는다 (`inote`, `inote-server`, `inote-ai`). 환경변수 파일은 git에 없다 — 안전한 방법으로 따로 옮긴다(`docs/handoff/HANDOFF.md` 0절).
2. 각 레포에서 `git pull` → `inote/CLAUDE.md` → `inote/docs/handoff/HANDOFF.md` → **이 파일** 순서로 읽는다.
3. 지금 진행 중인 기능은 `docs/todo/` 안의 작업 지시서(아래 목록)에서 이어 간다. 이 백로그는 "당장 안 하는 일"이다.

**표기**: `[FE]` = `inote`, `[BE]` = `inote-server`, `[AI]` = `inote-ai`. `(출처: …)`는 그 항목이 나온 기능·PR·문서다. 사이트 글 주소는 `docs/blog/README.md` 표에 있다.

**규칙**
- 항목을 시작하면 `docs/todo/<기능>.md` 작업 지시서로 **옮기고** 여기서는 지운다. 끝나면 지시서도 지운다(포트폴리오로 건질 것은 건진 뒤).
- 새로 미루는 일은 **이 파일에만** 적는다. 기능마다 후속 파일을 만들지 않는다.
- 가치가 없어진 항목(사소한 리팩토링, 착수 조건이 없는 아이디어)은 쌓지 않고 지운다.

**살아 있는 작업 지시서**: [`admin-embeddings.md`](./admin-embeddings.md)(임베딩 관리 화면 2·3단계), [`memo.md`](./memo.md)(메모장), [`post-unpublish.md`](./post-unpublish.md)(글 임시저장 되돌리기), [`editor-tablet-check.md`](./editor-tablet-check.md)(태블릿 폭 수동 확인 — 현재 분기 표 포함), [`handoff-cleanup.md`](./handoff-cleanup.md)(handoff 문서 정리)

---

## 1. 켜기 전에·배포 전에 (조건이 걸린 것)
- [ ] ⚠️ [BE] **임베딩을 켜기 전에: 보관한 글을 비슷한 글 후보에서 제외** — `embedding-candidates.ts`의 `publicCandidatesWhere`·`readableCandidatesWhere`·`ownCandidatesWhere`와 `findSimilar`가 후보 글을 다시 읽는 조회에 `archivedAt: null`을 넣는다. 지금은 운영에서 임베딩이 꺼져 있어(`EMBEDDINGS_ENABLED=false`) 보류했지만 **켜기 전에 안 하면 보관한 글이 남에게 추천될 수 있다.** 벡터는 지우지 않고 후보에서만 뺀다. 보관·해제 때 벡터를 다시 만들지 않는 정책도 이때 확인한다. (이미 한 것: `findSimilar`의 원본 글 검사와 `public-ids` 목록 제외) (출처: 글 보관함 `docs/adr/0007-archive-posts.md` 10절, PR #13·`inote-server` #7)
- [ ] ⚠️ [AI] **채팅 API 인증** — `inote-ai`는 FE가 보낸 `user_id`를 그대로 신뢰한다. 채팅 삭제·이름 수정·연결 변경 API가 생겨서 `user_id`를 위조하면 남의 채팅을 지울 수 있다. 세션 토큰 확인 같은 검증을 별건으로 도입한다. 공개 글 API에 `userId`가 노출되는 점과 합치면 다른 사람의 대화 목록·이력을 읽을 수 있을 가능성이 크다. 후보: BE가 짧은 수명 토큰을 발급 / AI가 Better Auth 세션을 직접 검증. (출처: 채팅 업데이트 `docs/adr/0006-chat-update.md`)
- [ ] ⚠️ [FE] **LLM 답변을 에디터에 넣을 때 sanitize** — 지금은 Tiptap 스키마를 거치는 것만 믿는다. 글 상세(`PostArticle`)는 `dangerouslySetInnerHTML`로 sanitize 없이 출력하므로, LLM 출력이 HTML로 저장되는 경로가 생긴 만큼 별도 sanitize가 필요한지 검토한다. (출처: 채팅 업데이트)
- [ ] [BE] **Render 환경변수 `DATABASE_URL` 끝에 `?connection_limit=3` 적용** — PrismaClient가 2개라 BE 하나가 최대 6개 → 운영 6 + 로컬 4 = 10 ≤ 15(Supabase 세션 풀러 슬롯). 환경변수를 바꾸면 서비스가 재시작된다. 적용 뒤 Supabase SQL Editor에서 `select usename, state, count(*) from pg_stat_activity group by 1, 2`로 운영 BE의 연결 수가 줄었는지 센다(로컬을 껐을 때 9개였음, Render의 코어 수가 다르니 다시 센다). 풀이 모자라 요청이 줄 서는 일(`P2024`)이 없는지 보고 값을 조정한다. 로컬 `.env`에는 `connection_limit=2`를 이미 적용했다. (출처: DB 연결 분석 2026-10-27, 사이트 글 "고아 파일이 생겼다"의 `EMAXCONNSESSION` 절)

## 2. 인증·인프라·운영 [BE]
**빌드·배포**
- [ ] **Render 대시보드 빌드 명령을 pnpm으로 바꿀지 결정** — 지금은 `npm install --include=dev && npx prisma generate && npm run build`라서 `pnpm-lock.yaml`을 무시하고 **모든 의존성이 배포 때마다 범위 안 최신으로** 설치된다(better-auth만 정확히 고정한 상태). lockfile을 따르게 하려면 Build Command를 `corepack enable && pnpm install --frozen-lockfile --prod=false && pnpm exec prisma generate && pnpm run build`로(`render.yaml`과 같게) 바꾸고 Start Command도 확인한다. 처음 배포에서 버전이 한꺼번에 바뀔 수 있으니 로컬 lock 기준으로 올라가는지 확인한다.
- [ ] **배포 빌드 로그에서 `[deps] better-auth 1.7.12 -> 1.7.12` 확인** — `prebuild`의 `scripts/print-deps.js`가 찍는 줄. 사이트 글의 "정확한 설치 버전은 확인하지 못했다" 문장을 사실로 바꿀 근거가 된다.
- [ ] **`render.yaml`이 실제로 쓰이는지 정리** — 대시보드 설정이 우선이라 파일과 서비스 설정이 어긋나 있다. Blueprint로 연결하거나, 파일을 지우거나, 내용을 대시보드와 맞춘다.
- [ ] **고정 배포 후 구글 로그인 확인** — 새로 로그인하는 사용자와 기존 사용자 모두. `select "accountId", count(*) from account where "providerId"='google' group by 1 having count(*) > 1`로 중복 행이 또 생기지 않았는지 본다.
- [ ] **better-auth 업그레이드 절차 정하기** — 올릴 때 릴리스 노트·가이드에서 DB 컬럼 의미(예: `account.issuer`) 변경을 확인하고, 로컬에서 구글·이메일 로그인을 해 본 뒤 올린다.
- [ ] **`account.issuer` 컬럼 정리 검토** — 1.7.3 이상은 쓰지 않는다. nullable이라 해롭지 않지만 남길지 마이그레이션으로 뺄지 정한다.

**로그인 문제**
- [ ] ⚠️ **Safari에서 로그인이 안 됨 — 사용자 결정 대기, 구현하지 말 것** (2026-10-27 확인, `docs/handoff/HANDOFF.md` 66행 기준) — 운영(vercel ↔ render)이 서로 다른 사이트라 BE 세션 쿠키가 Safari에서 서드파티 쿠키로 막혀 **이메일·구글 로그인이 모두** 안 된다. 원인은 확정이다. 해결 방안은 A. Vercel rewrites 프록시 / B. 커스텀 도메인 / C. 토큰 방식 중 사용자가 고른다. 정해지면 변경 목록·환경변수·배포 순서·롤백을 먼저 정리해 보여준다.
- [ ] **`state_security_mismatch`("State not persisted correctly") 별도 확인** — 구글 로그인이 연달아 재시도될 때 한 번 찍힌 다른 에러. 중복 문제 해결 후 재현되는지 본다.

**로컬 환경**
- [ ] **로컬 개발 DB 컨테이너가 깨져 있음** — `docker compose up` 시 `RWLayer of container … is unexpectedly nil`. 데이터 볼륨을 건드리지 않고 컨테이너만 다시 만드는 방법을 정해 고친다.

**DB 연결 구조** (출처: DB 연결 분석 2026-10-27)
- [ ] **PrismaClient를 1개로 합치기** — `src/auth/auth.ts`(모듈 로드 시 생성)와 `PrismaService`(Nest DI)가 따로 만든다. `main.ts`가 `auth`를 먼저 import하는 순서와 DI 순서를 함께 정리해야 해서 범위가 크다. 합치면 풀 요구량이 절반이 된다. 합친 뒤 `auth` 쪽도 `$connect()`/종료 처리를 같이 한다.
- [ ] **트랜잭션 모드 풀러(6543)로 전환** — `DATABASE_URL`을 6543 + `?pgbouncer=true&connection_limit=N`으로, 마이그레이션용 `DIRECT_URL`(지금의 5432 풀러 주소)을 `schema.prisma`의 `directUrl`로 추가한다. Supabase 직접 연결 주소는 IPv6 전용이라 Render에서 안 붙을 수 있어 5432 풀러를 쓴다. 서버가 3개 이상이거나 BE를 여러 개 띄울 때 필요하다. **배포 순서**: ① Render에 `DIRECT_URL` 먼저 추가(현재 코드는 무시) → ② `directUrl`이 들어간 코드 배포 → ③ `DATABASE_URL`을 6543으로 변경(`start:prod`의 `migrate deploy`는 6543에서 동작하지 않으므로 ②가 먼저).
- [ ] **`start:prod`의 `PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK=1` 유지 여부 확인** — Neon 풀러 시절(2026-09-29, `1d7f34e`)에 `migrate deploy`가 락 타임아웃(P1002)으로 죽던 것을 피하려던 우회책. 지금은 Supabase 5432 풀러라 둬도 해가 없다. `directUrl` 도입 뒤 필요 없는지 확인한다.
- [ ] **개발 환경 분리** — 지금은 운영 DB가 개발 DB를 겸한다(혼자 쓰는 프로젝트라 의도한 선택). 여럿이 쓰거나 로컬 DB에 쓰기 부담이 생기면 로컬→로컬 DB, 개발 서버→개발 DB, 운영 서버→운영 DB로 나눈다. Supabase 무료 프로젝트 수 한도(BE·AI가 이미 사용)를 먼저 확인한다.
- [ ] **better-auth `session.cookieCache` 검토** — 지금은 인증이 필요한 요청마다 세션을 DB에서 조회한다(`AuthGuard` → `getSession` → `prisma.session.findFirst`). 쿠키 캐시를 켜면 조회와 연결 사용이 줄지만 세션 취소 반영이 늦어지는 부작용을 먼저 정한다.

## 3. 임베딩·검색 [BE][AI]
- [ ] [AI] **KURE 모델을 도커 이미지에 포함(굽기)** — 지금 `inote-embedder/Dockerfile`은 모델을 이미지에 넣지 않고 시작할 때 `HF_HOME=/models`로 내려받는다(로컬 측정: 새로 받는 첫 시작 약 2분, 모델이 있을 때 재시작 약 15초). `inote-ai`의 임베딩 호출 상한이 40초라 그동안 들어온 임베딩은 빠진다. 디스크가 초기화되는 호스트(Hugging Face Spaces 등)에서는 필요하고, 디스크가 유지되는 VM(Oracle 계획)이면 우선순위가 낮을 것으로 **추측**한다(배포 후 확인). 이미지 크기 한도는 확인 못 했다. 호스트가 정해진 뒤에 결정한다. 배경: 운영 호스팅 후보는 Oracle Cloud Always Free이고 배포는 아직 시작하지 않았으며 지금은 임베딩을 로컬 전용으로 돌린다(운영은 작업 큐에 남기고 로컬 워커가 처리). 비교는 `docs/kure/PLAN.md` 8절. (출처: KURE 호스팅 2026-11-03)
- [ ] [BE] **KURE 후속 BE 작업** — A7 평가용 후보 쌍 목록 스크립트(공개 글만), FE(B4)가 시작되면 계약 변경 요청 대응, C 단계(카테고리 제안·유사 글 알림)는 UX 승인 후. (출처: `inote-server` HANDOFF 2026-10-29, `docs/kure/PLAN.md`)
- [ ] [BE] **`totalPages` 계산 공통화** — `Math.max(1, Math.ceil(total / pageSize))`가 `admin-users.service.ts`와 `admin-embeddings.service.ts`에 있다. **세 번째 목록 API가 생기면 그 자리에서 공통 헬퍼로 뽑는다**(프로젝트 규칙).
- [ ] [BE] **`AdminEmbeddingsService.list` 분해** — 한 함수가 조회·AI 호출·판정·행 조립·정렬·필터·페이지·응답 조립을 한다(약 60줄). 행 조립(`NO_EMBEDDING` 폴백 포함)과 `summarize`를 순수 함수로 빼면 Prisma·AI mock 없이 테스트할 수 있다. 다음에 이 파일을 크게 고칠 때 같이 판단한다.
- [ ] [BE] **spec 3개의 `beforeEach/afterEach` 공통화** — `inote-ai-embeddings.spec.ts`·`similar-posts.spec.ts`의 `it.todo`가 채워지면 같은 fetch spy·env 복원이 spec 3개에 생긴다. 그때 공통 헬퍼로 모은다(세 번째 반복).
- 알려진 한계: 대상 글(비공개·보관·임시저장 제외)이 하나도 없으면 상태 조회를 건너뛰어 `aiAvailable`이 `true`로 나온다(실제 AI 응답 여부는 확인하지 않은 값).

## 4. 글·보관함
- [ ] [BE] **사용자 삭제·탈퇴 때 보관한 글 처리 확인** — 사용자 삭제/탈퇴 때 보관 글도 함께 지워지는지 확인한다. (출처: 글 보관함)
- [ ] [BE] **보관한 글의 이미지·AI 요약 정책** — 보관 중인 글의 R2 이미지를 어떻게 둘지, 요약을 다시 만들지. (출처: 글 보관함)
- [ ] [FE][BE] **보관 해제 시 고정 복원** — 지금은 보관하면 고정이 풀리고 복원하지 않는다. (출처: 글 보관함)
- [ ] [FE] **글 상세 "← 목록으로"의 남은 두 가지** — ① `router.push`라서 누를 때마다 브라우저 기록이 쌓인다(목록→상세→"목록으로" 뒤 브라우저 뒤로가기를 누르면 그 상세로 다시 감). `replace`로 바꾸면 줄지만 목록이 기록에 두 번 남아서 정하지 않았다. ② 기록해 둔 목록 주소가 이미 비어 있을 수 있다(예: 글이 줄어 없어진 페이지 번호). 기록 위치는 `widgets/post-list/ui/ListUrlRecorder.tsx`, 읽는 곳은 `views/post-detail/ui/BackToListButton.tsx`. (출처: 글 상세 목록으로 버튼 수정, PR #45)
- [ ] ⏸ [FE] **글 리스트 화면의 선택 기능·보관함 이동 UX를 어떻게 바꿀지 의논** — 2026-11-19 사용자가 보류했다. 메모 수정(Esc 닫기·발행 창 중 버튼 숨김, PR #47)이 끝나서 이제 시작할 수 있다. 구체적인 문제·방향은 아직 정해지지 않았고, 시작할 때 현재 동작(`PostList`의 선택 모드 `PostSelection`, 보관함 이동)부터 같이 확인한다. 화면은 한 번에 하나씩 의논한다(CLAUDE.md FE 작업 원칙).
- [ ] [FE] **`getMyPosts`·`useMyPosts`의 boolean 위치 인자를 `view`로** (2026-12-10, 비공개 탭 추가 때 refactor-advisor가 짚음) — 인자가 6개(page, pinnedPage, categoryId, q, archived, privateOnly)이고 뒤의 둘이 boolean이라 `archived`와 `privateOnly`를 동시에 true로 넘기는 불가능한 조합이 타입으로 안 막힌다. `view: "posts" | "private" | "archive"` 하나로 바꾸면 호출처(`MyPostsPage`·`NavMobile`·테스트, 약 7개 파일)가 같이 바뀌고 쿼리 키 모양도 바뀐다 — `MY_POSTS_KEY`를 쓰는 곳은 모두 접두사만 써서 무효화는 영향이 없음을 확인했다. `MyPostsPage`의 prop(`archived`·`privateOnly`)도 `view`로 바꿀지 같이 정한다
- [ ] [FE] **나의 글 계열 화면의 경로 정보가 세 곳에 나뉨** — `MyPostsPage`의 `MY_POSTS_PATH`·제목, `MyPostsTabs`의 `TABS`, `NavMobile`의 `MY_POSTS_FILTER_PATHS`(경로 리터럴 `/my-posts/private`·`/my-posts/archive`가 제품 코드 5곳씩). `widgets`는 `views`를 import할 수 없어 NavMobile이 탭 목록을 못 가져다 쓴다. 다음에 탭이 하나 더 늘면 `entities/post`에 `MyPostsView` 타입과 경로 맵을 두고 모은다. `ArchiveEmpty`·`PrivateEmpty` 마크업도 세 번째 빈 화면이 생기면 `EmptyNotice` 같은 것으로 뽑는다

## 5. 에디터 [FE]
**이미지 업로드** (출처: 에디터 이미지 업로드 `docs/adr/0002-editor-image-upload.md`, PR #8; 설계 글은 사이트 "R2 업로드 정리 전략 설계기")
- [ ] **고아 파일 정리 배치(우선순위 높음)** — 저장 안 하고 나간 업로드, 글에서 지운 이미지, 삭제된 글의 이미지가 R2에 남는다. 설계 글 5-3(참조 기반: DB 어디에서도 참조하지 않고 24시간 지난 `tmp/`·`post/` 파일 삭제)을 글 이미지에도 적용한다. 참조 판단은 **모든 글(`Post.content`)의 `<img src>`** 기준. 글 삭제 때의 이미지 삭제(`BlogService.remove`)는 2026-10-21에 끝났다.
- [ ] **관리자 사용자 삭제·회원 탈퇴 때 이미지 정리** — 위 정리는 글 삭제(`remove`)에서만 한다. 관리자가 사용자를 지울 때(글 id를 모아 일괄 삭제)와 탈퇴 때도 `post/<userId>/` 폴더(와 tmp) 삭제가 필요하다. [BE]
- [ ] **승격 실패 재시도·알림** — 복사가 실패하면 tmp 주소로 남는다(fail-open). 정리 배치가 "참조 중인 tmp"는 지우지 않지만, 영구 폴더로 옮기는 재시도 경로와 실패 건수 보고가 필요하다.
- [ ] **업로드 중 자동저장 시 이미지 유실** — 올리는 중 이미지가 있는 상태에서 자동저장이 돌면 그 자리는 저장 HTML에서 빠진다(업로드 끝나기 전 이탈 시 유실). 저장 전 업로드 완료 대기 또는 경고를 검토한다.
- [ ] **비공개 글의 이미지 접근 제어** — 공개 URL이라 주소를 아는 사람은 볼 수 있다. 서명 URL 등을 검토한다.
- [ ] **공개 URL을 커스텀 도메인으로, 본문에는 URL 전체가 아니라 키만 저장** — 개발용 `r2.dev`는 운영에 권장되지 않는다(공식 문서 확인 필요).
- [ ] **외부 이미지 URL 허용 정책** — 지금은 건드리지 않고 그대로 둔다. 허용 목록 또는 우리 R2만 허용.
- 필요해지면 (착수 조건 없음): 이미지 정렬(가운데 정렬 때 왼쪽 핸들도 검토)·캡션·alt 편집·키보드 크기 조절(접근성)·확대 보기·여러 장 동시 업로드/진행률·드래그 이동 / 독서 기록 에디터에도 이미지 삽입(`reading/` 폴더 규칙과 함께 설계)·글 썸네일을 tmp→승격 구조로 통일 / 업로드 전 리사이즈·WebP 변환·`srcset`·레이아웃 밀림 방지(원본 가로세로 크기 저장)

**이미지 크기 조절** (출처: 에디터 이미지 크기 조절 UX, PR #49)
- [ ] **크기 버튼·핸들 위치(`top-20`)가 에디터 상단 툴바 높이(약 65px)에 기댄다** — 툴바가 줄바꿈으로 높아지면 가릴 수 있다. 같은 값을 쓰는 곳이 늘면 CSS 변수로 묶는다(`ImageView.tsx`, 위 스크롤 절의 "top 80" 항목과 함께 본다).
- [ ] **크기 조절을 키보드·터치로** — 지금은 마우스 기준이고 드래그 핸들에 role이 없다(접근성, 위 "필요해지면"의 키보드 크기 조절과 같은 일).

**체크리스트(할 일 목록)** (출처: 에디터 체크리스트 1단계, PR #15)
- [ ] **마크다운 붙여넣기 `- [ ] 할 일` 변환 확인** — `markdown-paste`(marked)가 만드는 `<li><input disabled type="checkbox">`는 TaskItem이 읽는 모양(`li[data-type="taskItem"]`)이 아니라 일반 글머리로 붙고 체크박스가 사라질 것으로 **추정**한다(실제로 붙여 확인하지 않음). 확인 후 붙여넣기 변환 규칙을 추가한다.
- [ ] **체크리스트 → 글머리 목록으로 되돌리기 동작 확인** — 글머리 → 체크리스트는 툴바 버튼으로 된다(테스트 확인). 반대로 체크리스트 안에서 툴바 "목록"을 눌렀을 때의 동작은 확인하지 않았다.
- [ ] **스크린리더용 숨김 글자 한국어화** — Tiptap이 영어 문구("Task item checkbox for …")를 넣는다. TaskItem의 `a11y.checkboxLabel` 옵션으로 바꾼다.

**스크롤** (출처: 에디터 스크롤 수정 2026-10-28, `docs/devlog/fe.md`)
- [ ] **붙여넣기 직후 화면이 커서를 따라가지 않음** — 원래 코드에서도 같다. 합성 `ClipboardEvent`(text/plain 20줄, 마크다운 목록 20줄)로 재현했고 `scrollTop`이 그대로였다. 붙여넣기 처리는 `shared/ui/editor/markdown-paste.ts`(plain은 `scrollIntoView` 있음, 그 외는 `editor.chain().focus().insertContent()`). 실제 붙여넣기로 다시 확인한 뒤 원인을 조사한다.
- [ ] **모바일 키보드가 올라올 때의 동작** — 키보드가 가리는 영역과 하단 저장 바·`pb-[40vh]`의 상호작용 확인이 필요하다.
- [ ] **실제 글쓰기 화면(`/write`, `/reading` 기록 화면`)에서 직접 확인** — 로그인이 필요해 임시 페이지에서만 측정했다.
- [ ] **툴바가 더 많이 줄바꿈되는 폭에서 top 80이 충분한지** — 1280px(툴바 아래 끝 약 65px)에서만 측정했다. `sm`~`md` 폭에서 툴바가 여러 줄이면 커서가 가려질 수 있다. (`editor-tablet-check.md`와 함께 본다)

**단축키 말풍선** (출처: 에디터 단축키 말풍선 2026-11-13, PR #36)
- [ ] **H1~H4 단축키 동작 맞추기** — 단축키(Mod-Alt-1~4)는 Tiptap 기본 동작이고, 툴바 버튼은 줄바꿈으로 이어진 문단에서 누른 줄만 제목으로 바꾸는 `toggleHeadingOnLine`을 쓴다. 둘이 다르다. 단축키도 같은 동작으로 맞춘 뒤(에디터 확장에 키 바인딩 추가) 말풍선을 붙인다. 지금은 일부러 표시하지 않는다.
- [ ] **링크에 ⌘K를 추가할지** — 단축키가 없는 버튼(링크·표·콜아웃·이미지)은 기존 브라우저 툴팁만 있다. 기능 추가라 사용자가 결정한다.
- [ ] **다른 메뉴에도 말풍선** — 텍스트 선택 시 버블 메뉴(`SelectionBubbleMenu`)·표 편집 툴바(`TableToolbar`). 툴바에 버튼이 없는 단축키(번호 목록 Mod-Shift-7, 밑줄 Mod-u)는 버튼을 만들 때 같이 표시한다. 좁은 화면 `…` 팝오버와 터치 기기는 hover가 없어 붙이지 않았다.
- [ ] **브라우저에서 말풍선 모양·위치·지연(0.4초) 직접 확인** — jsdom으로는 확인할 수 없다.
- [ ] **구조**: `ToolbarButton`의 `hint={{ label, shortcut }}`와 `label`이 같은 문자열을 두 번 받는다. `hint`를 `shortcut?: string`으로 줄이면 B·I·취소선 버튼의 접근 가능한 이름이 "B" → "굵게"로 바뀌어 기존 테스트(`getByRole("button", { name: "B" })`)를 고쳐야 한다. 이름 접근성 개선과 함께 한다. 단축키 정보가 세 곳(`toolbar-shortcuts.ts`·`PostEditor.tsx`·`toolbar-items.ts`)에 나뉘어 있어 앞쪽 그룹(H1~H4·B·I·취소선)을 배열로 바꿀 때 함께 정리한다. `navigator.platform` mock이 두 테스트 파일에 방식이 다르게 있으니 세 번째가 생기면 `src/test/`로 모은다.

**글쓰기·메모 화면** (출처: 에디터 업데이트 2026-11-05, `refactor-advisor` 점검)
- [ ] **입력 없이 나가는 임시 저장 PATCH** (2026-11-05 발견, 보류, 기존 동작) — `/write`로 새 글을 열면 `POST /blog/posts/draft` 직후 아무것도 입력하지 않았는데 약 1.5초 뒤 `PATCH /blog/posts/:id`가 한 번 더 나가고 "임시 저장됨"이 뜬다. 원인(코드 추정, 네트워크 탭 미확인): `WritePostForm.tsx`의 `skipNextAutosave`가 effect를 한 번만 건너뛰는데, draft 로드 커밋에서 그 플래그가 먼저 소비되고 이어서 `setTitle/setCategoryId/setContent` 반영으로 재실행되면 값이 바뀐 경우 타이머가 걸린다. 바뀌는 후보: ① 새 글의 `categoryId`가 `""` → 첫 카테고리 id, ② 에디터가 빈 내용을 `<p></p>`로 정규화. 데이터 손상은 없고 호출 1회 낭비다. 순서: PATCH body의 `categoryId`·`content` 확인 → 실패하는 테스트로 재현(MSW) → "마지막 저장/불러온 body"와 같으면 PATCH 생략.
- [ ] **`shared/lib/slot-actions.ts` 모듈 레벨 가변 상태** — 테스트 간 상태가 샐 수 있다. (A) 테스트용 reset 함수, 또는 (B) `app` 레이어 Context Provider로 이동(구조 변경이라 사람이 정한다). 사용처 5곳이라 당장은 유지.
- [ ] **글쓰기 "저장"으로 발행 창이 뜰 때 메모 패널이 이미 열려 있으면 그대로 열려 있다** — 메모 버튼만 숨기고(PR #47) 열린 패널은 건드리지 않았다. 발행 창이 열릴 때 패널도 닫을지 사용자가 정한다(`MemoPad`의 `hidden` 속성, `WritePostForm`).
- [ ] **모달 감지(`shared/lib/modal-layer.ts`)는 `data-slot="sheet-content"`·`"dialog-content"`와 `aria-modal`에 기댄다** — 메모장이 Esc를 앞에 있는 모달에 넘기려고 쓴다. 새 모달 컴포넌트를 만들 때는 이 선택자에 걸리는지 확인한다(안 걸리면 메모장이 그 모달보다 먼저 닫힌다). `Dialog` 경로는 단위 테스트만 있고 실제 컴포넌트로 확인하지 않았다(`Sheet`·발행 창은 `WritePostForm.test`로 확인). (출처: 메모 UX 수정, PR #47)
- [ ] **오른쪽 헤더 버튼(알림 벨·☰) 테두리** — 왼쪽 ghost 아이콘 버튼과 모양이 다르다. 맞출지 사용자가 정한다(`DraftNotificationBell`).
- [ ] **공용 시트 닫기 버튼의 스크린리더 이름이 영어 "Close"** (`shared/ui/sheet.tsx`), **`ToolbarMoreMenu` 팝오버의 키보드 이동·포커스 관리**는 점검하지 않았다.
- [ ] **`useMemoDraft`의 `status`·`loadFailed`와 `MemoSaveStatus` 공개 export가 UI에서 안 쓰인다**(테스트만 사용) — 저장 상태 표시·불러오기 실패 안내를 만들지 정하고, 안 만들면 걷어낸다(`docs/todo/memo.md`).
- [ ] **`useMemoDraft`는 `target`이 마운트 동안 바뀌지 않는다고 가정**(effect 의존성에서 뺌, eslint-disable) — 독서 기록 메모를 붙일 때 같은 컴포넌트가 target만 바꿔 재사용되면 `target.type/id`를 의존성에 넣는 방식으로 다시 검토한다.
- [ ] JS 미디어쿼리 문자열이 Tailwind 분기점과 따로 적혀 있다(`MemoPad.tsx`의 `(min-width: 1024px)`, `PostEditor.tsx`의 `(max-width: 639px)`). 세 번째가 생기면 `shared/lib`에 모은다.

## 6. 채팅·AI [FE][AI]
**채팅 업데이트 1차 (결정·계약 승인됨, 구현 미착수 — 2026-11-13 코드로 확인)**
- [ ] [AI][BE][FE] **채팅 업데이트 1차** — 세션 구조 개편(채팅을 글과 독립된 개체로, 글 화면에서 가장 최근 채팅을 열고 자동 연결), LLM이 글 읽기(본문 전송), "글에 넣기", 채팅 이름(AI가 1회 생성 후 수정)·삭제, 연결 변경. 구현 순서는 `inote-ai` → `inote-server` → FE. 결정·계약은 `docs/adr/0006-chat-update.md`, 레포별 인수인계·프롬프트와 11개 체크리스트는 `docs/handoff/chat-update/README.md`. 확인한 근거: FE에 "글에 넣기"·연결 UI 코드가 없고, `inote-ai`에 이름 수정 API·연결 컬럼·제목 생성이 없다. 시작할 때 `/start`로 작업 지시서를 만들고 `chat-update/` 문서를 지시서로 흡수한다. (세션별 동시 진행(PR #21)은 이 작업의 상태 구조 변경 일부를 FE 훅 범위에서 앞당긴 것이다.)

**채팅 업데이트 후속** (출처: 채팅 업데이트 기획 2026-10-23 — 1차 범위에서 일부러 뺀 것, `docs/adr/0006-chat-update.md`)
- [ ] **채팅 이미지 첨부 + AI 이미지 분석** — 비전 모델 가용성·품질(특히 한국어)이 가장 큰 변수라 마지막으로 미룬다. 착수 전 Groq 문서로 비전 모델부터 확인한다. 이미지는 `inote-server`의 `/uploads/image`(R2)로 올리고 URL만 AI에 전달(Vercel 요청 본문 4.5MB 제한), 메시지에 URL을 jsonb로 저장해 다시 열어도 보이게 한다. 이미지 첨부 요청에서만 비전 모델을 쓰고 평소엔 기존 모델을 유지한다. 한도(안): 메시지당 3장·장당 5MB, 모델 한도 확인 후 확정.
- [ ] **채팅에서 "넣어줘"라고 말하면 AI가 글에 넣기** — 1차는 답변마다 "글에 넣기" 버튼(글 맨 아래 추가). 말로 하는 방식은 `inote-ai`가 에디터 조작 명령(도구 호출)을 돌려주는 구조가 필요하고 1차의 삽입 동작을 호출하는 형태로 얹는다. (`inote-ai` 이전 계획의 "7. 에디터에 삽입 tool-call"과 같은 일)
- [ ] **선택 영역 AI 수정** — 글에서 문단을 선택하고 "이 부분 간결하게" 요청 → 제안을 보여주고 "적용/취소"로 승인. 전체 재작성 없이 선택 영역만 대상. 제안 표시를 diff로 할지 미리보기로 할지 미정.
- [ ] **채팅을 글 외 대상에 연결** — 할 일·독서·일지. 1차는 글만. 서버 모델은 `대상 종류 + 대상 id` 범용 구조라 UI만 추가하면 된다(일지는 "준비 중").
- [ ] **채팅 패널에서 글을 검색해 연결** — 1차는 글 화면에서 "이 글에 연결/해제"만. 임의의 글을 고르려면 글 선택 UI와 권한 처리(남의 글 포함)가 필요하다. 한 채팅을 여러 대상에 연결(N:M)은 필요가 생기면 확장한다.
- [ ] **`inote-ai`의 "초안 작성" 기능 정리 또는 활성화** — `/chat/stream`에 `can_draft=true`일 때 `start_draft` 도구로 AI가 글 초안을 스트리밍하는 서버 코드(`draft_start`/`draft_text`/`draft_done`/`draft_failed` 이벤트)가 있으나 FE는 호출하지 않는다(2026-10-23 검색 기준). 살려서 "AI가 글 써주기"로 확장할지, 쓰지 않으면 서버 코드를 정리할지 결정한다. 과거에 쓰다 뺀 이력인지는 git 로그로 확인 필요.
- [ ] **글 본문 전송 비용 최적화** — 1차는 매 메시지마다 최신 본문을 전송한다(길이 상한만 있음).

**"넣어줘" 자동 흐름** (목표: 채팅에서 "넣어줘" → "글을 새로 작성해드릴까요?" → 새 글 화면으로 자동 이동(채팅 유지) → 제목·본문이 채워짐. 2026-10-28 조사, ADR 0006 확인 전의 분석이라 채팅 개편 이후 재확인 필요)
- 조사한 사실: AI 서버의 `start_draft`·`draft_*` 이벤트는 구현돼 있으나 FE가 `can_draft`를 보내지 않고 `{text}` 이벤트만 읽는다. 에디터에 값을 넘기는 통로가 없다(FSD상 채팅 위젯과 글쓰기 기능은 서로 import 불가 → `shared`의 중간 매개체 필요). `/write`는 이어 쓸 draft가 있으면 선택 모달이 먼저 떠서, 자동 흐름은 FE가 draft를 직접 만들고(`POST /blog/posts/draft`) `/write/{id}`로 바로 이동해야 한다(`WritePostForm.tsx`). 서버 도구가 글쓰기 화면 전용 설계(`can_draft`)라 다른 화면에서 받으려면 설계 확장이 필요하다.
- 미결정(사용자가 답하지 않음) — 제안: ① 확인 질문은 FE 확인 카드 [새 글로 작성][취소] ② 서버가 제안만 보내고 수락 후 본문 생성(`inote-ai` 변경 필요) ③ 새 글 세션 전환을 건너뛰고 현재 대화 유지 ④ 에디터 반영은 완료 후 한 번에(실시간 채우기는 미완성 마크다운을 Tiptap에 계속 넣어야 해서 어려움) ⑤ 이미 `/write`에 있을 때 항상 새 글인지 편집 중인 글에 넣을지 ⑥ 로그인 사용자에게만 제공할지.
- 단계 제안: 1단계(서버 변경 없음) `/write` 화면에서만 `can_draft`를 켜고 `draft_*`를 에디터에 반영 → 2단계 다른 화면에서 확인 카드·자동 이동·대화 유지.

**할 일·독서·글쓰기 자동 구별** (새로 정할 것)
- "학습"이 아니라 **도구 설계 + 예문 평가**로 푼다: `create_todo`·`start_reading_log`·`start_draft` 같은 도구를 모델이 고르게 하고(function calling) 예문 평가 세트로 정확도를 잰다(`start_draft`·`scripts/eval_draft_intent.py`가 이미 같은 구조). 순서: 도구 정의(설명·인자) → 평가 세트(애매한 경우 포함) → 정확도 확인 → 확신이 낮으면 되묻기 → **사용자 확인 후 실행**. 주의: 독서 기록과 글쓰기는 경계가 겹침(책 감상문), 필수 인자(기한·책 제목) 환각 방지, 비공개 글을 외부 LLM(Groq)에 보낼 때의 정책. 파인튜닝은 예문·도구 설명을 다듬어도 안 될 때만 검토한다.

**`inote-ai` 기능 순서 중 남은 것** (출처: `inote-ai/CLAUDE.md` "다음 할 일 — 블로그 LLM 기능 진행 순서" 2026-09-11, 1~5·3.5번은 완료)
- [ ] [AI] **웹 검색 도구 추가** — Groq `compound-beta` 연동.
- [ ] [BE][AI] **오래된 draft 정리 배치** — `inote-server`에 매일 00시 크론(`@nestjs/schedule`, 인프로세스 크론으로 충분): `publishedAt IS NULL`이고 `createdAt` 기준 2일 지난 `Post` 삭제 → 삭제된 postId 목록으로 `inote-ai`를 호출(고정 시크릿 헤더)해 그 글들의 대화 기록도 삭제. 2026-09-11 재검토 결론: 빈 draft가 DB에 쌓이는 문제는 draft를 없애지 않고 **이 배치로 오래된 draft를 주기적으로 정리**하는 것으로 풀기로 했다(저장 전 채팅을 로컬에만 두는 대안은 새로고침 때 글 내용과 채팅이 함께 날아가서 기각). 즉 이 항목이 그 결론의 후속이다. 코드에 이미 구현됐는지는 확인 필요하고, 이미지 고아 파일 정리 배치(5절)와 하나로 합칠지도 그때 정한다.

**스트리밍 품질·측정** (출처: 진로·기능 정리 2026-10-28)
- [ ] [FE] **스트림 끊김·부분 청크 파싱 테스트 보강** — `useChatMessages`는 테스트가 거의 없었다(세션별 동시 진행 작업으로 일부 늘었는지 확인 필요).
- [ ] [AI][BE] **측정·평가 수치를 표로 남기기** — 도구 선택 정확도, 검색 정확도(recall@k 등)를 표로(KURE 평가 세트 A7·`docs/learning/SEARCH_EVALUATION.md`와 연결), 응답 지연·토큰 사용량 로그(BE 모니터링 계획 `inote-server` ADR 0002와 연결). 지금은 스트림 취소·끊김 복구 없음, 평가 결과 수치 정리 없음, 검색 품질 평가 세트 없음, 지연·토큰 비용 측정 없음이다. 과정은 `docs/portfolio/`와 사이트 글로 남긴다.
- 서버리스 제약으로 지금 못 하는 것: 새로고침·탭 닫기 때 진행 중이던 답변 이어받기(서버가 생성을 연결과 분리해 들고 있어야 함), 백그라운드 생성·재시도 큐. `inote-ai`를 상시 서버로 옮기거나 별도 워커를 둘 때 다시 검토한다.

## 7. 메모 [BE][FE]
(출처: 메모 `docs/todo/memo.md`의 2~4차, `inote-server` PR #12·#18·#20)
- [ ] [BE] **동시에 `POST`하면 10장 상한을 넘을 수 있다** — `count`와 `create`를 한 트랜잭션에 묶었지만 기본 격리 수준(Read Committed)이라 같은 대상에 거의 동시에 두 요청이 오면 둘 다 9장으로 읽어 11장이 된다. 개인 앱의 UX 상한이라 허용했다. **실측(2026-11-10)**: 같은 대상에 POST 14개를 동시에 보내면 201이 12개(실제 12장 저장), 409가 2개였다. 보장이 필요해지면 `Serializable`(실패 시 재시도·409 매핑) 또는 대상 행 잠금(`SELECT ... FOR UPDATE`/advisory lock)을 사람이 정한다.
- [ ] [BE] **general 판정 한 곳으로** — `=== 'general'` → `GENERAL_TARGET_ID` 판정이 서비스 `create`·`targetWhere` 두 곳과 DTO 검증에 있다. 세 번째 사용처가 생기면 `memo-target.ts`에 `resolveTargetId(type, id?)`로 모은다. `targetTitles`·`assertOwnTarget`·`findGroups`의 SQL 문자열 키(`CASE ... || ':' ||`)·`groupConditions`가 post/reading 두 종류를 하드코딩하는 것도 같은 뿌리라, 메모 종류가 세 번째로 늘 때 종류 → (조회 delegate, 오류 문구) 테이블로 묶고 함께 고친다.
- [ ] [BE] **`memos.service.spec.ts`가 800줄에 가깝다** — 다음에 크게 고칠 때 메서드별 파일로 나눈다.
- [ ] [BE] **그룹 조회 인덱스** — `GROUP BY`·`MAX(updatedAt)`로 정렬하는데 지금 인덱스는 `@@index([userId, targetType, targetId])`뿐이라 사용자당 메모가 수천 장이 되면 느려질 수 있다. 개인 앱 규모에서는 문제없다고 보고 두었고, 느려지면 `(userId, updatedAt)` 인덱스나 그룹 요약 컬럼을 검토한다(스키마 변경 → 마이그레이션, 사람이 정한다).
- [ ] [BE][FE] **한 그룹의 메모는 최대 10장이라 응답에 전부 담는다** — 상한이 늘면 그룹 안 페이지네이션이 필요하다.

## 8. 문서·정리
**다른 PC에서 처리하기로 한 것 (2026-11-13 사용자 결정 — 이 PC에서는 하지 않음)**
- [ ] ⚠️ [FE] **이 PC의 로컬 `main`에만 있는 할일 탭 커밋 4개를 살릴지 결정** — 이 커밋들은 `origin`의 어떤 브랜치에도 없다. **`inote` 레포의 이 PC 로컬 `main`에만 있어서 다른 PC에서는 볼 수 없다.** 커밋: `c15b309` 한국 날짜 헬퍼(`todayKst`·`addDays`·`formatDayHeader`), `2320cbc` MSW 브라우저 워커와 할일 가짜 서버(개발 전용), `a9ef883` 할일 페이지를 탭 구조로 바꾸고 "오늘의 할일" 탭 구현, `6a38a63` 할일 기능 기획 결정 기록과 API 계약. 원래 브랜치 `feat/todo-redesign`(브랜치 이름으로 보아 할일 목록 재설계 작업)은 이 4개 위에 `eec1c70`("다른 PC에서 이어가기 안내와 최근 작업 현황을 handoff에 추가") 하나가 더 있었고, 2026-11-13에 "병합 안 된 브랜치는 버린다"는 결정에 따라 로컬·원격 모두 삭제했다. 다른 브랜치에는 이 커밋들이 없는 것을 `git branch --contains`로 확인했다. **살리려면 이 PC에서**: `git branch backup/todo-redesign eec1c70`(`eec1c70` 객체는 아직 로컬에 있다) → `git push origin backup/todo-redesign`. **버리기로 하면** 로컬 `main`을 `origin/main`에 맞춰도 된다. 로컬 `main`을 되돌리거나 이 PC를 정리하기 전에 결정한다. (`/start`·`/wrap`의 점검이 "로컬 main이 origin/main보다 4커밋 앞섬"으로 계속 경고한다.)
- [ ] **Cursor 규칙을 작업 지시서 모델에 맞출지 결정** — [ADR 0008](../adr/0008-direction-and-working-model.md)은 세션 인수인계를 작업 지시서가 맡는다고 하는데, `inote-server/.cursor/rules/*handoff*.mdc`는 「현재 상태」를 매번 갱신하라고 요구해 두 모델이 겹친다. 바꾼다면 `handoff-session.mdc`·`qa-handoff.mdc`·`cursor-role.mdc`·`be-context.mdc`와 `inote-server/docs/CURSOR.md`를 함께 고친다. 지금은 `inote-server/docs/handoff/HANDOFF.md`의 "규칙" 부분이 그대로라 규칙끼리 어긋나지는 않는다. Cursor는 QA·리뷰 담당이다(`inote/CLAUDE.md` 협업 규칙).
- 10절의 **운영 확인 항목**(cron-job 활성화, Neon 삭제 여부, 카테고리 이동 BE 운영 배포 등)도 다른 PC에서 확인할 예정이다.

- [ ] **`docs/kure/` 위치 정리** — `PLAN.md`(설계)·`HANDOFF.md`(인수인계)·`DOCKER-SETUP-GUIDE.md`(세팅)가 한 폴더에 섞여 있다. `adr/`·`handoff/`·`runbooks/`로 나눌 수 있지만 **`inote-server/CLAUDE.md`가 `inote/docs/kure/HANDOFF.md`·`PLAN.md` 경로를 가리키므로** 옮길 때 그 링크도 같이 고친다. `docs/kure/HANDOFF.md`의 "브랜치 `docs/kure-handoff`, main 병합 전"은 이미 PR #3으로 병합돼 낡았다.
- [ ] [FE] **코드 안의 `inote-blog` 문자열** — `DesktopChatPanel.tsx`의 localStorage 키(`inote-blog:llm-panel-width` 등)와 `MandalartGrid.tsx` 화면 문구. 키를 바꾸면 저장된 패널 너비가 초기화된다.
- [ ] **문서 안의 `src/...` 경로를 `apps/web/src/...`로 통일** (2026-09-10 모노레포 전환 후 남은 정리).
- [ ] [BE] **`DEV_LOG.md` 전체를 레포에 둘지** — `docs/devlog/be.md`로 이름이 바뀐 개발 로그를 레포에 둘지, `docs/archive/`로 보낼지, 사이트에만 둘지(최근 항목만 남기고 앞부분을 archive하는 절충도 가능). `docs/learning/LEARNING.md`(1,764줄)가 이전 Notion 원본과 같은지도 확인해 같다면 레포에서 뺀다(학습 문서의 사이트 이전은 별도 단계).
- [ ] [FE] **README의 "구현된 기능" 한 줄**은 기능이 늘면 같이 고쳐야 한다 — 길어지기 전에 devlog 링크로만 두는 것도 고려한다.
- [ ] [FE] **"마우스에서만 숨기고 포커스·hover 때 보인다" 클래스 묶음 5곳 상수화** — `[@media(hover:hover)]:opacity-0 focus-visible:opacity-100 group-hover:opacity-100`이 `TodosPage.tsx`(삭제 버튼)·`PostOutline.tsx`·`PostMover.tsx`·`CategoryManager.tsx`(2곳)에 복붙돼 있다. 이미 갈라졌다: `TodosPage`만 `group-focus-within:opacity-100`이 없다(행 안의 다른 요소에 포커스가 있을 때 버튼이 안 보임, 버튼 자체에 포커스가 가면 보인다). 합치기 전에 이 동작 차이를 정하고, `TodosPage.test.tsx`·`PostOutline.test.tsx`가 클래스 문자열로 검증하는 부분도 같이 바꾼다. 이 파일들을 다시 건드릴 때 한다. (출처: Impeccable 점검 커밋 전 리팩토링 점검, 2026-11-26)
- [ ] [FE] **테스트의 `useSession` mock·캐스팅 헬퍼** — `vi.mock("next/navigation")`이 17개, `vi.mock("@/shared/lib/auth-client")`가 19개 테스트 파일에 있고 `as unknown as ReturnType<typeof useSession>` 캐스팅이 31곳이다. `vi.mock`은 호이스팅 때문에 헬퍼로 못 옮기므로 `src/test/`에 캐스팅·반환값 구성만 맡는 `mockSession()` 같은 헬퍼를 두는 방식이다. 25곳 이상을 건드리니 그 폴더의 테스트를 다시 고칠 때 한다. (출처: 같은 점검)
- [ ] [FE] **전체 `pnpm test`가 부하일 때 에디터 테스트에서 간헐 실패한다** (2026-12-10 관찰) — 에디터의 선택·서식 테스트(`PostEditor.bubble-menu`·`strike`·`inline-code`)와 메모 훅 테스트가 5초 타임아웃에 걸린다. 에디터 폴더만 돌려도 3번 중 1번 실패했고(변경 없는 `origin/main`과 동일한 코드), 병렬 워커를 줄이면(`pnpm vitest run --maxWorkers=4`) 전체 2번 모두 통과했다. 머신 부하(Cursor·다른 dev 서버)와 병렬 수의 영향으로 보인다. 원인 후보: 에디터 테스트 한 건이 무거움(선택·서식 반복), `vitest.config`의 `testTimeout`·`maxWorkers`. 안정화하려면 `maxWorkers` 상한을 두거나 무거운 테스트의 타임아웃을 올린다 — 사용자가 정한다
- [ ] [FE] **나의 글 화면 테스트의 카테고리 픽스처·MSW 묶음** (2026-12-10) — `NavMobile.test`의 `CATEGORY`와 `serve`(`/posts/mine` + `/categories`)가 `MyPostsPage.test`와 거의 같은 두 번째 사본이다. `MyPostsPage.test` 안에서는 `useSession` mock `beforeEach`가 3번 반복된다. 카테고리 비슷한 객체는 `PostOutline.test`·`CategoryManager.test`·`PostMover.test`에도 있다. 세 번째로 같은 묶음이 필요해지면 `src/test/fixtures/`에 `makeCategory`를, `src/test/`에 서버 묶음을 둔다(위 `useSession` mock 항목과 같은 시점에)
- [ ] [FE] **`ReadingLogList.test.tsx`의 `makeLog` 팩토리** — 지금은 복사본이 1개라 그대로 둔다. 다른 테스트가 `ReadingLog`를 만들 일이 생기면 `test/fixtures/reading-logs.ts`로 옮긴다(`test/fixtures/`에는 `posts.ts`·`memo.ts`가 있다). (출처: 같은 점검)

## 9. 하지 않기로 한 것 (다시 꺼내지 않기 위한 기록)
- **글 상세 화면에서 작성자가 바로 체크하고 저장(체크리스트 2단계)** — 2026-10-27 사용자 결정으로 하지 않는다. 상세의 체크박스는 보기 전용이고 체크는 수정 화면에서 한다. 다시 하게 되면: 본문 HTML에서 n번째 체크 항목의 `data-checked`·`checked`만 바꾼 새 HTML을 `PATCH /blog/posts/:id`에 `{ content }`만 보낸다(`publish` 없이 — `lastEditedAt`·AI 요약은 안 바뀌어 BE 변경은 필요 없을 가능성이 크지만 실제로 확인한 적은 없다). 다른 탭의 오래된 자동 저장이 체크 상태를 덮어쓸 위험이 있다.
- **에디터 체크리스트 드래그 순서 변경** — 사용자 결정으로 제외(별도 드래그 핸들 확장이 필요).
- **채팅 답변 도중 새 대화 시 MQ(큐) 도입** — 2026-10-28 검토 후 도입하지 않기로 했다. (가) 다음 질문 대기는 브라우저 배열로 충분, (나) 이전 답변을 백그라운드에서 완성하려면 생성과 연결을 분리하는 큐·워커가 필요한데 `inote-ai`가 Vercel(서버리스)이라 상시 워커를 둘 수 없다. 대신 세션별 동시 진행(PR #21)으로 풀었다. 응답을 기다릴 필요가 없는 진짜 비동기 작업이 생길 때 다시 꺼낸다.

## 10. 운영 확인·안정화·`inote-money` (HANDOFF에서 옮김, 2026-11-13)
**운영 확인 (사람이 한다 — 2026-10-07·10-29 기준이라 이미 했을 수 있다. 확인되면 지운다)**
- [ ] [BE] **카테고리 이동(#8) BE 운영 배포 여부** — BE PR #8은 병합, 운영 DB 마이그레이션은 적용됨. 배포는 **BE 먼저, FE 나중**.
- [ ] [BE] **Render `INOTE_AI_URL`이 Vercel AI 주소인지 확인** — 옛 Render AI 주소면 글 삭제·탈퇴 시 AI 세션 삭제가 조용히 실패한다.
- [ ] [AI] **Vercel(AI)에 `KAKAO_REST_API_KEY`가 있는지 확인** — 없으면 책 검색이 조용히 실패한다.
- [ ] **cron-job.org "Inote Server" 작업 켜기**(10분 간격, `/api/v1/health`) — Render 월 750시간 한도가 거의 차 있으니 이 작업 1개만 둔다.
- [ ] [AI] **운영 FE에서 AI 채팅 확인** — 기존 대화 이력(세션 5건)이 보이는지, 새 메시지가 저장되는지, Vercel AI 로그에 에러가 없는지.
- [ ] [FE] **로그인한 운영 화면에서 확인**(10/7 작업은 비로그인으로만 확인함): ① 글 상세 `학습 > AI`가 나의 글 목록 링크인지(남의 글·비로그인은 글자만) ② 사이드바 폴더 줄 오른쪽 external-link 버튼 ③ 목록 카드 경로 배지 ④ 카테고리 관리 '글 이동' 탭이 글로 채워지고 드래그로 옮겨지는지(드래그는 자동 테스트 불가) ⑤ 글 이동 탭의 폴더 추가(최상위·하위, 중복 이름 안내, 새 폴더로 끌어놓기) ⑥ 목록 카드에서 작성자 클릭 → `/users/[id]`(제목만 클릭되는지, 그 페이지의 검색·페이지네이션) ⑦ 작성자 페이지의 카테고리 목록(공개 글 수, 필터, 비공개만 있는 카테고리는 안 보임) ⑧ 남의 글 상세에서 왼쪽이 그 작성자의 카테고리로 바뀌는지, 내 글이면 내 카테고리인지, 작성자 이름 클릭(남 → `/users/[id]`, 내 글 → `/my-posts`) ⑨ 사이드바 이동 아이콘이 호버할 때만 나타나는지 ⑩ 표 열 너비(`/write`에서 열 경계 끌기, 최소 너비 → 저장 후 상세·재수정에서 유지, 크게 넓히면 상세 카드 안에서 가로 스크롤) ⑪ 콜아웃이 든 글의 수정 화면(`/write/[id]`)에서 콘솔·오버레이에 flushSync 오류가 없는지. 그리고 `/write`의 **표 편집 툴바**(표 삽입, 행·열 추가/삭제, 드래그로 여러 칸 선택 → 병합/분할, 표 삭제, 저장 후 병합 유지, `/reading/write`도 같은 에디터).

**안정화 후 정리** (문제가 없는 것을 며칠 확인한 뒤에)
- [ ] [BE] BE 프로젝트의 `ai` 스키마(합치기 시도 사본) 삭제, Neon 두 DB 삭제(백업 `~/inote-backups/2026-10-02/` 보관 후), 쓰지 않는 Supabase 프로젝트 삭제.
- [ ] Supabase 비밀번호 로테이션(BE 프로젝트는 한 번 노출된 적 있음). 바꾸면 Render·로컬 `.env`를 같이 갱신한다.
- [ ] [AI] AI 프로젝트의 **1주 미사용 일시중지 방지** — cron-job으로 AI `/health/db`(내부 시크릿 헤더 필요)를 주기 호출.
- [ ] [AI] `render.yaml`·`runtime.txt` 삭제(더 이상 쓰지 않음), README·CLAUDE.md의 DB 정보가 최신인지 확인.

**보안·설계 (사람 승인 후 진행 — AI가 임의로 정하지 않는다)**
- [ ] 운영 Swagger(`/api/docs`) 공개 범위, Cloudflare R2 설정(이미지 업로드), Render 750시간 한도 대응(낮 시간대만 핑 vs 유료). AI 요청자 검증은 1절 "채팅 API 인증".
- [ ] [BE] **BE를 Vercel(NestJS zero-config)로 옮길지 결정** — 필요한 조정: 시작 시 migrate를 빌드 단계로, 업로드 4.5MB 제한, Prisma `binaryTargets`, 풀러.

**`inote-money`** (같은 BE를 쓰는 자산관리 FE, `https://inote-money.vercel.app`) — 변경이 필요하다고 했고 **구체 범위는 사용자가 정한다**
- [ ] 인프라가 바뀌었으니 점검한다: 배포 환경의 `NEXT_PUBLIC_API_URL`이 현재 BE(Render)인지, 로그인·가계부·주식·미니게임이 새 DB(Supabase)에서 정상인지. `CLAUDE.md`의 기술 스택·배포 전략 표가 낡았다(DB를 Neon, Render를 "영구 무료"로 적음 → Supabase, 월 750시간 한도로 정정, "현재 단계"·"미결정 항목"도 갱신). BE의 `trustedOrigins`에는 이미 `https://inote-money.vercel.app`이 있다.
- [ ] 모바일 앱(`apps/app`, RN+WebView)은 별도 협업 모드(사람이 코딩, Claude는 가이드)이고 `inote-money/CLAUDE.md`의 "모바일 앱" 절이 기준이다. 로그인 쿠키 교환 방식은 BE 쿠키 정책(`SameSite=None; Secure`, `NODE_ENV=production`)과 맞물린다.

**카테고리 경로 작업의 남은 것 (2026-10-07)**
- [ ] [BE] **BE 테스트를 사용자가 직접 작성** — 목록은 `inote-server/src/blog/blog.service.spec.ts`의 `TODO(테스트)` 주석: 상세 `categoryPath`, 목록 `categoryPath`(`withCategoryPaths`), category 필터의 하위 포함(`categoryFilter`, 검색과 합칠 때 `AND`), 내 글 목록(`findMyOutline`), 작성자별 공개 글 목록(`findAll`의 `userId`+`author`+`categories`·`categoryCounts`), 다른 사람의 글 상세 트리(`findUserOutline`). 전체 `it.todo`는 124개이고 각 spec 맨 위 주석에 준비·약속·함정이 있다.
- [ ] [FE] **내 글을 열었을 때 왼쪽 목록**은 아직 '내 카테고리 + 전체 공개 글(+내 비공개 글)'이다. 남의 글처럼 '내 글만'으로 정리할지는 정하지 않았다(요청 없음).
- [ ] [FE][BE] **미결정: 사이드바 개수** — 내 글 사이드바·카테고리 관리의 개수는 직속 글만 센다(작성자 페이지·남의 글 상세는 하위 합계라 서로 다르다). 상위 카테고리를 하위 합계로 보여줄지(FE에서 합산, BE 변경 없음) 사용자가 정한다.
- [ ] [FE] 글 상세 사이드바(카테고리·목차) 접기는 **독서 기록 상세에는 아직 없다**. 카테고리 이동에서 이름 중복을 미리 검사해 드롭을 막는 것도 후속이다(지금은 BE가 409를 돌려주고 FE가 처리한다).

**기타**
- [ ] Notion `Inote-server` 하위 페이지 5개(DB 문서, API 문서, devlog, 학습 노트, planning)가 낡았다(2026-10-02 기준) — 정리하거나 버린다. 포트폴리오 사이트(`portfolio-site`)는 **사용자가 직접 수정 중이라 건드리지 않는다.**

## 정리하며 지운 것 (2026-11-13) — 추적용
합친 파일: `inote/docs/todo/`의 `archive-posts`·`chat-update`·`editor-image-upload`·`editor-scroll`·`editor-shortcut-tooltip`·`editor-task-list`·`kure-hosting`·`write-autosave-redundant-patch`·`write-editor-refactor-followups`·`readme-update`·`docs-cleanup`·`feature-backlog-and-direction`·`chat-concurrent-streams-qa`, `inote-server/docs/todo/`의 6개 전부, `inote-ai/CLAUDE.md`의 "다음 할 일" 미완료 항목. 이 정리 커밋 **직전**에 원문이 있다(`git log -- docs/todo/<파일>`로 찾는다).

일부러 옮기지 않은 항목과 이유:
- 글 보관함 "후보": 휴지통, 자동 보관 규칙, 보관함 개수 뱃지, 일반 검색에 보관 글 포함 옵션, 일괄 처리 상한(100개) 조정 — 착수 조건이 없는 아이디어. 필요해지면 다시 쓴다.
- 사소한 P2 리팩토링: 필터 값 한 곳 정의, spec 주석의 "구현 예정" 표현, `shortcut.ts` 상수 정리, `FloatingPanel`·`MemoBottomSheet` 헤더 마크업 중복, `MEMO_AUTOSAVE_MS` export 위치, 메모 캐시 prefix 상수, `GENERAL_TARGET_ID`가 빈 문자열인 점(DTO가 `@IsNotEmpty`로 막아 문제 없음).
- 이미 끝났거나 무효가 된 것: FE `.env.local`이 운영 BE를 가리키는 점의 README 안내(README에 반영됨), cron-job·AI 서버 위치 확인(2026-10-29 확인 완료), 보관함 "배포 순서 지키기"(배포 완료), `inote-ai` README의 cron-job.org 등록 TODO(Render → Vercel 이전으로 무효), 체크리스트 "진행률 표시"·"독서 상세 화면 테스트".
- HANDOFF에서 옮기지 않은 것: 통합 테스트 대상 DB 정하기(개발 DB `scripts/dev-db.sh`가 생겨 해소), VS Code의 `categories.rename.spec.ts` 빨간 밑줄(CLI 오류 0개), 개발 서버 첫 화면이 느리다는 메모, `PostMover`/`buildOutline` 폴더 트리 코드 일부 중복, 표 편집 툴바가 바로 위 문단을 가린다는 메모.
- 방향 문서(`feature-backlog-and-direction`)의 결정 부분은 `docs/adr/0008-direction-and-working-model.md`로 옮겼다.
