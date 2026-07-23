# TECH_SPEC: SDD 준수 검증 대시보드 (SDD Compliance Dashboard)

> PRD 참조: claudedocs/PRD.md
> 작성일: 2026-07-23

---

## 0. PRD 요약 (분석 결과)

| 기능 | 수용 기준 개수 |
|------|--------------|
| 기능 1: GitHub OAuth 로그인 및 리포지토리 목록 조회 | 4 |
| 기능 2: 리포지토리 선택 및 스펙 파일 업로드 | 5 |
| 기능 3: 스펙-코드 대조 검증 결과 시각화 | 5 |
| **합계** | **14** |

비기능 요구사항(성능/보안/접근성)과 제약사항(영구 저장소 없음, 세션 단위 동작, 읽기 전용 권한)은 아래 설계 전반에 반영한다.

---

## 1. 기술 스택

| 구분 | 기술 | 버전 | 선정 근거 |
|------|------|------|----------|
| Framework | Next.js (App Router) | 14+ | Vercel 네이티브 배포, Route Handler로 API·SSR을 하나의 프로젝트에서 처리, PRD의 "빠른 플로우(5분 이내)"에 적합한 단일 배포 단위 |
| Runtime | Vercel Functions (Node.js, Fluid Compute) | - | Octokit·Buffer 등 Node API 필요, GitHub API 다중 호출 시 Fluid Compute의 재사용 인스턴스로 지연시간 절감 |
| 인증 | Auth.js (NextAuth) v5 - GitHub Provider | 5.x (beta) | GitHub OAuth 표준 플로우 내장 지원(PRD 보안 요구사항 충족), JWT 세션 전략으로 **영구 DB 어댑터 불필요**(PRD "영구 저장소 없음" 제약과 일치), Vercel과 통합 용이 |
| GitHub API 클라이언트 | Octokit (`@octokit/rest`) | 20+ | GitHub REST API 공식 클라이언트, 세션의 OAuth Access Token으로 사용자 권한 범위 내에서만 호출(읽기 전용 엔드포인트만 사용) |
| 스타일링 | Tailwind CSS | 3.4+ | 유틸리티 기반, 데스크톱/태블릿 반응형 레이아웃(PRD 접근성 요구) 구현 용이 |
| UI 컴포넌트 | shadcn/ui (Radix 기반) | - | Table/Badge/Alert/Progress 등 접근성(aria) 내장 컴포넌트, PASS/FAIL의 "색상+텍스트/아이콘" 이중 표시 요구에 적합 |
| 아이콘 | lucide-react | - | PASS(체크)/FAIL(엑스) 아이콘으로 색각 이상 사용자 지원(PRD 접근성 요구) |
| 상태 관리 | React hooks (useState/useEffect 커스텀 훅) | - | 세션 스코프 내 휘발성 상태만 필요(PRD 제약: 영구 저장 금지), 추가 상태관리 라이브러리 불필요 |
| 파일 업로드 처리 | 브라우저 File API + Next.js Route Handler `formData()` | - | 파일은 서버 디스크/DB에 쓰지 않고 요청(Request) 처리 범위 내 메모리에서만 파싱 후 즉시 폐기 → PRD "세션 종료 시 함께 삭제, 영구 저장소 없음" 요건 충족 |
| 데이터 저장소 | 없음 (세션 메모리 한정) | - | PRD 제약사항 4장에 따라 별도 DB 미도입. 로그인 세션(JWT 쿠키) 외 모든 데이터(업로드 파일, 검증 결과)는 클라이언트 React 상태에만 존재하며 새로고침/로그아웃 시 소멸 |
| 배포 | Vercel | - | Next.js 공식 배포 타겟, 프로젝트가 이미 Vercel 연동 |

### 인증 스코프에 대한 설계 노트
PRD 보안 요구사항은 "읽기 전용 권한만 요청"을 명시하나, GitHub Classic OAuth App은 Private 리포지토리에 대해 읽기 전용만 허용하는 세분화된 스코프를 제공하지 않는다(`repo` 스코프는 읽기/쓰기를 모두 포함). MVP에서는 Private 리포지토리 접근을 지원하기 위해 부득이 `repo` 스코프를 요청하되, **애플리케이션 계층에서 쓰기 API를 호출하는 코드를 작성하지 않음**으로써 실질적 읽기 전용 동작을 보장한다. 로그인 화면에 "이 앱은 코드를 읽기만 하며 어떤 변경도 수행하지 않습니다"라는 고지 문구를 표시해 사용자에게 투명하게 안내한다. (향후 확장 시 GitHub App + Fine-grained 권한으로 전환 권장)

