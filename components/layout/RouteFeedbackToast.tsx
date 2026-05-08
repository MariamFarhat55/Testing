"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

type RouteFeedbackToastProps = {
  successMessage?: string;
  errorMessage?: string;
};

export default function RouteFeedbackToast({
  successMessage,
  errorMessage,
}: RouteFeedbackToastProps) {
  const shownRef = useRef(false);

  useEffect(() => {
    if (shownRef.current) return;

    if (successMessage) {
      toast.success(successMessage);
      shownRef.current = true;
      return;
    }

    if (errorMessage) {
      toast.error(errorMessage);
      shownRef.current = true;
    }
  }, [errorMessage, successMessage]);

  return null;
}
