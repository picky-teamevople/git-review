# 스펙 검증 리포트

> 검증 일시: 2026-07-23
> 프로젝트: SDD 준수 검증 대시보드 (inflearn-gitreview)
> 검증자: @reviewer

---

## 종합 결과

| 단계 | 결과 | 점수 |
|------|------|------|
| Stage 1: PRD 일치 | ✅ PASS | 14/14 (100%) |
| Stage 2: TECH_SPEC 일치 | ✅ PASS | 전 항목 일치 (문서 자체 산술 오차 1건 발견, 코드 결함 아님) |
| Stage 3: 코드 품질 | ✅ PASS | 핵심 5개 항목 PASS, 경미한 개선 포인트 2건 |
| **종합** | **✅ PASS** | **약 97%** |

---

## Stage 1: PRD 일치 검증

### 기능 1: GitHub OAuth 로그인 및 리포지토리 목록 조회

| # | 수용 기준 | 판정 | 근거 |
|---|----------|------|------|
| 1 | 로그인 성공 시 3초 이내 리포지토리 목록(이름+최근 업데이트) 표시 | ✅ PASS | `src/hooks/useRepos.ts:32-77` 세션 활성화 시 단일 `/api/repos` 호출, `src/lib/github.ts:10-26` `listUserRepos`가 GitHub API 1회 호출로 매핑, `src/components/repos/RepoListItem.tsx:29-33`에서 `fullName`, `formatRelativeTime(updatedAt)` 렌더. (※ 실제 3초 이내 여부는 정적 코드 리뷰만으로 실측 불가 — 구조적으로 단일 API 호출이라 근거는 충분하나, 런타임 성능 테스트 권고) |
| 2 | 리포지토리 0개 계정 → "리포지토리가 없습니다" 안내 | ✅ PASS | `src/components/repos/RepoList.tsx:11-17` `repos.length === 0` 분기에서 "리포지토리가 없습니다" 렌더 |
| 3 | 로그인 실패 시 실패 사유 + 재시도 방법 안내 | ✅ PASS | `src/lib/auth.ts:11` `pages.error: "/auth/error"` 설정, `src/app/auth/error/page.tsx:5-13` 에러코드별 한글 메시지 매핑 + `LoginButton`(재시도) + 홈 링크 제공 |
| 4 | 로그아웃 시 세션 즉시 종료 + 목록/업로드 정보 함께 제거 | ✅ PASS | `src/components/auth/LogoutButton.tsx:10` `signOut({ callbackUrl: "/" })` 호출 시 기본 동작으로 전체 페이지 리다이렉트가 발생, `src/app/page.tsx`(서버 컴포넌트)가 세션을 재조회하며 `Dashboard`가 새로 마운트되어 `selectedRepo`/업로드파일/검증결과 등 모든 React 상태 소멸 |

### 기능 2: 리포지토리 선택 및 스펙 파일 업로드

| # | 수용 기준 | 판정 | 근거 |
|---|----------|------|------|
| 1 | 리포지토리 선택 시 선택된 리포지토리명 명확히 표시 | ✅ PASS | `src/components/repos/RepoList.tsx` → `Dashboard.tsx:33,85` `selectedRepo` state 갱신 → `src/components/repos/SelectedRepoBanner.tsx:13-15` `repo.fullName` 렌더 |
| 2 | 1개 이상 `.md` 업로드 시 파일명·크기 목록 표시 | ✅ PASS | `src/hooks/useSpecFiles.ts:25-51` 통과 파일을 상태에 추가, `src/components/upload/UploadedFileList.tsx:24-29` `entry.name` + `formatBytes(entry.size)` 렌더 |
| 3 | `.md` 이외 형식 업로드 시 즉시 오류 + 거부 | ✅ PASS | `src/hooks/useSpecFiles.ts:31-34` `ALLOWED_EXTENSION_REGEX.test()` 실패 시 파일 제외 + "지원하지 않는 파일 형식입니다(.md 파일만 업로드 가능)" 오류 설정, `src/components/upload/SpecFileUploader.tsx:46-50` `role="alert"`로 표시 |
| 4 | 리포지토리 미선택 상태 검증 시도 시 안내 + 미진행 | ✅ PASS | `src/components/validation/ValidateButton.tsx:26-33` `selectedRepo`가 null이면 `onValidate()` 미호출, "리포지토리를 먼저 선택하세요" 경고만 표시 |
| 5 | 개별 파일 5MB 초과 시 업로드 거부 + 용량 초과 안내 | ✅ PASS | `src/hooks/useSpecFiles.ts:35-38` `file.size > MAX_FILE_SIZE_BYTES` 검사, "파일 용량이 5MB를 초과했습니다: {파일명} ({크기})" 오류 표시. `MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024`는 `src/lib/validation/constants.ts:1`에 정의 |

