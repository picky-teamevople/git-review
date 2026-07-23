"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";

export function LogoutButton() {
  return (
    <Button onClick={() => signOut({ callbackUrl: "/" })} variant="outline" size="sm">
      <LogOut className="h-4 w-4" aria-hidden="true" />
      로그아웃
    </Button>
  );
}