---

## 2. 프로젝트 구조

```
src/
├── app/
│   ├── layout.tsx                          # 루트 레이아웃, SessionProvider 래핑
│   ├── page.tsx                             # 메인 페이지(서버 컴포넌트, 세션 조회 후 Dashboard에 전달)
│   ├── globals.css                          # Tailwind 글로벌 스타일
│   ├── auth/
│   │   └── error/
│   │       └── page.tsx                     # 로그인 실패 안내 + 재시도 버튼 (기능 1 - 수용기준 3)
│   └── api/
│       ├── auth/
│       │   └── [...nextauth]/
│       │       └── route.ts                 # Auth.js 핸들러 (GET/POST)
│       ├── repos/
│       │   └── route.ts                     # GET: 로그인 사용자의 리포지토리 목록 조회
│       └── validate/
│           └── route.ts                     # POST: 스펙 파일 + 리포지토리 대조 검증 실행
│
├── components/
│   ├── Dashboard.tsx                        # 클라이언트 루트: 로그인 상태/선택 리포지토리/업로드 파일/검증 결과 상태 총괄
│   ├── auth/
│   │   ├── LoginButton.tsx                  # GitHub 로그인 버튼 (signIn('github'))
│   │   └── LogoutButton.tsx                 # 로그아웃 버튼 (signOut())
│   ├── repos/
│   │   ├── RepoList.tsx                     # 리포지토리 목록 표시 + 선택(RepoSelector 겸용)
│   │   ├── RepoListItem.tsx                 # 개별 리포지토리 행(이름, 최근 업데이트 일시)
│   │   └── SelectedRepoBanner.tsx           # 선택된 리포지토리명 표시 배너
│   ├── upload/
│   │   ├── SpecFileUploader.tsx             # .md 파일 업로드 input + 클라이언트 유효성 검사
│   │   └── UploadedFileList.tsx             # 업로드된 파일명/크기 목록 + 개별 삭제
│   ├── validation/
│   │   ├── ValidateButton.tsx               # 검증 시작 버튼 + 리포지토리 미선택 가드
│   │   ├── ComplianceSummary.tsx            # 전체 준수율(%) 요약 카드
│   │   ├── ValidationResultsTable.tsx       # 항목별 PASS/FAIL 결과 테이블
│   │   └── StatusBadge.tsx                  # PASS/FAIL 뱃지(색상+텍스트+아이콘)
│   └── ui/                                  # shadcn/ui 생성 컴포넌트
│       ├── button.tsx
│       ├── card.tsx
│       ├── table.tsx
│       ├── badge.tsx
│       ├── alert.tsx
│       └── progress.tsx
│
├── hooks/
│   ├── useRepos.ts                          # /api/repos 호출, 로딩/에러/빈목록 상태 관리
│   ├── useSpecFiles.ts                      # 업로드 파일 상태 + 확장자/용량 클라이언트 검증
│   └── useValidation.ts                     # /api/validate 호출 생명주기 관리(요청 전 이전 결과 초기화 포함)
│
├── lib/
│   ├── auth.ts                              # Auth.js(NextAuth) v5 설정(GitHub Provider, JWT 콜백)
│   ├── github.ts                            # Octokit 래퍼: 리포지토리 목록/트리/파일 내용 조회
│   ├── utils.ts                             # cn() 등 공통 유틸(shadcn 표준), formatBytes(), formatRelativeTime()
│   └── validation/
│       ├── constants.ts                     # MAX_FILE_SIZE_BYTES, ALLOWED_EXTENSIONS, MAX_FETCH_FILES 등
│       ├── parseSpec.ts                     # 업로드된 마크다운에서 검증 항목(SpecCheckItem) 추출
│       ├── matchers.ts                      # 검증 항목 vs 리포지토리 코드 매칭 로직(PASS/FAIL 판정)
│       └── engine.ts                        # parseSpec + github 조회 + matchers를 조합하는 오케스트레이터
│
├── types/
│   ├── github.ts                            # GitHubRepo 등 GitHub 관련 타입
│   ├── spec.ts                              # UploadedSpecFile, SpecCheckItem, SpecKind 타입
│   ├── validation.ts                        # ValidationResultItem, ValidationReport 타입
│   └── next-auth.d.ts                       # Session에 accessToken 필드 확장(모듈 보강)
│
middleware.ts                                 # (미사용) — 인증 가드는 각 Route Handler 내부에서 처리
```

