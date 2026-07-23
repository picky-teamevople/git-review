import type { SpecCheckItem, SpecItemKind, SpecKind } from "@/types/spec";

const SECTION_HEADING_REGEX = /^#{1,3}\s+(.+)$/;
const CHECKLIST_REGEX = /^-\s*\[[ xX]\]\s*(.+)$/;
const CODE_FENCE_REGEX = /^```/;
const INLINE_FILE_PATH_REGEX = /`([\w./-]+\.[a-zA-Z0-9]+)`/g;
const IDENTIFIER_DECLARATION_REGEX =
  /(?:export\s+)?(?:async\s+)?(?:function|interface|type|class)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g;

/**
 * 파일명/내용을 바탕으로 스펙 문서 종류를 판별한다.
 */
export function detectSpecKind(fileName: string, content: string): SpecKind {
  const normalizedName = fileName.toUpperCase();
  const normalizedContent = content.toUpperCase();

  if (normalizedName.includes("TECH_SPEC") || normalizedName.includes("TECH-SPEC")) {
    return "TECH_SPEC";
  }
  if (normalizedName.includes("PRD")) {
    return "PRD";
  }
  if (normalizedContent.includes("TECH_SPEC") || normalizedContent.startsWith("# TECH")) {
    return "TECH_SPEC";
  }
  if (normalizedContent.includes("# PRD") || normalizedContent.includes("PRD:")) {
    return "PRD";
  }
  return "UNKNOWN";
}

/**
 * 업로드된 마크다운 스펙 문서에서 검증 항목(SpecCheckItem)을 추출한다.
 * - "- [ ] ..." 체크리스트 라인 -> ACCEPTANCE_CRITERION
 * - 인라인 코드 중 파일 경로 형태 토큰 -> FILE_PATH
 * - 펜스 코드블록 내 function/interface/type/class 식별자 -> IDENTIFIER
 */
export function parseMarkdownSpec(fileName: string, content: string): SpecCheckItem[] {
  const items: SpecCheckItem[] = [];
  const lines = content.split(/\r?\n/);

  let currentSection = fileName;
  let inCodeFence = false;
  const seenFilePaths = new Set<string>();
  let index = 0;

  const nextId = () => `${fileName}:${index++}`;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (CODE_FENCE_REGEX.test(line)) {
      inCodeFence = !inCodeFence;
      continue;
    }

    const headingMatch = !inCodeFence && line.match(SECTION_HEADING_REGEX);
    if (headingMatch) {
      currentSection = headingMatch[1].trim();
    }

    if (inCodeFence) {
      let identifierMatch: RegExpExecArray | null;
      IDENTIFIER_DECLARATION_REGEX.lastIndex = 0;
      while ((identifierMatch = IDENTIFIER_DECLARATION_REGEX.exec(rawLine)) !== null) {
        const identifier = identifierMatch[1];
        items.push(
          buildItem(nextId(), fileName, currentSection, identifier, "IDENTIFIER", [identifier])
        );
      }
      continue;
    }

    const checklistMatch = line.match(CHECKLIST_REGEX);
    if (checklistMatch) {
      const description = checklistMatch[1].trim();
      const keywords = extractKeywords(description);
      items.push(
        buildItem(
          nextId(),
          fileName,
          currentSection,
          description,
          "ACCEPTANCE_CRITERION",
          keywords
        )
      );
    }

    let filePathMatch: RegExpExecArray | null;
    INLINE_FILE_PATH_REGEX.lastIndex = 0;
    while ((filePathMatch = INLINE_FILE_PATH_REGEX.exec(line)) !== null) {
      const path = filePathMatch[1];
      const dedupeKey = `${currentSection}:${path}`;
      if (path.includes("/") && !seenFilePaths.has(dedupeKey)) {
        seenFilePaths.add(dedupeKey);
        items.push(buildItem(nextId(), fileName, currentSection, path, "FILE_PATH", [path]));
      }
    }
  }

  return items;
}

function buildItem(
  id: string,
  sourceFile: string,
  sourceSection: string,
  description: string,
  kind: SpecItemKind,
  keywords: string[]
): SpecCheckItem {
  return {
    id,
    sourceFile,
    sourceSection,
    description,
    kind,
    keywords,
  };
}

function extractKeywords(text: string): string[] {
  const backtickTokens = [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
  const withoutBackticks = text.replace(/`[^`]+`/g, " ");
  const wordTokens = withoutBackticks
    .split(/[^\p{L}\p{N}_./-]+/u)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2);

  return Array.from(new Set([...backtickTokens, ...wordTokens]));
}
