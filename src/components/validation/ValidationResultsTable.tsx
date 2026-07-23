import { StatusBadge } from "@/components/validation/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ValidationResultItem } from "@/types/validation";

interface ValidationResultsTableProps {
  results: ValidationResultItem[];
}

export function ValidationResultsTable({ results }: ValidationResultsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-24">상태</TableHead>
          <TableHead>근거 문서</TableHead>
          <TableHead>근거 섹션</TableHead>
          <TableHead>검증 항목</TableHead>
          <TableHead>판정 근거</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {results.map((result) => (
          <TableRow key={result.item.id}>
            <TableCell>
              <StatusBadge status={result.status} />
            </TableCell>
            <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
              {result.item.sourceFile}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {result.item.sourceSection}
            </TableCell>
            <TableCell className="max-w-md text-sm">{result.item.description}</TableCell>
            <TableCell className="max-w-xs text-sm text-muted-foreground">
              {result.evidence}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