**파일 개수**: app 라우트 7개 + components 15개(ui 6개 포함) + hooks 3개 + lib 8개 + types 4개 = **총 37개 파일**

---

## 3. 구현 명세

### 기능 1: GitHub OAuth 로그인 및 리포지토리 목록 조회 → 구현 명세

> PRD 매핑: 기능 1 - "GitHub 계정으로 로그인하여 내 리포지토리 목록을 확인하고 싶다"

**핵심 파일**
- `src/lib/auth.ts` — Auth.js 설정
- `src/app/api/auth/[...nextauth]/route.ts` — 인증 라우트
- `src/app/api/repos/route.ts` — 리포지토리 목록 API
- `src/lib/github.ts` — Octokit 래퍼
- `src/hooks/useRepos.ts` — 클라이언트 조회 훅
- `src/components/repos/RepoList.tsx`, `RepoListItem.tsx`
- `src/app/auth/error/page.tsx` — 로그인 실패 안내

**`src/lib/auth.ts`**
```typescript
import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    GitHub({
      authorization: { params: { scope: "read:user repo" } },
    }),
  ],
  session: { strategy: "jwt" },
  pages: { error: "/auth/error" },
  callbacks: {
    async jwt({ token, account }) {
      if (account?.access_token) token.accessToken = account.access_token;
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string;
      return session;
    },
  },
});
```

**`src/lib/github.ts`** (핵심 함수)
```typescript
import { Octokit } from "@octokit/rest";
import type { GitHubRepo } from "@/types/github";

export function createOctokit(accessToken: string): Octokit;

export async function listUserRepos(accessToken: string): Promise<GitHubRepo[]>;
// GET /user/repos?sort=updated&per_page=100 호출 후 GitHubRepo[]로 매핑

export async function getRepoTreePaths(
  accessToken: string,
  owner: string,
  repo: string
): Promise<string[]>;
// repos.get(defaultBranch) → git.getTree(recursive=1) → path[] 반환. 리포지토리 접근 불가 시 원본 Octokit 에러(404/403)를 그대로 throw

export async function getFileContentsBatch(
  accessToken: string,
  owner: string,
  repo: string,
  paths: string[]
): Promise<Map<string, string>>;
// repos.getContent를 동시성 제한(예: 5개씩)으로 호출, base64 디코딩하여 Map<path, content> 반환
```

**`src/app/api/repos/route.ts`**
```typescript
export const runtime = "nodejs";

export async function GET() {
  const session = await auth();
  if (!session?.accessToken) {
    return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }
  try {
    const repos = await listUserRepos(session.accessToken);
    return Response.json({ repos });
  } catch (err) {
    return Response.json(
      { error: "GITHUB_API_ERROR", message: toUserMessage(err) },
      { status: 502 }
    );
  }
}
```

**`src/hooks/useRepos.ts`**
```typescript
export function useRepos(enabled: boolean): {
  repos: GitHubRepo[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
};
```

**수용 기준 매핑**
| PRD 수용 기준 | 구현 방법 |
|--------------|----------|
| 로그인 성공 시 3초 이내 리포지토리 목록(이름+최근 업데이트) 표시 | `useRepos`가 세션 확인 즉시 `/api/repos` 호출(단일 GitHub API 콜, `sort=updated&per_page=100`), `RepoList`가 로딩 스켈레톤 후 결과 렌더 |
| 리포지토리가 없는 계정 → "리포지토리가 없습니다" 안내 | `RepoList`: `!isLoading && repos.length === 0` 조건에서 안내 문구 렌더 |
| 로그인 실패 시 실패 사유 + 재시도 방법 안내 | Auth.js `pages.error: "/auth/error"` 설정 → `src/app/auth/error/page.tsx`가 `error` 쿼리 파라미터를 한글 메시지로 매핑, "다시 로그인" 버튼(`signIn('github')`) 제공 |
| 로그아웃 시 세션 즉시 종료 + 목록/업로드 정보 함께 제거 | `LogoutButton`의 `signOut()` 호출 → JWT 세션 쿠키 즉시 만료, `Dashboard`는 `session` 존재 여부로 전체 서브트리를 조건부 렌더하므로 로그아웃 시 `selectedRepo`/업로드 파일/검증 결과 등 모든 React 상태가 언마운트와 함께 소멸 |

