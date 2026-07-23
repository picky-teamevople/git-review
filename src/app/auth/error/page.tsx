import Link from "next/link";

import { LoginButton } from "@/components/auth/LoginButton";

const ERROR_MESSAGES: Record<string, string> = {
  AccessDenied: "GitHub 로그인 권한이 거부되었습니다. 리포지토리 접근 권한을 허용해주세요.",
  Configuration: "인증 설정에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
  Verification: "인증 확인에 실패했습니다. 다시 로그인해주세요.",
  OAuthSignin: "GitHub 로그인 요청 중 오류가 발생했습니다.",
  OAuthCallback: "GitHub 인증 콜백 처리 중 오류가 발생했습니다.",
  OAuthCreateAccount: "계정 생성 중 오류가 발생했습니다.",
  Default: "로그인 중 알 수 없는 오류가 발생했습니다.",
};

interface AuthErrorPageProps {
  searchParams: { error?: string };
}

export default function AuthErrorPage({ searchParams }: AuthErrorPageProps) {
  const errorCode = searchParams.error ?? "Default";
  const message = ERROR_MESSAGES[errorCode] ?? ERROR_MESSAGES.Default;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-xl font-bold">로그인에 실패했습니다</h1>
      <p className="text-muted-foreground">{message}</p>
      <LoginButton label="다시 로그인" />
      <Link href="/" className="text-sm text-muted-foreground underline">
        홈으로 돌아가기
      </Link>
    </main>
  );
}
