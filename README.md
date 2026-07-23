# SDD 준수 검증 대시보드 (SDD Compliance Dashboard)

GitHub 리포지토리와 사용자가 업로드한 SDD(Spec-Driven Development) 스펙 문서(PRD.md, TECH_SPEC.md 등)를 대조하여, 실제 코드가 스펙을 얼마나 준수하고 있는지 확인할 수 있는 대시보드입니다.

- 기획: `claudedocs/PRD.md`
- 설계: `claudedocs/TECH_SPEC.md`

## 기술 스택

Next.js 14(App Router) · Auth.js(NextAuth) v5 GitHub Provider · Octokit · Tailwind CSS · shadcn/ui 스타일 컴포넌트

## 환경 변수 설정

프로젝트를 실행하려면 프로젝트 루트에 `.env.local` 파일을 생성하고 아래 값을 채워야 합니다. (`.env.local.example` 참고)

| 변수 | 설명 |
|------|------|
| `AUTH_SECRET` | Auth.js JWT 서명 키. `openssl rand -base64 32` 명령으로 생성 |
| `AUTH_GITHUB_ID` | GitHub OAuth App Client ID |
| `AUTH_GITHUB_SECRET` | GitHub OAuth App Client Secret |
| `AUTH_TRUST_HOST` | Vercel Preview 배포 대응을 위해 `true` 설정 |

### GitHub OAuth App 생성 방법

1. GitHub → Settings → Developer settings → OAuth Apps → New OAuth App
2. Homepage URL: `http://localhost:3000` (배포 시 실제 도메인)
3. Authorization callback URL: `http://localhost:3000/api/auth/callback/github` (배포 시 `https://<vercel-domain>/api/auth/callback/github`)
4. 발급된 Client ID/Secret을 `.env.local`의 `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`에 입력

이 앱은 리포지토리에 대해 읽기 전용으로만 동작하며, 코드에 대한 쓰기/변경 API를 호출하지 않습니다.

## 실행 방법

```bash
npm install
npm run dev
```

[http://localhost:3000](http://localhost:3000) 에서 확인할 수 있습니다.

## 주요 제약사항

- 별도의 영구 데이터베이스를 사용하지 않습니다. 로그인 세션(JWT)만 유지되며, 업로드한 스펙 파일과 검증 결과는 세션이 종료되면(로그아웃/새로고침) 함께 소멸합니다.
- 스펙 문서는 사용자가 직접 업로드한 `.md` 파일만을 대상으로 하며, GitHub 리포지토리에서 자동으로 가져오지 않습니다.
