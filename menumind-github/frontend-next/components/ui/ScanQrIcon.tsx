import { QrCode } from "lucide-react";

import { cn } from "@/lib/utils";

/** QR glyph with a scan line that sweeps it while its `.group` parent is hovered or focused. */
export function ScanQrIcon({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-grid size-4 place-items-center overflow-hidden", className)}>
      <QrCode className="size-4 transition-transform duration-300 group-hover:scale-110" />
      <span className="qr-scan-line absolute inset-x-[-2px] top-0 h-[1.5px] rounded-full bg-accent opacity-0 shadow-[0_0_6px_rgba(217,135,107,0.9)]" />
    </span>
  );
}
