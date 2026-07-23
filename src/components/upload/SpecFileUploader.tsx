"use client";

import { useRef } from "react";
import { UploadCloud } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface SpecFileUploaderProps {
  onFilesSelected: (fileList: FileList) => void;
  error: string | null;
}

export function SpecFileUploader({ onFilesSelected, error }: SpecFileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target;
    if (files && files.length > 0) {
      onFilesSelected(files);
    }
    // 동일한 파일명을 다시 선택할 수 있도록 입력 값을 초기화한다.
    event.target.value = "";
  };

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={inputRef}
        type="file"
        accept=".md"
        multiple
        onChange={handleChange}
        className="hidden"
        id="spec-file-input"
        aria-label="스펙 문서(.md) 업로드"
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => inputRef.current?.click()}
      >
        <UploadCloud className="h-4 w-4" aria-hidden="true" />
        스펙 파일(.md) 업로드
      </Button>
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
