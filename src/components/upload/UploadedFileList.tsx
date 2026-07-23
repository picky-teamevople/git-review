import { FileText, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";
import type { SpecFileEntry } from "@/hooks/useSpecFiles";

interface UploadedFileListProps {
  files: SpecFileEntry[];
  onRemove: (name: string) => void;
}

export function UploadedFileList({ files, onRemove }: UploadedFileListProps) {
  if (files.length === 0) {
    return <p className="text-sm text-muted-foreground">업로드된 스펙 파일이 없습니다.</p>;
  }

  return (
    <ul className="flex flex-col gap-2" aria-label="업로드된 스펙 파일 목록">
      {files.map((entry) => (
        <li
          key={entry.name}
          className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm"
        >
          <span className="flex min-w-0 items-center gap-2">
            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">
              {entry.name} · {formatBytes(entry.size)}
            </span>
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`${entry.name} 삭제`}
            onClick={() => onRemove(entry.name)}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </li>
      ))}
    </ul>
  );
}
