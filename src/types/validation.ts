import type { SpecCheckItem } from "@/types/spec";

export type CheckStatus = "PASS" | "FAIL";

export interface ValidationResultItem {
  item: SpecCheckItem;
  status: CheckStatus;
  evidence: string; // 판정 근거 또는 "코드에서 확인되지 않음"
  matchedPath?: string;
}

export interface ValidationReport {
  repoFullName: string;
  generatedAt: string; // ISO 8601
  complianceRate: number; // 0-100
  totalCount: number;
  passCount: number;
  failCount: number;
  results: ValidationResultItem[];
}