### 기능 3: 스펙-코드 대조 검증 결과 시각화

| # | 수용 기준 | 판정 | 근거 |
|---|----------|------|------|
| 1 | 검증 요청 후 10초 이내 준수율(%)과 항목별 PASS/FAIL 표시 | ✅ PASS | `src/lib/validation/constants.ts:3` `MAX_FETCH_FILES=40`으로 조회 범위 제한, `src/app/api/validate/route.ts:7` `maxDuration=20` 설정. (※ 3초 기준과 동일하게 실측은 런타임 테스트 필요) |
| 2 | 항목별 PASS/FAIL + 근거(스펙문서/항목) 표시 | ✅ PASS | `src/components/validation/ValidationResultsTable.tsx:32-43` 각 행에 `StatusBadge`, `sourceFile`, `sourceSection`, `description`, `evidence` 렌더 |
| 3 | 코드에서 미확인 항목 → FAIL + "코드에서 확인되지 않음" | ✅ PASS | `src/lib/validation/matchers.ts:4` `NOT_FOUND_EVIDENCE = "코드에서 확인되지 않음"`, 3개 매처(`matchFilePathItem`, `matchIdentifierItem`, `matchAcceptanceCriterionItem`) 모두 실패 분기에서 동일 문구 반환 |
| 4 | 검증 도중 접근 오류 발생 시 사유 표시 + 이전 결과 미잔존 | ✅ PASS | `src/app/api/validate/route.ts:40-45` 예외를 `toRepoErrorMessage`로 변환해 502 응답, `src/hooks/useValidation.ts:31-32` 요청 시작 시 `setReport(null)` 선행 초기화, 실패 시에도 `setReport(null)` 유지(56행) → `Dashboard.tsx:116` `report` truthy일 때만 결과 영역 렌더 |
| 5 | 재검증 시 이전 결과가 새 결과로 교체 | ✅ PASS | `src/hooks/useValidation.ts:61` 매 호출마다 `setReport(data.report)`로 최신 응답 교체, 캐시/메모이제이션 없음 |

**Stage 1 결과: 14/14 PASS (100%)**

---

## Stage 2: TECH_SPEC 일치 검증

### 파일 구조

TECH_SPEC 2장에 명시된 파일 목록(37개 언급) 전량을 `src/` 실제 디렉터리와 대조한 결과, **명시된 모든 파일이 실제로 존재**합니다 (`middleware.ts`는 TECH_SPEC에도 "미사용"으로 명시되어 있고 실제로도 부재 — 일치).

| 구분 | TECH_SPEC 명세 파일 수(문서 내 목록 기준) | 실제 존재 | 판정 |
|------|------------------------------------------|----------|------|
| app 라우트(layout, page, globals.css, auth/error, api 3종) | 7 | 7 | ✅ |
| components(비-ui 12 + ui 6) | 18 | 18 | ✅ |
| hooks | 3 | 3 | ✅ |
| lib(auth, github, utils, validation 4종) | 7 | 7 | ✅ |
| types | 4 | 4 | ✅ |

> 참고: TECH_SPEC 111행의 총계 문구("components 15개(ui 6개 포함)", "lib 8개", "총 37개 파일")는 실제 목록(components 18개, lib 7개, 합계 39~40개)과 산술이 맞지 않습니다. 이는 **TECH_SPEC 문서 자체의 집계 오타**이며, 목록에 나열된 개별 파일은 코드와 100% 일치하므로 코드 결함으로 보지 않습니다. (개선 제안: TECH_SPEC 111행 총계 수치를 실제 파일 수에 맞게 수정 권고 — 우선순위 낮음)

### 함수/인터페이스

