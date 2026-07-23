"use client";

import { useState } from "react";
import type { Session } from "next-auth";

import { LoginButton } from "@/components/auth/LoginButton";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { RepoList } from "@/components/repos/RepoList";
import { SelectedRepoBanner } from "@/components/repos/SelectedRepoBanner";
import { SpecFileUploader } from "@/components/upload/SpecFileUploader";
import { UploadedFileList } from "@/components/upload/UploadedFileList";
import { ValidateButton } from "@/components/validation/ValidateButton";
import { ComplianceSummary } from "@/components/validation/ComplianceSummary";
import { ValidationResultsTable } from "@/components/validation/ValidationResultsTable";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRepos } from "@/hooks/useRepos";
import { useSpecFiles } from "@/hooks/useSpecFiles";
import { useValidation } from "@/hooks/useValidation";
import type { GitHubRepo } from "@/types/github";

interface DashboardProps {
  session: Session | null;
}

export function Dashboard({ session }: DashboardProps) {
  const isAuthenticated = Boolean(session?.user);

  const { repos, isLoading: isReposLoading, error: reposError } = useRepos(isAuthenticated);
  const { files, addFiles, removeFile, error: specError } = useSpecFiles();
  const { report, isValidating, error: validationError, runValidation } = useValidation();

  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);

  if (!isAuthenticated) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-6 px-4 text-center">
        <div>
          <h1 className="text-2xl font-bold">SDD 준수 검증 대시보드</h1>
          <p className="mt-2 text-muted-foreground">
            GitHub 리포지토리와 업로드한 스펙 문서를 대조해 준수율을 확인하세요.
          </p>
        </div>
        <LoginButton />
        <p className="text-xs text-muted-foreground">
          이 앱은 코드를 읽기만 하며 어떤 변경도 수행하지 않습니다.
        </p>
      </main>
    );
  }

  const handleValidate = () => {
    if (!selectedRepo) return;
    void runValidation(selectedRepo, files);
  };

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">SDD 준수 검증 대시보드</h1>
          <p className="text-sm text-muted-foreground">
            {session?.user?.name ?? session?.user?.email} 님으로 로그인됨
          </p>
        </div>
        <LogoutButton />
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>1. 리포지토리 선택</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {reposError && (
              <Alert variant="destructive">
                <AlertTitle>리포지토리 목록을 불러올 수 없습니다</AlertTitle>
                <AlertDescription>{reposError}</AlertDescription>
              </Alert>
            )}
            {isReposLoading && (
              <p className="text-sm text-muted-foreground">리포지토리 목록을 불러오는 중...</p>
            )}
            {!isReposLoading && !reposError && (
              <RepoList repos={repos} selectedRepo={selectedRepo} onSelect={setSelectedRepo} />
            )}
            {selectedRepo && <SelectedRepoBanner repo={selectedRepo} />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. 스펙 파일 업로드</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <SpecFileUploader onFilesSelected={addFiles} error={specError} />
            <UploadedFileList files={files} onRemove={removeFile} />
            <ValidateButton
              selectedRepo={selectedRepo}
              specFiles={files}
              onValidate={handleValidate}
              isValidating={isValidating}
            />
          </CardContent>
        </Card>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">3. 검증 결과</h2>
        {validationError && (
          <Alert variant="destructive">
            <AlertTitle>검증에 실패했습니다</AlertTitle>
            <AlertDescription>{validationError}</AlertDescription>
          </Alert>
        )}
        {report && (
          <div className="flex flex-col gap-4">
            <ComplianceSummary report={report} />
            <Card>
              <CardContent className="pt-6">
                <ValidationResultsTable results={report.results} />
              </CardContent>
            </Card>
          </div>
        )}
        {!report && !validationError && (
          <p className="text-sm text-muted-foreground">
            아직 검증 결과가 없습니다. 리포지토리를 선택하고 스펙 파일을 업로드한 뒤 검증을
            시작하세요.
          </p>
        )}
      </section>
    </main>
  );
}
