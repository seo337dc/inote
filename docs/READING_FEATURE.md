# 독서 기능 기획 — 시각화된 독서 블로그 (초안)

> 2026-12-08 작성. **아직 코드로 구현된 것은 없다.** 기획 방향은 사용자가 정했고(Gemini와 의견 교환 후),
> 아래 스키마·API·단계는 Claude가 실제 코드(`inote` / `inote-server` / `inote-ai`)를 확인하고 만든 **제안**이다.
> "남은 결정"이 정해지고 API 계약이 승인되기 전에는 구현을 시작하지 않는다.

## 방향

책을 출발점으로 스토리·배경 조사·해설을 블로그 글처럼 정리하고, 이해를 돕는 AI 삽화를 본문에 넣는다.

### 핵심 사용 흐름 (예: 셜록 홈즈 『네 명의 서명』)

1. **책 등록과 조사**: 독서 탭에서 책을 등록하고, 읽으면서 궁금한 시대 배경이나 내용은 기존 **리딩챗**으로 조사한다.
2. **글쓰기 연결**: 책 상세의 `[이 책으로 글 쓰기]` → 그 책이 연결된 상태로 기존 **LLM 에디터**(`PostEditor`)가 열린다. 책 한 권으로 여러 편을 쓸 수 있다.
3. **화풍 고정**: 에디터 상단에서 글 전체의 이미지 화풍 프리셋을 고른다 (빈티지 펜화 / 수채화 / 필름 사진 / 미니멀 일러스트 / 유화).
4. **문맥 기반 비동기 이미지 삽입**: 문단에서 `[AI 이미지 넣기]` → 그 문단 + 화풍으로 이미지 생성. 본문에는 바로 `이미지 생성 중…` 자리표시자가 들어가고 사용자는 계속 글을 쓴다.
   - 프롬프트에 "텍스트 넣지 말 것" 조건을 넣고, 책 제목·인물 이름 같은 고유명사는 일반적인 장면 묘사로 바꾼다(저작권).
5. **완료 알림**: 생성이 끝나면 토스트가 뜨고 자리표시자가 이미지로 바뀐다.

### 의도적으로 뺀 것

- 독서 탭 안의 별도 에디터 (기존 LLM 에디터를 재사용)
- 완독 시점 자동 추측 알림 ("읽는 중 / 다 읽음" 수동 토글만)
- 알림용 WebSocket, Redis 큐 (무료 호스팅 부담)
- AI 책 소개 자동 생성 — 단, 이미 구현돼 있음 (아래 "남은 결정" 2)

## 실제 코드와 다른 점 (기획 초안 → 조정)

| 기획 초안 | 실제 상태 | 조정 |
|---|---|---|
| FastAPI `BackgroundTasks`로 처리 후 NestJS 콜백(웹훅) | `inote-ai`는 **Vercel 서버리스**. 응답 뒤 함수가 멈출 수 있어 백그라운드 작업 완료가 보장되지 않는다 (기존 임베딩 워커도 `scripts/embedding_worker.py`로 Vercel 밖에서 돈다) | NestJS가 직접 기다리는 구조로 변경 (아래 "비동기 처리") |
| `book_id` | `Book` 모델은 inote-money의 "경제 책". 독서 기능의 책은 `ReadingLog` | 연결 키는 `readingLogId` |
| AI 책 소개 생성 안 함 | 이미 구현됨 (`ReadingLogSummary`, `inote-ai /book-info`) | 남은 결정 2 |
| "읽는 중 / 다 읽음" 토글 | `ReadingLog.finishedAt`이 이미 있음 | 새 컬럼 없이 `finishedAt` null 여부로 구분 |
| LLM 에디터 | Tiptap 기반, 본문은 HTML. 이미지 확장 없음 | 이미지 노드 + 자리표시자 노드 추가 필요 |

## 비동기 처리 (제안)

웹훅·콜백·내부 인증을 없애고 **NestJS가 직접 기다린다.**

- NestJS(Render)는 계속 살아 있는 Node 프로세스다. 요청에는 `jobId`만 바로 돌려주고, 같은 프로세스에서 `inote-ai` 호출을 await 없이 실행한다.
- `inote-ai`는 **동기 엔드포인트**다. Gemini 이미지 생성은 보통 수십 초 안이라 Vercel 함수 제한 시간 안에 끝난다.
- 서버 재시작·배포로 진행 중 작업이 사라질 수 있다 → 조회할 때 **10분 넘게 PENDING이면 FAILED로 본다** (cron 없음).
- 폴링이 들어오는 동안은 Render 무료 서버가 잠들지 않는다.

```
FE(에디터)            NestJS(Render)                     inote-ai(Vercel)       Gemini / R2
 │ POST /image-jobs ──▶ 한도 검사 → ImageJob(PENDING) 저장
 │ ◀── 202 {id}        │ (await 없이 실행)
 │ 자리표시자 삽입        ├─ POST /image/generate ─────────▶ 프롬프트 조립 ──▶ Gemini
 │                     │ ◀────────── {base64, mime} ─────┘
 │                     ├─ R2 업로드 (기존 r2.service) ─────────────────────────▶ R2
 │                     └─ ImageJob → DONE(imageUrl) / FAILED(error)
 │ GET /image-jobs?ids=a,b  (PENDING이 있을 때만 4초마다)
 │ ◀── [{id,status,imageUrl}]
 │ 토스트 + 자리표시자를 <img>로 교체
```

