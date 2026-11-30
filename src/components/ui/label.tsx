import * as React from "react"

import { cn } from "@/lib/utils"

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "px-2 py-1 text-xs font-semibold tracking-wider text-ink/70 font-sans",
        className
      )}
      {...props}
    />
  )
}
