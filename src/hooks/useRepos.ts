"use client";

import { useCallback, useEffect, useState } from "react";
import type { GitHubRepo } from "@/types/github";

interface ReposApiSuccess {
  repos: GitHubRepo[];
}

interface ReposApiError {
  error: string;
  message?: string;
}

interface UseReposReturn {
  repos: GitHubRepo[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useRepos(enabled: boolean): UseReposReturn {
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refetchToken, setRefetchToken] = useState(0);

  const refetch = useCallback(() => {
    setRefetchToken((token) => token + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setRepos([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchRepos() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/repos");
        const data: ReposApiSuccess | ReposApiError = await response.json();

        if (cancelled) return;

        if (!response.ok || "error" in data) {
          const message =
            "message" in data && data.message
              ? data.message
              : "리포지토리 목록을 불러오지 못했습니다.";
          setError(message);
          setRepos([]);
          return;
        }

        setRepos(data.repos);
      } catch {
        if (!cancelled) {
          setError("리포지토리 목록을 불러오지 못했습니다. 네트워크 상태를 확인해주세요.");
          setRepos([]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchRepos();

    return () => {
      cancelled = true;
    };
  }, [enabled, refetchToken]);

  return { repos, isLoading, error, refetch };
}
