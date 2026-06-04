"use client"

import { useEffect, useMemo, useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { inputClass } from "@/components/ui/field"
import { categoriesApi, menusApi, ordersApi } from "@/lib/api"
import { rupiah } from "@/lib/format"
import type { ApiError, Category, Menu, Order } from "@/lib/types"

type CartItem = {
  menu: Menu
  quantity: number
  notes: string
}

export function PosClient() {
  const [menus, setMenus] = useState<Menu[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [activeCategory, setActiveCategory] = useState("ALL")
  const [cart, setCart] = useState<CartItem[]>([])
  const [message, setMessage] = useState("")
  const [lastOrder, setLastOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    let alive = true
    Promise.all([menusApi.list(), categoriesApi.list()])
      .then(([menuData, categoryData]) => {
        if (!alive) return
        setMenus(menuData)
        setCategories(categoryData)
      })
      .catch((error: ApiError) => setMessage(error.message))
      .finally(() => alive && setLoading(false))

    return () => {
      alive = false
    }
  }, [])

  const visibleMenus = useMemo(() => {
    const available = menus.filter((menu) => menu.isAvailable)
    if (activeCategory === "ALL") return available
    return available.filter((menu) => menu.categoryId === activeCategory)
  }, [activeCategory, menus])

  const estimateSubtotal = cart.reduce(
    (sum, item) => sum + item.menu.price * item.quantity,
    0
  )

  function addMenu(menu: Menu) {
    startTransition(() => {
      setCart((items) => {
        const existing = items.find((item) => item.menu.id === menu.id)
        if (existing) {
          return items.map((item) =>
            item.menu.id === menu.id ? { ...item, quantity: item.quantity + 1 } : item
          )
        }
        return [...items, { menu, quantity: 1, notes: "" }]
      })
    })
  }

  function updateQuantity(menuId: string, quantity: number) {
    setCart((items) =>
      quantity < 1
        ? items.filter((item) => item.menu.id !== menuId)
        : items.map((item) => (item.menu.id === menuId ? { ...item, quantity } : item))
    )
  }

  function updateNotes(menuId: string, notes: string) {
    setCart((items) =>
      items.map((item) => (item.menu.id === menuId ? { ...item, notes } : item))
    )
  }

  async function submitOrder() {
    setMessage("")
    setLastOrder(null)
    try {
      const order = await ordersApi.create({
        items: cart.map((item) => ({
          menuId: item.menu.id,
          quantity: item.quantity,
          ...(item.notes.trim() ? { notes: item.notes.trim() } : {}),
        })),
      })
      setLastOrder(order)
      setCart([])
    } catch (error) {
      setMessage((error as ApiError).message)
    }
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-4 p-3 pb-6 lg:grid-cols-[1fr_360px]">
      <section className="grid gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Button
            type="button"
            className="h-12 shrink-0 rounded-full px-5"
            variant={activeCategory === "ALL" ? "default" : "outline"}
            onClick={() => setActiveCategory("ALL")}
          >
            Semua
          </Button>
          {categories.map((category) => (
            <Button
              key={category.id}
              type="button"
              className="h-12 shrink-0 rounded-full px-5"
              variant={activeCategory === category.id ? "default" : "outline"}
              onClick={() => setActiveCategory(category.id)}
            >
              {category.name}
            </Button>
          ))}
        </div>

        {loading ? <div className="rounded-3xl bg-card p-6">Memuat menu...</div> : null}

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {visibleMenus.map((menu) => (
            <button
              key={menu.id}
              type="button"
              className="min-h-36 rounded-3xl bg-card p-4 text-left shadow-xs ring-1 ring-foreground/10 active:scale-[0.99]"
              onClick={() => addMenu(menu)}
            >
              <div className="text-base font-bold leading-tight">{menu.name}</div>
              <div className="mt-1 text-xs text-foreground/65">{menu.category?.name}</div>
              <div className="mt-4 text-lg font-black">{rupiah.format(menu.price)}</div>
              {menu.description ? (
                <div className="mt-2 line-clamp-2 text-xs text-foreground/65">{menu.description}</div>
              ) : null}
            </button>
          ))}
        </div>
      </section>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle className="text-xl">Keranjang</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            {cart.length === 0 ? (
              <div className="rounded-2xl bg-secondary p-4 text-sm text-foreground/70">
                Ketuk menu untuk mulai order.
              </div>
            ) : null}

            {cart.map((item) => (
              <div key={item.menu.id} className="rounded-2xl bg-secondary p-3">
                <div className="flex items-start gap-2">
                  <div className="mr-auto">
                    <div className="font-bold">{item.menu.name}</div>
                    <div className="text-sm text-foreground/70">Estimasi {rupiah.format(item.menu.price)}</div>
                  </div>
                  <Button type="button" variant="outline" className="size-10 rounded-full" onClick={() => updateQuantity(item.menu.id, item.quantity - 1)}>
                    -
                  </Button>
                  <div className="grid size-10 place-items-center font-black">{item.quantity}</div>
                  <Button type="button" variant="outline" className="size-10 rounded-full" onClick={() => updateQuantity(item.menu.id, item.quantity + 1)}>
                    +
                  </Button>
                </div>
                <input
                  className={inputClass("mt-3 w-full text-sm")}
                  value={item.notes}
                  placeholder="Catatan, contoh: less ice"
                  maxLength={500}
                  onChange={(event) => updateNotes(item.menu.id, event.target.value)}
                />
              </div>
            ))}

            <div className="rounded-2xl border border-foreground/10 p-4">
              <div className="flex text-sm text-foreground/70">
                <span className="mr-auto">Estimasi subtotal</span>
                <span>{rupiah.format(estimateSubtotal)}</span>
              </div>
              <div className="mt-2 text-xs text-foreground/60">
                Pajak dan total final dihitung backend saat order dibuat.
              </div>
            </div>

            {lastOrder ? (
              <div className="rounded-2xl bg-accent p-4 text-sm">
                <div className="font-bold">Order {lastOrder.orderNumber}</div>
                <div>Subtotal {rupiah.format(lastOrder.subtotal)}</div>
                <div>Pajak {lastOrder.taxPercentageSnapshot}%: {rupiah.format(lastOrder.taxAmount)}</div>
                <div className="text-lg font-black">Total {rupiah.format(lastOrder.total)}</div>
              </div>
            ) : null}

            {message ? <div className="rounded-2xl bg-card p-3 text-sm font-semibold">{message}</div> : null}

            <Button
              type="button"
              className="h-14 rounded-2xl text-base font-black"
              disabled={!cart.length || isPending}
              onClick={submitOrder}
            >
              Buat Order
            </Button>
          </CardContent>
        </Card>
      </aside>
    </main>
  )
}
