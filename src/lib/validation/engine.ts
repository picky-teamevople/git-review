import { getFileContentsBatch, getRepoTreePaths } from "@/lib/github";
import { MAX_FETCH_FILES } from "@/lib/validation/constants";
import {
  matchAcceptanceCriterionItem,
  matchFilePathItem,
  matchIdentifierItem,
} from "@/lib/validation/matchers";
import { parseMarkdownSpec } from "@/lib/validation/parseSpec";
import type { SpecCheckItem, UploadedSpecFile } from "@/types/spec";
import type { ValidationReport, ValidationResultItem } from "@/types/validation";

export interface RunValidationParams {
  accessToken: string;
  owner: string;
  repo: string;
  specFiles: UploadedSpecFile[];
}

export async function runValidation(params: RunValidationParams): Promise<ValidationReport> {
  const { accessToken, owner, repo, specFiles } = params;

  // 1) 각 specFiles를 parseMarkdownSpec으로 파싱해 SpecCheckItem[] 통합
  const items: SpecCheckItem[] = specFiles.flatMap((file) =>
    parseMarkdownSpec(file.name, file.content)
  );

  // 2) 리포지토리 트리 조회(접근 불가 시 여기서 예외 발생 → route handler가 사용자 메시지로 변환)
  const treePaths = await getRepoTreePaths(accessToken, owner, repo);

  // 3) FILE_PATH 항목이 참조하는 경로만 골라 getFileContentsBatch 호출(MAX_FETCH_FILES 상한 적용)
  const referencedPaths = Array.from(
    new Set(
      items
        .filter((item) => item.kind === "FILE_PATH")
        .map((item) => item.keywords[0])
        .filter((path): path is string => Boolean(path))
    )
  ).slice(0, MAX_FETCH_FILES);

  const fileContents = await getFileContentsBatch(accessToken, owner, repo, referencedPaths);

  // 4) matchers로 각 항목 판정 → ValidationResultItem[] 생성
  const results: ValidationResultItem[] = items.map((item) => {
    switch (item.kind) {
      case "FILE_PATH":
        return matchFilePathItem(item, treePaths);
      case "IDENTIFIER":
        return matchIdentifierItem(item, fileContents);
      case "ACCEPTANCE_CRITERION":
      default:
        return matchAcceptanceCriterionItem(item, treePaths, fileContents);
    }
  });

  // 5) complianceRate 계산 후 ValidationReport 반환
  const totalCount = results.length;
  const passCount = results.filter((result) => result.status === "PASS").length;
  const failCount = totalCount - passCount;
  const complianceRate = totalCount === 0 ? 0 : Math.round((passCount / totalCount) * 100);

  return {
    repoFullName: `${owner}/${repo}`,
    generatedAt: new Date().toISOString(),
    complianceRate,
    totalCount,
    passCount,
    failCount,
    results,
  };
}
