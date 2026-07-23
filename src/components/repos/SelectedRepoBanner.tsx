import { CheckCircle2 } from "lucide-react";

import type { GitHubRepo } from "@/types/github";

interface SelectedRepoBannerProps {
  repo: GitHubRepo;
}

export function SelectedRepoBanner({ repo }: SelectedRepoBannerProps) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-primary bg-secondary px-4 py-3 text-sm">
      <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
      <span>
        선택된 리포지토리: <strong className="font-semibold">{repo.fullName}</strong>
      </span>
    </div>
  );
}
