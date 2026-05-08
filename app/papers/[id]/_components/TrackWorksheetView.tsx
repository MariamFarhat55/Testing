"use client";

import { useEffect } from "react";

type TrackWorksheetViewProps = {
  worksheetId: number | string;
};

export default function TrackWorksheetView({
  worksheetId,
}: TrackWorksheetViewProps) {
  useEffect(() => {
    const id = String(worksheetId);

    if (!id || id === "undefined" || id === "null") {
      console.error("TrackWorksheetView received an invalid worksheet id.");
      return;
    }

    const storageKey = `worksheet-view-tracked:${id}`;

    if (window.sessionStorage.getItem(storageKey)) {
      return;
    }

    const controller = new AbortController();

    window.sessionStorage.setItem(storageKey, "1");
    void fetch(`/api/worksheets/${encodeURIComponent(id)}/view`, {
      method: "POST",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) {
          window.sessionStorage.removeItem(storageKey);
          console.error("Worksheet view tracking failed.", response.status);
        }
      })
      .catch((error) => {
        window.sessionStorage.removeItem(storageKey);
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("Worksheet view tracking request failed.", error);
      });

    return () => {
      controller.abort();
    };
  }, [worksheetId]);

  return null;
}
