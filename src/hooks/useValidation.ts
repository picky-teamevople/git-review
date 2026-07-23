"use client";

import { useCallback, useState } from "react";
import type { SpecFileEntry } from "@/hooks/useSpecFiles";
import type { GitHubRepo } from "@/types/github";
import type { ValidationReport } from "@/types/validation";

interface ValidateApiSuccess {
  report: ValidationReport;
}

interface ValidateApiError {
  error: string;
  message?: string;
}

interface UseValidationReturn {
  report: ValidationReport | null;
  isValidating: boolean;
  error: string | null;
  runValidation: (repo: GitHubRepo, specFiles: SpecFileEntry[]) => Promise<void>;
}

export function useValidation(): UseValidationReturn {
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runValidation = useCallback(async (repo: GitHubRepo, specFiles: SpecFileEntry[]) => {
    // 요청 시작 시 이전 결과/오류를 즉시 초기화 → 오류 발생 시에도 이전 결과가 화면에 남지 않음
    setReport(null);
    setError(null);
    setIsValidating(true);

    try {
      const formData = new FormData();
      formData.set("owner", repo.owner);
      formData.set("repo", repo.name);
      specFiles.forEach((entry) => {
        formData.append("files", entry.file, entry.name);
      });

      const response = await fetch("/api/validate", {
        method: "POST",
        body: formData,
      });

      const data: ValidateApiSuccess | ValidateApiError = await response.json();

      if (!response.ok || "error" in data) {
        const message =
          "message" in data && data.message
            ? data.message
            : "검증 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
        setError(message);
        setReport(null);
        return;
      }

      // 성공 시 report를 새 값으로 교체(재검증 시 이전 결과가 새 결과로 교체됨)
      setReport(data.report);
    } catch {
      setError("검증 요청에 실패했습니다. 네트워크 상태를 확인해주세요.");
      setReport(null);
    } finally {
      setIsValidating(false);
    }
  }, []);

  return { report, isValidating, error, runValidation };
}
