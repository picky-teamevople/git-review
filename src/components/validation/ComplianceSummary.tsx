import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { ValidationReport } from "@/types/validation";

interface ComplianceSummaryProps {
  report: ValidationReport;
}

export function ComplianceSummary({ report }: ComplianceSummaryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>전체 준수율</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold">{report.complianceRate}%</span>
          <span className="text-sm text-muted-foreground">
            {report.repoFullName} · 총 {report.totalCount}개 항목
          </span>
        </div>
        <Progress
          value={report.complianceRate}
          aria-label="전체 준수율"
          aria-valuenow={report.complianceRate}
        />
        <div className="flex gap-4 text-sm">
          <span className="text-success">PASS {report.passCount}건</span>
          <span className="text-destructive">FAIL {report.failCount}건</span>
        </div>
      </CardContent>
    </Card>
  );
}
