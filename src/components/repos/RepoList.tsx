import { RepoListItem } from "@/components/repos/RepoListItem";
import type { GitHubRepo } from "@/types/github";

interface RepoListProps {
  repos: GitHubRepo[];
  selectedRepo: GitHubRepo | null;
  onSelect: (repo: GitHubRepo) => void;
}

export function RepoList({ repos, selectedRepo, onSelect }: RepoListProps) {
  if (repos.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        리포지토리가 없습니다
      </p>
    );
  }

  return (
    <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto" aria-label="리포지토리 목록">
      {repos.map((repo) => (
        <RepoListItem
          key={repo.id}
          repo={repo}
          isSelected={selectedRepo?.id === repo.id}
          onSelect={onSelect}
        />
      ))}
    </ul>
  );
}