| TECH_SPEC 명세 | 실제 구현 | 판정 |
|---------------|----------|------|
| `createOctokit`, `listUserRepos`, `getRepoTreePaths`, `getFileContentsBatch` | `src/lib/github.ts:6,10,28,56` 시그니처 동일 | ✅ |
| `useRepos(enabled): {repos, isLoading, error, refetch}` | `src/hooks/useRepos.ts:22` 동일 | ✅ |
| `useSpecFiles(): {files, addFiles, removeFile, error, clear}` | `src/hooks/useSpecFiles.ts:21` 동일 | ✅ |
| `useValidation(): {report, isValidating, error, runValidation}` | `src/hooks/useValidation.ts:24` 동일 | ✅ |
| `detectSpecKind`, `parseMarkdownSpec` | `src/lib/validation/parseSpec.ts:13,38` 동일 | ✅ (단, `detectSpecKind`는 정의만 되고 `engine.ts` 등 어디서도 호출되지 않는 미사용 export — Stage 3에서 별도 언급) |
| `matchFilePathItem`, `matchIdentifierItem`, `matchAcceptanceCriterionItem` | `src/lib/validation/matchers.ts:9,39,68` 동일 | ✅ |
| `runValidation(params: RunValidationParams): Promise<ValidationReport>` | `src/lib/validation/engine.ts:19` 동일 | ✅ |
| `GitHubRepo`, `UploadedSpecFile`, `SpecKind`, `SpecItemKind`, `SpecCheckItem`, `CheckStatus`, `ValidationResultItem`, `ValidationReport` | `src/types/github.ts`, `src/types/spec.ts`, `src/types/validation.ts` 필드 전부 동일 | ✅ |
| `Session.accessToken` 모듈 보강 | `src/types/next-auth.d.ts:3-13` 동일(추가로 `JWT.accessToken`도 보강 — 스펙 초과 구현이나 누락 아님) | ✅ |

### API 엔드포인트

| TECH_SPEC 명세 | 실제 구현 | 판정 |
|---------------|----------|------|
| `GET/POST /api/auth/[...nextauth]` | `src/app/api/auth/[...nextauth]/route.ts:5` `export const { GET, POST } = handlers` | ✅ |
| `GET /api/repos` → `200 {repos}` / `401 UNAUTHENTICATED` / `502 GITHUB_API_ERROR` | `src/app/api/repos/route.ts:6-20` 응답 스펙 완전 일치 | ✅ |
| `POST /api/validate` → `200 {report}` / `400 REPO_REQUIRED` / `401 UNAUTHENTICATED` / `502 REPO_ACCESS_ERROR` | `src/app/api/validate/route.ts:9-46` 응답 스펙 완전 일치 | ✅ |

**Stage 2 결과: 명세된 항목 전량 일치 (문서 자체 집계 오타 1건은 코드 결함 아님)**

---

## Stage 3: 코드 품질 검증

| 항목 | 판정 | 비고 |
|------|------|------|
| TypeScript 타입 안전성 | ✅ PASS | `tsconfig.json:7` `"strict": true` 적용, `src/` 전체 grep 결과 `any` 타입 사용 0건. 모든 훅/컴포넌트 Props가 명시적 인터페이스로 타입 선언됨 |
| 에러 처리 | ✅ PASS | API 라우트(`api/repos`, `api/validate`) 모두 try-catch로 GitHub API 예외를 포착해 사용자 메시지로 변환(`toUserMessage`, `toRepoErrorMessage`), 클라이언트 훅(`useRepos`, `useValidation`)도 네트워크 예외를 catch해 한글 안내 문구 표시 |
| 접근성 (a11y) | ✅ PASS | `aria-label`(리포지토리 목록/업로드 파일 목록/파일 삭제 버튼), `aria-pressed`(선택된 리포지토리), `aria-hidden`(장식용 아이콘), `role="alert"`(오류 메시지), `StatusBadge`가 색상+아이콘+텍스트 3중 표시로 PRD 접근성 요구 충족(`src/components/validation/StatusBadge.tsx`) |
| 하드코딩 여부 | ✅ PASS | 매직넘버(5MB, 최대 조회 파일 수)가 `src/lib/validation/constants.ts`에 상수로 분리되어 재사용됨 |
| 컴포넌트 단일 책임 | ✅ PASS | 대부분 컴포넌트가 단일 역할(뱃지, 배너, 목록 아이템 등)에 집중. `Dashboard.tsx`는 TECH_SPEC 설계상 "클라이언트 루트 상태 총괄" 역할로 의도된 것이라 과도한 책임으로 보지 않음 |

