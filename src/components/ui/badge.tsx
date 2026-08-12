import type { HTMLAttributes } from "react"
import { cn } from "../../lib/utils"

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-[#dfe0db] bg-[#f5f5f1] px-2 py-0.5 text-[11px] font-semibold text-[#5e6871]",
        className,
      )}
      {...props}
    />
  )
}
