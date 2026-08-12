import * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  )
}

function PaginationContent({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="pagination-content" className={cn("flex flex-row items-center gap-1", className)} {...props} />
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

function PaginationButton({ className, isActive, ...props }: React.ComponentProps<typeof Button> & { isActive?: boolean }) {
  return (
    <Button
      data-slot="pagination-button"
      variant={isActive ? "default" : "outline"}
      size="icon"
      className={cn("rounded-full", className)}
      aria-current={isActive ? "page" : undefined}
      {...props}
    />
  )
}

function PaginationPrevious({ className, children = "Sebelumnya", ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button data-slot="pagination-previous" variant="outline" className={cn("rounded-full", className)} {...props}>
      {children}
    </Button>
  )
}

function PaginationNext({ className, children = "Berikutnya", ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button data-slot="pagination-next" variant="outline" className={cn("rounded-full", className)} {...props}>
      {children}
    </Button>
  )
}

export { Pagination, PaginationButton, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious }
