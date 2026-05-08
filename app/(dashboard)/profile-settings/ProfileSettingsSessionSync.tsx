"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

type ProfileSettingsSessionSyncProps = {
  enabled: boolean;
  nextName: string;
};

export default function ProfileSettingsSessionSync({
  enabled,
  nextName,
}: ProfileSettingsSessionSyncProps) {
  const handledRef = useRef(false);
  const router = useRouter();
  const { update } = useSession();

  useEffect(() => {
    if (!enabled || handledRef.current || !nextName) {
      return;
    }

    handledRef.current = true;

    void update({ name: nextName }).then(() => {
      router.refresh();
    });
  }, [enabled, nextName, router, update]);

  return null;
}