---

### 기능 2: 리포지토리 선택 및 스펙 파일 업로드 → 구현 명세

> PRD 매핑: 기능 2 - "검증 대상 리포지토리를 선택하고 PRD.md, TECH_SPEC.md 등 스펙 문서를 직접 업로드하고 싶다"

**핵심 파일**
- `src/components/repos/RepoList.tsx` (선택 담당 겸용), `SelectedRepoBanner.tsx`
- `src/components/upload/SpecFileUploader.tsx`, `UploadedFileList.tsx`
- `src/hooks/useSpecFiles.ts`
- `src/lib/validation/constants.ts`
- `src/types/spec.ts`

**`src/lib/validation/constants.ts`**
```typescript
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const ALLOWED_EXTENSION_REGEX = /\.md$/i;
export const MAX_FETCH_FILES = 40; // 검증 시 GitHub에서 조회할 최대 파일 수 (10초 성능 요구 대응)
```

**`src/hooks/useSpecFiles.ts`**
```typescript
export interface SpecFileEntry {
  file: File;
  name: string;
  size: number;
}

export function useSpecFiles(): {
  files: SpecFileEntry[];
  addFiles: (fileList: FileList) => void; // 확장자/용량 검증 후 통과분만 추가
  removeFile: (name: string) => void;
  error: string | null; // 최근 거부 사유(예: "지원하지 않는 파일 형식입니다", "파일 용량이 5MB를 초과했습니다: xxx.md")
  clear: () => void;
};
```

**`src/components/repos/RepoList.tsx`** (Props)
```typescript
interface RepoListProps {
  repos: GitHubRepo[];
  selectedRepo: GitHubRepo | null;
  onSelect: (repo: GitHubRepo) => void;
}
```

**`src/components/upload/SpecFileUploader.tsx`** (Props)
```typescript
interface SpecFileUploaderProps {
  onFilesSelected: (fileList: FileList) => void;
  error: string | null;
}
```

**`src/components/validation/ValidateButton.tsx`** (Props — 기능 2 수용기준 4 담당)
```typescript
interface ValidateButtonProps {
  selectedRepo: GitHubRepo | null;
  specFiles: SpecFileEntry[];
  onValidate: () => void;
  isValidating: boolean;
}
// onClick 핸들러 내부에서 selectedRepo가 null이면 인라인 경고
// "리포지토리를 먼저 선택하세요"를 표시하고 onValidate를 호출하지 않음
```

**수용 기준 매핑**
| PRD 수용 기준 | 구현 방법 |
|--------------|----------|
| 리포지토리 선택 시 선택된 리포지토리명 명확히 표시 | `RepoList.onSelect(repo)` → `Dashboard`의 `selectedRepo` state 갱신 → `SelectedRepoBanner`가 `repo.fullName` 렌더 |
| 1개 이상 `.md` 파일 업로드 시 파일명·크기 목록 표시 | `useSpecFiles.addFiles` 통과 파일을 `SpecFileEntry[]`에 추가 → `UploadedFileList`가 `formatBytes(size)`와 함께 렌더 |
| `.md` 이외 형식 업로드 시 즉시 오류 + 업로드 거부 | `addFiles` 내 `ALLOWED_EXTENSION_REGEX.test(file.name)` 실패 시 해당 파일 제외 + `error` state에 "지원하지 않는 파일 형식입니다(.md 파일만 업로드 가능)" 설정 |
| 리포지토리 미선택 상태에서 검증 시도 시 안내 및 검증 미진행 | `ValidateButton` 클릭 핸들러가 `selectedRepo === null`일 때 `onValidate()`를 호출하지 않고 경고 문구만 표시 |
| 개별 파일 5MB 초과 시 업로드 거부 + 용량 초과 안내 | `addFiles` 내 `file.size > MAX_FILE_SIZE_BYTES` 검사, 초과 파일 제외 + "파일 용량이 5MB를 초과했습니다: {file.name}" 오류 표시 |

