"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

type ActionButtonProps = {
  children: React.ReactNode;
  icon: React.ReactNode;
  className?: string;
  variant?: "outline" | "destructive";
};

export function ActionButton({
  children,
  icon,
  className,
  variant,
}: ActionButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="sm"
      variant={variant}
      className={className}
      disabled={pending}
    >
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </Button>
  );
}
