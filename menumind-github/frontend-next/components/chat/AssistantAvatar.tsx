import { cn } from "@/lib/utils";

/** Small static version of the voice orb, used beside assistant messages. */
export function AssistantAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("block size-8 shrink-0 rounded-full", className)}
      style={{
        background:
          "radial-gradient(circle at 34% 28%, #fbe7c0 0%, #e9b36a 22%, #b5523d 55%, #5a1424 82%, #2a0a12 100%)",
        boxShadow: "0 6px 20px -6px rgba(176,58,82,0.7)",
      }}
    />
  );
}
