import { cn } from "@/lib/utils";

/** Small static version of the voice orb, used beside assistant messages. */
export function AssistantAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("block size-8 shrink-0 rounded-full", className)}
      style={{
        background:
          "radial-gradient(circle at 34% 28%, #fff6ea 0%, #f6d3ae 20%, #e39a78 48%, #c46f50 74%, #8e4429 100%)",
        boxShadow: "0 6px 18px -6px rgba(196,111,80,0.55)",
      }}
    />
  );
}
