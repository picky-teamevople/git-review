import { Octokit } from "@octokit/rest";
import type { GitHubRepo } from "@/types/github";

const CONCURRENCY_LIMIT = 5;

export function createOctokit(accessToken: string): Octokit {
  return new Octokit({ auth: accessToken });
}

export async function listUserRepos(accessToken: string): Promise<GitHubRepo[]> {
  const octokit = createOctokit(accessToken);
  const { data } = await octokit.repos.listForAuthenticatedUser({
    sort: "updated",
    per_page: 100,
  });

  return data.map((repo) => ({
    id: repo.id,
    fullName: repo.full_name,
    name: repo.name,
    owner: repo.owner.login,
    private: repo.private,
    updatedAt: repo.updated_at ?? new Date().toISOString(),
    defaultBranch: repo.default_branch ?? "main",
  }));
}

export async function getRepoTreePaths(
  accessToken: string,
  owner: string,
  repo: string
): Promise<string[]> {
  const octokit = createOctokit(accessToken);

  const { data: repoData } = await octokit.repos.get({ owner, repo });
  const branch = repoData.default_branch;

  const { data: refData } = await octokit.git.getRef({
    owner,
    repo,
    ref: `heads/${branch}`,
  });

  const { data: treeData } = await octokit.git.getTree({
    owner,
    repo,
    tree_sha: refData.object.sha,
    recursive: "1",
  });

  return treeData.tree
    .filter((entry) => entry.type === "blob" && typeof entry.path === "string")
    .map((entry) => entry.path as string);
}

export async function getFileContentsBatch(
  accessToken: string,
  owner: string,
  repo: string,
  paths: string[]
): Promise<Map<string, string>> {
  const octokit = createOctokit(accessToken);
  const result = new Map<string, string>();

  for (let i = 0; i < paths.length; i += CONCURRENCY_LIMIT) {
    const batch = paths.slice(i, i + CONCURRENCY_LIMIT);
    const settled = await Promise.all(
      batch.map(async (path) => {
        try {
          const { data } = await octokit.repos.getContent({ owner, repo, path });
          if (!Array.isArray(data) && data.type === "file" && data.content) {
            const content = Buffer.from(data.content, "base64").toString("utf-8");
            return { path, content };
          }
          return null;
        } catch {
          return null;
        }
      })
    );

    for (const entry of settled) {
      if (entry) result.set(entry.path, entry.content);
    }
  }

  return result;
}

/**
 * /api/repos 에서 발생하는 GitHub API 오류를 사용자 안내 메시지로 변환한다.
 */
export function toUserMessage(err: unknown): string {
  const status = getErrorStatus(err);

  if (status === 401 || status === 403) {
    return "GitHub 인증 정보가 유효하지 않습니다. 다시 로그인해주세요.";
  }
  if (status === 404) {
    return "리포지토리 정보를 찾을 수 없습니다.";
  }

  return "GitHub 리포지토리 목록을 불러오는 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
}

/**
 * /api/validate 검증 과정에서 발생하는 리포지토리 접근 오류를 사용자 안내 메시지로 변환한다.
 */
export function toRepoErrorMessage(err: unknown): string {
  const status = getErrorStatus(err);

  if (status === 404) {
    return "리포지토리를 찾을 수 없습니다(삭제되었거나 접근 권한이 없습니다).";
  }
  if (status === 403) {
    return "리포지토리에 대한 접근 권한이 없습니다.";
  }
  if (status === 401) {
    return "GitHub 인증 정보가 유효하지 않습니다. 다시 로그인해주세요.";
  }

  return "검증 도중 리포지토리 접근 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
}

function getErrorStatus(err: unknown): number | undefined {
  if (err && typeof err === "object" && "status" in err) {
    const status = (err as { status?: unknown }).status;
    if (typeof status === "number") return status;
  }
  return undefined;
}
