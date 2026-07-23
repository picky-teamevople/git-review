"use client";

import { useCallback, useState } from "react";
import { ALLOWED_EXTENSION_REGEX, MAX_FILE_SIZE_BYTES } from "@/lib/validation/constants";
import { formatBytes } from "@/lib/utils";

export interface SpecFileEntry {
  file: File;
  name: string;
  size: number;
}

interface UseSpecFilesReturn {
  files: SpecFileEntry[];
  addFiles: (fileList: FileList) => void; // 확장자/용량 검증 후 통과분만 추가
  removeFile: (name: string) => void;
  error: string | null; // 최근 거부 사유
  clear: () => void;
}

export function useSpecFiles(): UseSpecFilesReturn {
  const [files, setFiles] = useState<SpecFileEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const addFiles = useCallback((fileList: FileList) => {
    const incoming = Array.from(fileList);
    let latestError: string | null = null;
    const accepted: SpecFileEntry[] = [];

    for (const file of incoming) {
      if (!ALLOWED_EXTENSION_REGEX.test(file.name)) {
        latestError = "지원하지 않는 파일 형식입니다(.md 파일만 업로드 가능)";
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        latestError = `파일 용량이 5MB를 초과했습니다: ${file.name} (${formatBytes(file.size)})`;
        continue;
      }
      accepted.push({ file, name: file.name, size: file.size });
    }

    if (accepted.length > 0) {
      setFiles((prev) => {
        const existingNames = new Set(prev.map((entry) => entry.name));
        const deduped = accepted.filter((entry) => !existingNames.has(entry.name));
        return [...prev, ...deduped];
      });
    }

    setError(latestError);
  }, []);

  const removeFile = useCallback((name: string) => {
    setFiles((prev) => prev.filter((entry) => entry.name !== name));
  }, []);

  const clear = useCallback(() => {
    setFiles([]);
    setError(null);
  }, []);

  return { files, addFiles, removeFile, error, clear };
}