## 스키마 변경안 (Prisma, `inote-server`)

```prisma
model Post {
  // ... 기존 필드
  /// 이 글의 출발점이 된 책 (책 1 : 글 N). 책을 지우면 글은 남고 연결만 끊김
  readingLogId String?
  readingLog   ReadingLog? @relation(fields: [readingLogId], references: [id], onDelete: SetNull)
  /// 글 전체 이미지 화풍 프리셋 (코드 상수 키: "pen" | "watercolor" | "film" | "minimal" | "oil")
  imageStyle   String?
  imageJobs    ImageJob[]

  @@index([readingLogId])
}

model ReadingLog {
  // ... 기존 필드 (finishedAt으로 읽음 상태 구분 → 변경 없음)
  posts Post[]
}

enum ImageJobStatus { PENDING DONE FAILED }

/// AI 삽화 생성 작업
model ImageJob {
  id         String         @id @default(cuid())
  userId     String
  user       user           @relation(fields: [userId], references: [id], onDelete: Cascade)
  postId     String?
  post       Post?          @relation(fields: [postId], references: [id], onDelete: SetNull)
  status     ImageJobStatus @default(PENDING)
  style      String
  /// 생성에 쓴 문단 (재시도용, 최대 2000자)
  sourceText String
  imageUrl   String?
  /// 실패 이유 요약 (본문은 넣지 않음)
  error      String?
  createdAt  DateTime       @default(now())
  updatedAt  DateTime       @updatedAt

  @@index([userId, createdAt])
}
```

- `imageStyle`은 enum이 아닌 문자열 — 프리셋을 바꿔도 마이그레이션이 필요 없다.
- 비용 보호: **하루 N장, 동시 PENDING 3개**까지. 오늘 만든 작업 수를 `ImageJob`에서 세면 되므로 별도 테이블은 없다.

## API 계약 초안 (승인 전)

| 구분 | 엔드포인트 | 요청 → 응답 |
|---|---|---|
| NestJS | `POST /image-jobs` | `{ postId?, paragraph(≤2000자), style }` → `202 { id, status: "PENDING" }` / 한도 초과 `429` |
| NestJS | `GET /image-jobs?ids=a,b,c` | → `[{ id, status, imageUrl?, error? }]` (본인 작업만, 여러 개 한 번에) |
| NestJS | `PATCH /blog/posts/:id` (확장) | `readingLogId?`, `imageStyle?` 추가 |
| NestJS | `GET /reading-logs/:id/posts` | → 이 책으로 쓴 글 `[{ id, title, publishedAt }]` |
| NestJS | `PATCH /reading-logs/:id` (확장) | `{ finished: boolean }` → `finishedAt`을 현재 시각 / null로 |
| inote-ai | `POST /image/generate` (내부 전용, 기존 `internal_auth`) | `{ paragraph, style }` → `{ imageBase64, mimeType }` |

- Vercel 응답 크기 한도(약 4.5MB) 때문에 inote-ai에서 JPEG/WebP로 압축해 1~2MB 안으로 줄인다.
- **에디터 자리표시자**: Tiptap 커스텀 노드 `imageJob`, 본문에는 `<div data-image-job-id="…">`로 저장.
  완성 전에 저장하고 나가도 jobId가 남으므로, 다시 열면 에디터가 상태를 조회해 이미지로 바꾼다. 글 상세 화면에서는 "이미지 준비 중"으로 보여준다.

## 작업 순서 (제안)

레포 규칙(계약 → FE → BE → 통합)에 맞추되, 결과에 따라 설계가 바뀔 수 있는 실험을 먼저 둔다.

1. **책과 글 연결 (AI 없음)** — `Post.readingLogId`, 책 상세 `[이 책으로 글 쓰기]`, 연결된 글 목록, 읽음 상태 토글.
2. **이미지 생성 실험 (inote-ai만)** — `/image/generate`를 만들어 curl로 화풍 5종 생성. **생성 시간, 이미지 크기, 장당 비용, 무료 한도**를 측정한다 (Gemini 이미지 모델의 가격·무료 한도는 아직 확인 안 함). 이 숫자로 하루 상한을 정한다.
3. **API 계약 확정 → FE (MSW)** — 화풍 선택 UI, `[AI 이미지 넣기]`, 자리표시자 노드, 폴링 훅, 토스트, 이미지 노드.
4. **NestJS 구현 → 통합 테스트** — `ImageJob`, await 없는 처리, R2 업로드, 한도 검사, 오래된 작업 판정. BE 테스트는 Claude가 목록·골격만 주고 사람이 케이스를 작성. 통합 테스트는 테스트 전용 DB가 준비된 뒤에만.

## 남은 결정

1. **비동기 방식** — 기획 초안의 웹훅 대신 "NestJS가 직접 기다리는 방식"으로 갈지
2. **기존 AI 책 소개(`ReadingLogSummary`)** — 지울지, 그냥 둘지
3. **`ReadingLog.content`(독후감)** — 글을 Post로 쓰게 되는데 이 필드를 둘지
4. **하루 이미지 생성 상한** — Step 2 측정 후 결정
