"use client";

import { useState } from "react";
import { Loader2, PlayCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { SpecFileEntry } from "@/hooks/useSpecFiles";
import type { GitHubRepo } from "@/types/github";

interface ValidateButtonProps {
  selectedRepo: GitHubRepo | null;
  specFiles: SpecFileEntry[];
  onValidate: () => void;
  isValidating: boolean;
}

export function ValidateButton({
  selectedRepo,
  specFiles,
  onValidate,
  isValidating,
}: ValidateButtonProps) {
  const [warning, setWarning] = useState<string | null>(null);

  const handleClick = () => {
    if (!selectedRepo) {
      setWarning("리포지토리를 먼저 선택하세요");
      return;
    }
    setWarning(null);
    onValidate();
  };

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" onClick={handleClick} disabled={isValidating}>
        {isValidating ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <PlayCircle className="h-4 w-4" aria-hidden="true" />
        )}
        {isValidating ? "검증 중..." : `검증 시작 (${specFiles.length}개 파일)`}
      </Button>
      {warning && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{warning}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
