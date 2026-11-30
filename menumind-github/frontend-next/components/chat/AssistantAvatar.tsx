import { cn } from "@/lib/utils";

/** Small static version of the voice orb, used beside assistant messages. */
export function AssistantAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("block size-8 shrink-0 rounded-full", className)}
      style={{
        background:
          "radial-gradient(circle at 34% 28%, #fff7f0 0%, #f1cfc6 20%, #c77d8b 46%, #8e3446 72%, #4a1420 100%)",
        boxShadow: "0 6px 18px -6px rgba(122,42,54,0.55)",
      }}
    />
  );
}
