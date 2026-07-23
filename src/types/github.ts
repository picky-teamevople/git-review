export interface GitHubRepo {
  id: number;
  fullName: string; // "owner/repo"
  name: string;
  owner: string;
  private: boolean;
  updatedAt: string; // ISO 8601
  defaultBranch: string;
}