---

### 기능 3: 스펙-코드 대조 검증 결과 시각화 → 구현 명세

> PRD 매핑: 기능 3 - "업로드한 스펙 문서와 선택한 리포지토리의 실제 코드/구조를 대조한 검증 결과를 대시보드에서 확인하고 싶다"

**핵심 파일**
- `src/app/api/validate/route.ts`
- `src/lib/validation/engine.ts`, `parseSpec.ts`, `matchers.ts`
- `src/hooks/useValidation.ts`
- `src/components/validation/ComplianceSummary.tsx`, `ValidationResultsTable.tsx`, `StatusBadge.tsx`
- `src/types/validation.ts`

**검증 엔진 설계 (개요)**
1. `parseSpec.ts`: 업로드된 각 마크다운 파일에서 (a) `- [ ] ...` 체크리스트 라인을 `ACCEPTANCE_CRITERION` 항목으로, (b) 코드/경로 형태 토큰(예: `` `src/foo/Bar.tsx` ``)을 `FILE_PATH` 항목으로, (c) 펜스 코드블록 내 `function`/`interface`/`type` 식별자를 `IDENTIFIER` 항목으로 추출. 각 항목은 어떤 파일의 어떤 섹션(직전 `## 기능 N: ...` 헤딩)에서 추출되었는지 `sourceFile`/`sourceSection`으로 기록한다.
2. `engine.ts`: 추출된 항목들이 참조하는 파일 경로들만 모아(`MAX_FETCH_FILES` 상한) `getRepoTreePaths` + `getFileContentsBatch`로 리포지토리 데이터를 조회한다(불필요한 전체 파일 다운로드를 피해 10초 성능 요구를 충족).
3. `matchers.ts`: 항목 종류별로 판정한다.
   - `FILE_PATH`: 리포지토리 트리 경로 목록에 정확히 존재하는지 확인
   - `IDENTIFIER`: 관련 파일 내용(또는 트리 전체 중 이름이 유사한 파일들)에서 식별자 문자열 포함 여부 확인
   - `ACCEPTANCE_CRITERION`: 설명에서 추출한 키워드(2글자 이상 명사/코드 토큰)가 트리 경로명 또는 조회된 파일 내용 중 하나라도 매칭되면 PASS
   - 매칭 실패 시 `status: 'FAIL'`, `evidence: '코드에서 확인되지 않음'`
4. 이 방식은 AST 수준 정적 분석이 아닌 **키워드/경로 기반 휴리스틱 매칭**이다. MVP 범위에서 별도 언어 서버·컴파일러 API 도입은 오버엔지니어링으로 판단하여 배제하고, 대신 각 판정 항목에 근거(어떤 스펙 파일/섹션/식별자)를 함께 제공해 사용자가 직접 재확인할 수 있도록 한다.

**`src/lib/validation/parseSpec.ts`**
```typescript
export function detectSpecKind(fileName: string, content: string): SpecKind; // 'PRD' | 'TECH_SPEC' | 'UNKNOWN'
export function parseMarkdownSpec(fileName: string, content: string): SpecCheckItem[];
```

**`src/lib/validation/matchers.ts`**
```typescript
export function matchFilePathItem(item: SpecCheckItem, treePaths: string[]): ValidationResultItem;
export function matchIdentifierItem(item: SpecCheckItem, fileContents: Map<string, string>): ValidationResultItem;
export function matchAcceptanceCriterionItem(
  item: SpecCheckItem,
  treePaths: string[],
  fileContents: Map<string, string>
): ValidationResultItem;
```

**`src/lib/validation/engine.ts`**
```typescript
export interface RunValidationParams {
  accessToken: string;
  owner: string;
  repo: string;
  specFiles: UploadedSpecFile[];
}

export async function runValidation(params: RunValidationParams): Promise<ValidationReport>;
// 1) 각 specFiles를 parseMarkdownSpec으로 파싱해 SpecCheckItem[] 통합
// 2) getRepoTreePaths 호출(리포지토리 접근 불가 시 여기서 예외 발생 → route handler가 사용자 메시지로 변환)
// 3) FILE_PATH/IDENTIFIER 항목이 참조하는 경로만 골라 getFileContentsBatch 호출(MAX_FETCH_FILES 상한 적용)
// 4) matchers로 각 항목 판정 → ValidationResultItem[] 생성
// 5) complianceRate = round(passCount / totalCount * 100) 계산 후 ValidationReport 반환
```

