"use client";

import { signIn } from "next-auth/react";
import { LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";

interface LoginButtonProps {
  label?: string;
}

export function LoginButton({ label = "GitHub 계정으로 로그인" }: LoginButtonProps) {
  return (
    <Button onClick={() => signIn("github", { callbackUrl: "/" })} size="lg">
      <LogIn className="h-5 w-5" aria-hidden="true" />
      {label}
    </Button>
  );
}
