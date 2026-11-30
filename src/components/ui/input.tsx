import * as React from "react"

import { cn } from "@/lib/utils"

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean
}

export function Input({
  className,
  type,
  error,
  ...props
}: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-sm border border-border-muted bg-transparent px-3 py-2 text-ink placeholder:text-ink/40 text-sm font-sans transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50",
        error && "border-accent focus-visible:ring-accent",
        className
      )}
      {...props}
    />
  )
}
