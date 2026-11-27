import { Fragment, type ReactNode } from "react";

/**
 * Minimal Markdown renderer for assistant replies.
 *
 * Supports what the backend actually emits: paragraphs, #-headings, bullet and
 * numbered lists, horizontal rules, **bold**, *italic* and `code`.
 * Builds React nodes directly (no innerHTML), so model output can't inject markup.
 */

type Block =
  | { type: "heading"; text: string }
  | { type: "rule" }
  | { type: "paragraph"; lines: string[] }
  | { type: "list"; ordered: boolean; items: Array<{ text: string; nested: boolean }> };

const BULLET = /^(\s*)[-*•]\s+(.*)$/;
const NUMBERED = /^(\s*)\d+[.)]\s+(.*)$/;

function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.replace(/\r\n?/g, "\n").split("\n");

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const last = blocks.at(-1);

    if (!line.trim()) {
      blocks.push({ type: "paragraph", lines: [] }); // paragraph break marker
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      blocks.push({ type: "rule" });
      continue;
    }
    const heading = line.match(/^\s*#{1,6}\s+(.*)$/);
    if (heading) {
      blocks.push({ type: "heading", text: heading[1] });
      continue;
    }
    const bullet = line.match(BULLET);
    const numbered = bullet ? null : line.match(NUMBERED);
    const listMatch = bullet ?? numbered;
    if (listMatch) {
      const ordered = Boolean(numbered);
      const item = { text: listMatch[2], nested: listMatch[1].length >= 2 };
      if (last?.type === "list" && last.ordered === ordered) last.items.push(item);
      else blocks.push({ type: "list", ordered, items: [item] });
      continue;
    }
    if (last?.type === "paragraph" && last.lines.length > 0) last.lines.push(line.trim());
    else blocks.push({ type: "paragraph", lines: [line.trim()] });
  }

  return blocks.filter((b) => b.type !== "paragraph" || b.lines.length > 0);
}

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;

function renderInline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (!part) return null;
    if ((part.startsWith("**") && part.endsWith("**")) || (part.startsWith("__") && part.endsWith("__"))) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[0.9em] text-gold">
          {part.slice(1, -1)}
        </code>
      );
    }
    if ((part.startsWith("*") || part.startsWith("_")) && part.length > 2) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function Markdown({ source }: { source: string }) {
  const blocks = parseBlocks(source);

  return (
    <div className="flex flex-col gap-3 text-[15px] leading-relaxed text-ink/90">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading":
            return (
              <h4 key={i} className="mt-2 font-display text-xl font-medium text-ink first:mt-0">
                {renderInline(block.text)}
              </h4>
            );
          case "rule":
            return <hr key={i} className="my-1 h-px border-0 bg-line" />;
          case "list": {
            const Tag = block.ordered ? "ol" : "ul";
            return (
              <Tag
                key={i}
                className={
                  block.ordered
                    ? "flex list-decimal flex-col gap-1.5 pl-5 marker:text-amber"
                    : "flex flex-col gap-1.5"
                }
              >
                {block.items.map((item, j) => (
                  <li
                    key={j}
                    className={
                      block.ordered
                        ? item.nested ? "ml-4" : undefined
                        : `relative pl-5 before:absolute before:left-1 before:top-[0.7em] before:size-1.5 before:rounded-full before:bg-amber/70 ${item.nested ? "ml-4" : ""}`
                    }
                  >
                    {renderInline(item.text)}
                  </li>
                ))}
              </Tag>
            );
          }
          default:
            return (
              <p key={i}>
                {block.lines.map((line, j) => (
                  <Fragment key={j}>
                    {j > 0 && <br />}
                    {renderInline(line)}
                  </Fragment>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
}