**`src/app/api/validate/route.ts`**
```typescript
export const runtime = "nodejs";
export const maxDuration = 20; // Vercel Function 제한 시간(초) — PRD 10초 목표 대비 여유 확보

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.accessToken) {
    return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const formData = await request.formData();
  const owner = formData.get("owner") as string | null;
  const repo = formData.get("repo") as string | null;
  const fileEntries = formData.getAll("files") as File[];

  if (!owner || !repo) {
    return Response.json({ error: "REPO_REQUIRED" }, { status: 400 });
  }

  const specFiles: UploadedSpecFile[] = await Promise.all(
    fileEntries.map(async (f) => ({
      name: f.name,
      size: f.size,
      content: await f.text(),
    }))
  );

  try {
    const report = await runValidation({
      accessToken: session.accessToken,
      owner,
      repo,
      specFiles,
    });
    return Response.json({ report });
  } catch (err) {
    return Response.json(
      { error: "REPO_ACCESS_ERROR", message: toRepoErrorMessage(err) },
      { status: 502 }
    );
  }
}
```

**`src/hooks/useValidation.ts`**
```typescript
export function useValidation(): {
  report: ValidationReport | null;
  isValidating: boolean;
  error: string | null;
  runValidation: (repo: GitHubRepo, specFiles: SpecFileEntry[]) => Promise<void>;
};
// runValidation 시작 시 report=null, error=null로 즉시 초기화한 뒤 요청 실행
// → 오류 발생 시에도 이전 결과가 화면에 남지 않음(수용기준 4)
// → 성공 시 report를 새 값으로 교체(수용기준 5, 재검증 시 자동 반영)
```

**`src/components/validation/StatusBadge.tsx`** (Props)
```typescript
interface StatusBadgeProps {
  status: "PASS" | "FAIL";
}
// PASS: 초록 배경 + CheckCircle 아이콘 + "PASS" 텍스트
// FAIL: 빨강 배경 + XCircle 아이콘 + "FAIL" 텍스트 (색상 외 아이콘/텍스트 병기로 색각 이상 대응)
```

**`src/components/validation/ValidationResultsTable.tsx`** (Props)
```typescript
interface ValidationResultsTableProps {
  results: ValidationResultItem[];
}
// 각 행: StatusBadge, item.sourceFile, item.sourceSection, item.description, evidence
```

**수용 기준 매핑**
| PRD 수용 기준 | 구현 방법 |
|--------------|----------|
| 검증 요청 후 10초 이내 준수율(%)과 항목별 PASS/FAIL 표시 | `engine.ts`가 조회 파일 수를 `MAX_FETCH_FILES`로 제한하고 동시성 배치 호출로 처리, Route Handler `maxDuration=20`으로 여유 확보. 응답 즉시 `ComplianceSummary` + `ValidationResultsTable` 렌더 |
| 각 항목 PASS/FAIL + 근거(어떤 스펙 문서의 어떤 항목)를 표시 | `ValidationResultItem.item.sourceFile`, `sourceSection`, `description`을 테이블 각 행에 함께 렌더 |
| 스펙엔 있으나 코드에서 대응 내용 확인 불가 시 FAIL + "코드에서 확인되지 않음" 사유 | `matchers.ts`의 매칭 실패 분기에서 `evidence: '코드에서 확인되지 않음'` 고정 반환 |
| 검증 도중 리포지토리 접근 오류 발생 시 오류 사유 표시 + 이전 결과 미잔존 | `getRepoTreePaths`가 던진 Octokit 에러를 `route.ts`에서 404→"리포지토리를 찾을 수 없습니다(삭제되었거나 접근 권한이 없습니다)", 403→"리포지토리에 대한 접근 권한이 없습니다"로 변환. `useValidation`이 요청 시작 시 `report=null`로 먼저 초기화하므로 오류 시에도 결과 영역이 렌더되지 않음 |
| 동일 리포지토리/스펙 파일 재검증 시 이전 결과가 새 결과로 교체 | `useValidation.runValidation`은 매 호출마다 새로운 요청을 실행하고 `report` state를 최신 응답으로 교체(캐시/메모이제이션 없음) |

