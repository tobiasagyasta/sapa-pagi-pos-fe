"use client"

import { useEffect, useRef } from "react"

export function useAutoOpenOrderDrawer(
  cartItemCount: number,
  setOpen: (open: boolean) => void
) {
  const previousCartItemCount = useRef(cartItemCount)

  useEffect(() => {
    if (previousCartItemCount.current === 0 && cartItemCount === 1) {
      setOpen(true)
    }

    previousCartItemCount.current = cartItemCount
  }, [cartItemCount, setOpen])
}
