import { Lock } from "lucide-react";

import { cn, formatRelativeTime } from "@/lib/utils";
import type { GitHubRepo } from "@/types/github";

interface RepoListItemProps {
  repo: GitHubRepo;
  isSelected: boolean;
  onSelect: (repo: GitHubRepo) => void;
}

export function RepoListItem({ repo, isSelected, onSelect }: RepoListItemProps) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(repo)}
        aria-pressed={isSelected}
        className={cn(
          "flex w-full items-center justify-between gap-4 rounded-md border px-4 py-3 text-left transition-colors",
          isSelected
            ? "border-primary bg-secondary"
            : "border-border bg-background hover:bg-accent"
        )}
      >
        <div className="flex min-w-0 flex-col">
          <span className="flex items-center gap-1.5 truncate font-medium">
            {repo.private && <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
            {repo.fullName}
          </span>
          <span className="text-sm text-muted-foreground">
            최근 업데이트: {formatRelativeTime(repo.updatedAt)}
          </span>
        </div>
      </button>
    </li>
  );
}
