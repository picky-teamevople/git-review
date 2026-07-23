import type { SpecCheckItem } from "@/types/spec";
import type { ValidationResultItem } from "@/types/validation";

const NOT_FOUND_EVIDENCE = "코드에서 확인되지 않음";

/**
 * FILE_PATH 항목: 리포지토리 트리 경로 목록에 정확히 존재하는지 확인한다.
 */
export function matchFilePathItem(
  item: SpecCheckItem,
  treePaths: string[]
): ValidationResultItem {
  const targetPath = item.keywords[0] ?? item.description;
  const normalizedTarget = targetPath.replace(/^\.\//, "");

  const matchedPath = treePaths.find(
    (path) => path === normalizedTarget || path.endsWith(`/${normalizedTarget}`)
  );

  if (matchedPath) {
    return {
      item,
      status: "PASS",
      evidence: `리포지토리 파일 트리에서 경로를 확인함: ${matchedPath}`,
      matchedPath,
    };
  }

  return {
    item,
    status: "FAIL",
    evidence: NOT_FOUND_EVIDENCE,
  };
}

/**
 * IDENTIFIER 항목: 조회된 파일 내용 중 식별자 문자열 포함 여부를 확인한다.
 */
export function matchIdentifierItem(
  item: SpecCheckItem,
  fileContents: Map<string, string>
): ValidationResultItem {
  const identifier = item.keywords[0] ?? item.description;
  const boundaryRegex = new RegExp(`\\b${escapeRegExp(identifier)}\\b`);

  for (const [path, content] of fileContents.entries()) {
    if (boundaryRegex.test(content)) {
      return {
        item,
        status: "PASS",
        evidence: `${path} 파일 내용에서 식별자 "${identifier}" 를 확인함`,
        matchedPath: path,
      };
    }
  }

  return {
    item,
    status: "FAIL",
    evidence: NOT_FOUND_EVIDENCE,
  };
}

/**
 * ACCEPTANCE_CRITERION 항목: 설명에서 추출한 키워드가 트리 경로명 또는
 * 조회된 파일 내용 중 하나라도 매칭되면 PASS로 판정한다.
 */
export function matchAcceptanceCriterionItem(
  item: SpecCheckItem,
  treePaths: string[],
  fileContents: Map<string, string>
): ValidationResultItem {
  const candidateKeywords = item.keywords.filter((keyword) => keyword.length >= 2);

  for (const keyword of candidateKeywords) {
    const matchedPath = treePaths.find((path) =>
      path.toLowerCase().includes(keyword.toLowerCase())
    );
    if (matchedPath) {
      return {
        item,
        status: "PASS",
        evidence: `리포지토리 경로 "${matchedPath}"에서 키워드 "${keyword}"를 확인함`,
        matchedPath,
      };
    }

    for (const [path, content] of fileContents.entries()) {
      if (content.includes(keyword)) {
        return {
          item,
          status: "PASS",
          evidence: `${path} 파일 내용에서 키워드 "${keyword}"를 확인함`,
          matchedPath: path,
        };
      }
    }
  }

  return {
    item,
    status: "FAIL",
    evidence: NOT_FOUND_EVIDENCE,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
