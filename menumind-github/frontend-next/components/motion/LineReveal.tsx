import type { ReactNode } from "react";

/**
 * Headline lines that rise out of a mask, one after another (pure CSS, so text
 * is never hidden waiting for JavaScript). Pass each visual line as an item.
 */
export function LineReveal({
  lines,
  delay = 0,
  stagger = 0.12,
}: {
  lines: ReactNode[];
  delay?: number;
  stagger?: number;
}) {
  return (
    <>
      {lines.map((line, i) => (
        <span key={i} className="line-mask">
          <span className="line-rise" style={{ ["--line-delay" as string]: `${delay + i * stagger}s` }}>
            {line}
          </span>
        </span>
      ))}
    </>
  );
}