---

## 4. 데이터 모델

```typescript
// src/types/github.ts
export interface GitHubRepo {
  id: number;
  fullName: string;   // "owner/repo"
  name: string;
  owner: string;
  private: boolean;
  updatedAt: string;   // ISO 8601
  defaultBranch: string;
}

// src/types/spec.ts
export interface UploadedSpecFile {
  name: string;
  size: number;      // bytes
  content: string;   // 원문 마크다운 텍스트
}

export type SpecKind = "PRD" | "TECH_SPEC" | "UNKNOWN";
export type SpecItemKind = "ACCEPTANCE_CRITERION" | "FILE_PATH" | "IDENTIFIER";

export interface SpecCheckItem {
  id: string;                 // `${sourceFile}:${index}` 형태의 고유 키
  sourceFile: string;         // 근거 파일명 (예: "PRD.md")
  sourceSection: string;      // 근거 섹션 (예: "기능 1: GitHub OAuth 로그인...")
  description: string;        // 체크 항목 원문(수용 기준 텍스트 또는 경로/식별자)
  kind: SpecItemKind;
  keywords: string[];         // 매칭에 사용할 키워드/경로/식별자 목록
}

// src/types/validation.ts
export type CheckStatus = "PASS" | "FAIL";

export interface ValidationResultItem {
  item: SpecCheckItem;
  status: CheckStatus;
  evidence: string;           // 판정 근거 또는 "코드에서 확인되지 않음"
  matchedPath?: string;
}

export interface ValidationReport {
  repoFullName: string;
  generatedAt: string;        // ISO 8601
  complianceRate: number;     // 0-100
  totalCount: number;
  passCount: number;
  failCount: number;
  results: ValidationResultItem[];
}

// src/types/next-auth.d.ts (모듈 보강)
import "next-auth";
declare module "next-auth" {
  interface Session {
    accessToken?: string;
  }
}
```

---

## 5. API 명세

| Method | Endpoint | 설명 | Request | Response |
|--------|----------|------|---------|----------|
| GET/POST | `/api/auth/[...nextauth]` | Auth.js 표준 인증 라우트(로그인/콜백/로그아웃/세션) | Auth.js 표준 | Auth.js 표준(리다이렉트/세션 JSON) |
| GET | `/api/repos` | 로그인 사용자의 GitHub 리포지토리 목록 조회 | 없음(세션 쿠키만 사용) | `200 { repos: GitHubRepo[] }` / `401 { error: "UNAUTHENTICATED" }` / `502 { error: "GITHUB_API_ERROR", message }` |
| POST | `/api/validate` | 업로드된 스펙 파일과 선택 리포지토리를 대조 검증 | `multipart/form-data`: `owner`(string), `repo`(string), `files`(File[], `.md`) | `200 { report: ValidationReport }` / `400 { error: "REPO_REQUIRED" }` / `401 { error: "UNAUTHENTICATED" }` / `502 { error: "REPO_ACCESS_ERROR", message }` |

---

## 6. 환경 변수 및 배포 설정

| 변수 | 설명 |
|------|------|
| `AUTH_SECRET` | Auth.js JWT 서명 키(`openssl rand -base64 32`로 생성) |
| `AUTH_GITHUB_ID` | GitHub OAuth App Client ID |
| `AUTH_GITHUB_SECRET` | GitHub OAuth App Client Secret |
| `AUTH_TRUST_HOST` | Vercel Preview 배포 대응을 위해 `true` 설정 |

GitHub OAuth App 설정: Authorization callback URL = `https://<vercel-domain>/api/auth/callback/github`

배포: Vercel(Node.js 런타임, Fluid Compute). 모든 API Route Handler는 `export const runtime = "nodejs"` 명시(Octokit·Buffer 사용으로 Edge 런타임 미사용). `/api/validate`는 `maxDuration`을 상향(예: 20초)해 GitHub API 다중 호출에 대한 여유를 확보한다.

---

## 7. 검증 매트릭스

