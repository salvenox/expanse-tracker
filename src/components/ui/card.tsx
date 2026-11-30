import * as React from "react"

import { cn } from "@/lib/utils"

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-sm border border-border-muted bg-surface text-ink",
        className
      )}
      {...props}
    />
  )
}
