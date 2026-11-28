import { Children, cloneElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from "react";

/**
 * Wraps every word of a headline in masking spans (for <WordReveal>), keeping the
 * surrounding markup (e.g. the gold italic <em>) and real spaces so lines still wrap.
 * Words inside an <em> are marked as accents: they arrive last and glow briefly.
 */
export function splitWords(node: ReactNode): ReactNode {
  let index = 0;

  const walk = (child: ReactNode, accent: boolean): ReactNode => {
    if (typeof child === "string" || typeof child === "number") {
      return String(child)
        .split(/(\s+)/)
        .map((part, i) => {
          if (!part) return null;
          if (/^\s+$/.test(part)) return part;
          const style = { "--word-i": index++ } as CSSProperties;
          return (
            <span key={i} className={accent ? "word word-accent" : "word"}>
              <span className="word-inner" style={style}>
                {part}
              </span>
            </span>
          );
        });
    }
    if (isValidElement(child)) {
      const element = child as ReactElement<{ children?: ReactNode }>;
      const isAccent = accent || element.type === "em";
      return cloneElement(element, undefined, ...Children.toArray(element.props.children).map((c) => walk(c, isAccent)));
    }
    if (Array.isArray(child)) return child.map((c) => walk(c, accent));
    return child;
  };

  return Children.toArray(node).map((c) => walk(c, false));
}