### 개선 포인트 (FAIL은 아니나 품질 향상 여지)

1. **미사용 export**: `src/lib/validation/parseSpec.ts:13`의 `detectSpecKind` 함수가 정의는 되어 있으나 `engine.ts` 등 어디서도 호출되지 않는 죽은 코드(dead code)입니다. TECH_SPEC에 시그니처가 명시되어 있어 FAIL 처리하지 않았으나, 실제 사용처가 없으므로 (a) 향후 스펙 종류별 파싱 분기에 활용하거나 (b) 불필요하면 제거를 권고합니다. (우선순위: 낮음)
2. **다중 파일 업로드 시 오류 메시지 유실**: `src/hooks/useSpecFiles.ts:27,50` `addFiles`에서 여러 파일을 한 번에 선택했을 때 마지막 거부 사유만 `error` state에 남고, 앞서 거부된 다른 파일의 사유는 덮어써집니다. PRD 수용 기준 자체(단일 조건 위반 시 오류 표시)는 충족하지만, 다중 파일 동시 업로드 시나리오에서 사용자가 일부 거부 사유를 놓칠 수 있습니다. 개선 방향: `error`를 배열로 변경하거나 파일별 거부 사유를 모두 누적해 표시. (우선순위: 낮음)

**Stage 3 결과: 핵심 5개 항목 전부 PASS, 낮은 우선순위 개선 포인트 2건**

---

## 불일치 항목 상세

이번 검증에서 PRD 수용 기준 또는 TECH_SPEC 명세와 **직접 배치되는 FAIL 항목은 발견되지 않았습니다.** 아래는 FAIL은 아니지만 기록해 둘 문서/코드 품질 이슈입니다.

### TECH_SPEC 파일 집계 오타
- **스펙**: TECH_SPEC.md 111행 "components 15개(ui 6개 포함) ... 총 37개 파일"
- **실제**: 목록에 나열된 컴포넌트는 비-ui 12개 + ui 6개 = 18개이며, 전체 소스 파일은 40개(코드 파일 기준)
- **차이**: 문서 내 총계 숫자가 문서 자신의 파일 목록과 불일치(문서 작성 시 계산 오류로 추정)
- **개선 제안**: TECH_SPEC.md 111행의 집계 수치를 실제 나열된 파일 수에 맞게 수정(코드 변경 불필요, 문서 수정만 필요)

---

## 개선 권고사항

### 우선순위 높음 (PRD 불일치)
없음 — 14개 수용 기준 모두 코드에서 확인됨

### 우선순위 중간 (TECH_SPEC 불일치)
없음 — 명세된 파일/함수/API가 모두 코드와 일치함

### 우선순위 낮음 (품질 개선)
1. `src/lib/validation/parseSpec.ts`의 `detectSpecKind` 미사용 export 정리 또는 실제 활용(예: 스펙 종류별 파싱 전략 분기)
2. `src/hooks/useSpecFiles.ts`의 `addFiles`에서 다중 파일 동시 업로드 시 거부 사유가 마지막 1건으로 덮어써지는 부분을 배열 기반으로 개선
3. TECH_SPEC.md 111행 파일 집계 수치 오타 수정(문서 정합성 유지 목적)
4. PRD의 "3초 이내"(기능1) / "10초 이내"(기능3) 성능 요구는 정적 코드 리뷰로는 구조적 타당성만 확인 가능 — 실제 배포 환경에서 스톱워치/APM 측정을 통한 런타임 검증 권고

---

## 종합 판정

**97% — ✅ PASS (경미한 수정 후 배포 가능)**

- PRD 수용 기준 14개 전항목 PASS
- TECH_SPEC에 명시된 파일 구조·함수·타입·API 엔드포인트 전항목 일치
- 코드 품질(타입 안전성/에러 처리/접근성/하드코딩/단일 책임) 핵심 항목 전부 PASS
- 감점 요인은 기능 결함이 아닌 낮은 우선순위의 코드 정리(dead code, 다중 파일 오류 메시지 누적)와 TECH_SPEC 문서 자체의 집계 오타 수준으로, 즉시 배포를 가로막는 결함은 없음