| 기능 | # | 수용 기준 | 구현 파일 | 테스트 기준 |
|------|---|----------|----------|------------|
| 기능 1 | 1 | 로그인 성공 시 3초 이내 리포지토리 목록(이름+업데이트일시) 표시 | `src/hooks/useRepos.ts`, `src/app/api/repos/route.ts`, `src/lib/github.ts` | 로그인 후 목록이 3초 내 렌더되는지 스톱워치 측정, 응답 JSON에 name/updatedAt 포함 확인 |
| 기능 1 | 2 | 리포지토리 0개 계정 → "리포지토리가 없습니다" 안내 | `src/components/repos/RepoList.tsx` | 빈 배열 응답 시 안내 텍스트 노출 확인 |
| 기능 1 | 3 | 로그인 실패 시 사유+재시도 안내 | `src/app/auth/error/page.tsx`, `src/lib/auth.ts` | 인증 거부 시나리오에서 `/auth/error` 리다이렉트 및 재시도 버튼 동작 확인 |
| 기능 1 | 4 | 로그아웃 시 세션 종료 + 목록/업로드 정보 함께 제거 | `src/components/auth/LogoutButton.tsx`, `src/components/Dashboard.tsx` | 로그아웃 후 리포지토리 목록/업로드 파일/검증 결과가 화면에서 사라지는지 확인 |
| 기능 2 | 1 | 리포지토리 선택 시 선택된 리포지토리명 명확히 표시 | `src/components/repos/RepoList.tsx`, `SelectedRepoBanner.tsx` | 리포지토리 클릭 후 배너에 fullName 표시 확인 |
| 기능 2 | 2 | `.md` 1개 이상 업로드 시 파일명·크기 목록 표시 | `src/hooks/useSpecFiles.ts`, `src/components/upload/UploadedFileList.tsx` | 업로드 후 목록에 파일명/크기(예: "PRD.md · 3.2KB") 표시 확인 |
| 기능 2 | 3 | `.md` 이외 형식 업로드 시 즉시 오류+거부 | `src/hooks/useSpecFiles.ts` | `.txt`/`.pdf` 업로드 시 오류 메시지 노출 및 목록 미추가 확인 |
| 기능 2 | 4 | 리포지토리 미선택 상태 검증 시도 시 안내+미진행 | `src/components/validation/ValidateButton.tsx` | 리포지토리 미선택 상태에서 검증 버튼 클릭 시 경고만 표시되고 API 호출 미발생 확인(네트워크 탭) |
| 기능 2 | 5 | 5MB 초과 파일 업로드 거부+용량 초과 안내 | `src/hooks/useSpecFiles.ts`, `src/lib/validation/constants.ts` | 5MB 초과 더미 파일 업로드 시 거부 및 안내 문구 확인 |
| 기능 3 | 1 | 검증 요청 후 10초 이내 준수율+항목별 결과 표시 | `src/app/api/validate/route.ts`, `src/lib/validation/engine.ts` | 검증 버튼 클릭 후 결과 렌더까지 10초 이내 여부 측정 |
| 기능 3 | 2 | 항목별 PASS/FAIL + 근거(스펙 문서/항목) 표시 | `src/components/validation/ValidationResultsTable.tsx` | 각 행에 sourceFile/sourceSection/description 노출 확인 |
| 기능 3 | 3 | 코드에서 미확인 항목 → FAIL + "코드에서 확인되지 않음" | `src/lib/validation/matchers.ts` | 존재하지 않는 파일 경로를 명시한 스펙 업로드 시 해당 항목 FAIL 및 사유 문구 확인 |
| 기능 3 | 4 | 접근 오류 시 사유 표시+이전 결과 미잔존 | `src/app/api/validate/route.ts`, `src/hooks/useValidation.ts` | 삭제되었거나 권한 없는 리포지토리로 검증 시도 시 오류 메시지 노출 및 결과 영역 비표시 확인 |
| 기능 3 | 5 | 재검증 시 이전 결과가 새 결과로 교체 | `src/hooks/useValidation.ts` | 동일 조건으로 2회 검증 실행 시 결과 영역이 최신 응답으로 교체되는지 확인 |

---

## 향후 확장 (MVP 이후, 참고용)
- GitHub App 전환을 통한 세분화된 읽기 전용 권한 부여
- 검증 항목 매칭을 키워드 휴리스틱에서 정적 분석(TS Compiler API) 기반으로 고도화
- 검증 이력 영구 저장(추후 DB 도입 시 `src/lib/db` 및 스키마 추가)
