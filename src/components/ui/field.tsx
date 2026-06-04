import * as React from "react"
import { cn } from "@/lib/utils"

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-foreground">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function inputClass(className?: string) {
  return cn(
    "min-h-12 rounded-2xl border border-foreground/15 bg-card px-4 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/25",
    className
  )
}
