"use client";

import { useEffect, useState } from "react";

/** Renders an ISO timestamp in the viewer's own time zone (after hydration, to avoid mismatches). */
export function LocalTime({ iso }: { iso: string }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const date = new Date(iso);
    if (!Number.isNaN(date.getTime())) {
      setText(date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }));
    }
  }, [iso]);

  return <time dateTime={iso}>{text ?? " "}</time>;
}
