"use client"

import { useEffect, useState } from "react"
import { AdminPage } from "@/components/admin/categories-admin"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ordersApi } from "@/lib/api"
import { formatDate, rupiah } from "@/lib/format"
import type { ApiError, Order } from "@/lib/types"

const statusLabel: Record<Order["status"], string> = {
  PENDING: "Pending",
  COMPLETED: "Selesai",
  CANCELLED: "Batal",
}

export function OrdersAdmin() {
  const [orders, setOrders] = useState<Order[]>([])
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    ordersApi.list()
      .then((data) => {
        if (alive) setOrders(data)
      })
      .catch((error: ApiError) => setMessage(error.message))
      .finally(() => alive && setLoading(false))

    return () => {
      alive = false
    }
  }, [])

  const totalSales = orders.reduce((sum, order) => sum + order.total, 0)
  const totalItems = orders.reduce(
    (sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0
  )

  return (
    <AdminPage title="Riwayat order">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="rounded-3xl" size="sm">
          <CardContent>
            <div className="text-sm text-foreground/70">Total order</div>
            <div className="text-2xl font-black">{orders.length}</div>
          </CardContent>
        </Card>
        <Card className="rounded-3xl" size="sm">
          <CardContent>
            <div className="text-sm text-foreground/70">Item terjual</div>
            <div className="text-2xl font-black">{totalItems}</div>
          </CardContent>
        </Card>
        <Card className="rounded-3xl" size="sm">
          <CardContent>
            <div className="text-sm text-foreground/70">Total penjualan</div>
            <div className="text-2xl font-black">{rupiah.format(totalSales)}</div>
          </CardContent>
        </Card>
      </div>

      {loading ? <div className="rounded-3xl bg-card p-6">Memuat riwayat order...</div> : null}
      {message ? <div className="rounded-3xl bg-card p-4 text-sm font-semibold">{message}</div> : null}

      <div className="grid gap-3">
        {orders.map((order) => (
          <Card key={order.id} className="rounded-3xl">
            <CardHeader>
              <div className="flex flex-wrap items-start gap-3">
                <div className="mr-auto">
                  <CardTitle>{order.orderNumber}</CardTitle>
                  <div className="text-sm text-foreground/70">{formatDate(order.createdAt)} · Kasir {order.cashierId.slice(0, 8)}</div>
                </div>
                <div className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">{statusLabel[order.status]}</div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                {order.items.map((item) => (
                  <div key={item.id} className="rounded-2xl bg-secondary p-3 text-sm">
                    <div className="flex gap-3">
                      <div className="mr-auto font-bold">{item.menuNameSnapshot}</div>
                      <div>{item.quantity}x</div>
                      <div>{rupiah.format(item.subtotal)}</div>
                    </div>
                    {item.notes ? <div className="mt-1 text-xs text-foreground/65">Catatan: {item.notes}</div> : null}
                  </div>
                ))}
              </div>
              <div className="grid gap-1 rounded-2xl border border-foreground/10 p-4 text-sm">
                <div className="flex"><span className="mr-auto text-foreground/70">Subtotal</span><span>{rupiah.format(order.subtotal)}</span></div>
                <div className="flex"><span className="mr-auto text-foreground/70">Pajak {order.taxPercentageSnapshot}%</span><span>{rupiah.format(order.taxAmount)}</span></div>
                <div className="flex text-lg font-black"><span className="mr-auto">Total</span><span>{rupiah.format(order.total)}</span></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!loading && !orders.length && !message ? (
        <div className="rounded-3xl bg-card p-6 text-sm text-foreground/70">Belum ada order.</div>
      ) : null}
    </AdminPage>
  )
}
