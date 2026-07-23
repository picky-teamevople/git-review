import { CheckCircle, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { CheckStatus } from "@/types/validation";

interface StatusBadgeProps {
  status: CheckStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (status === "PASS") {
    return (
      <Badge variant="success">
        <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
        PASS
      </Badge>
    );
  }

  return (
    <Badge variant="destructive">
      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
      FAIL
    </Badge>
  );
}
