import * as React from "react"

import { cn } from "@/lib/utils"

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "accent" | "outline" | "ghost"
}

export function Button({
  className,
  variant = "default",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-sm border border-transparent px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        variant === "default"
          ? "bg-ink text-page"
          : variant === "accent"
          ? "bg-accent text-page"
          : variant === "outline"
          ? "border-border-muted bg-surface text-ink hover:bg-accent hover:text-page"
          : "bg-transparent text-ink hover:bg-surface",
        className
      )}
      {...props}
    />
  )
}
