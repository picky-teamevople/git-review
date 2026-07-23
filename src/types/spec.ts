export interface UploadedSpecFile {
  name: string;
  size: number; // bytes
  content: string; // 원문 마크다운 텍스트
}

export type SpecKind = "PRD" | "TECH_SPEC" | "UNKNOWN";
export type SpecItemKind = "ACCEPTANCE_CRITERION" | "FILE_PATH" | "IDENTIFIER";

export interface SpecCheckItem {
  id: string; // `${sourceFile}:${index}` 형태의 고유 키
  sourceFile: string; // 근거 파일명 (예: "PRD.md")
  sourceSection: string; // 근거 섹션 (예: "기능 1: GitHub OAuth 로그인...")
  description: string; // 체크 항목 원문(수용 기준 텍스트 또는 경로/식별자)
  kind: SpecItemKind;
  keywords: string[]; // 매칭에 사용할 키워드/경로/식별자 목록
}
