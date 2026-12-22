"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, inputClass } from "@/components/ui/field";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ordersApi } from "@/lib/api";
import { getStoredRole } from "@/lib/auth";
import { formatDate, rupiah } from "@/lib/format";
import { notifyPendingOrdersChanged } from "@/lib/order-count";
import { cn } from "@/lib/utils";
import type { ApiError, Order } from "@/lib/types";
import { CheckIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

const limit = 10;

const statusLabel: Record<Order["status"], string> = {
  PENDING: "Pending",
  COMPLETED: "Selesai",
  CANCELLED: "Batal",
};

const statusCardClass: Record<Order["status"], string> = {
  PENDING: "border-yellow-300 bg-yellow-50/80 ring-yellow-200",
  COMPLETED: "border-green-300 bg-green-50/80 ring-green-200",
  CANCELLED: "border-red-300 bg-red-50/80 ring-red-200",
};

const statusBadgeClass: Record<Order["status"], string> = {
  PENDING: "bg-yellow-100 text-yellow-900 ring-1 ring-yellow-300",
  COMPLETED: "bg-green-100 text-green-900 ring-1 ring-green-300",
  CANCELLED: "bg-red-100 text-red-900 ring-1 ring-red-300",
};

export function OrdersAdmin({ view = "current" }: { view?: "current" | "history" }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [startInput, setStartInput] = useState(() => `${formatDateInput(new Date())}T00:00`);
  const [endInput, setEndInput] = useState(() => `${formatDateInput(new Date())}T23:59`);
  const [range, setRange] = useState(() => ({
    start: `${formatDateInput(new Date())}T00:00`,
    end: `${formatDateInput(new Date())}T23:59`,
  }));
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let alive = true;

    queueMicrotask(() => {
      setLoading(true);
      setMessage("");
      loadAllOrders()
        .then((nextOrders) => {
          if (!alive) return;
          setOrders(nextOrders);
        })
        .catch((error: ApiError) => {
          if (alive) setMessage(error.message);
        })
        .finally(() => alive && setLoading(false));
    });

    return () => {
      alive = false;
    };
  }, [refresh]);

  const startTime = new Date(range.start).getTime();
  // Include the entire selected end minute.
  const endTime = new Date(range.end).getTime() + 60_000;
  const visibleOrders = orders.filter((order) =>
    view === "current"
      ? order.status === "PENDING"
      : order.status !== "PENDING" &&
        new Date(order.createdAt).getTime() >= startTime &&
        new Date(order.createdAt).getTime() < endTime,
  );
  const completedOrders = visibleOrders.filter((order) => order.status === "COMPLETED");
  const totalSales = completedOrders.reduce((sum, order) => sum + order.total, 0);
  const totalItems = completedOrders.reduce(
    (sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0,
  );

  function updateStatus(order: Order, status: Order["status"]) {
    setMessage("");
    setUpdatingOrderId(order.id);
    ordersApi
      .updateStatus(order.id, status)
      .then((updatedOrder) => {
        setOrders((currentOrders) =>
          currentOrders.map((currentOrder) =>
            currentOrder.id === order.id
              ? { ...currentOrder, ...updatedOrder, items: currentOrder.items }
              : currentOrder,
          ),
        );
        notifyPendingOrdersChanged();
        toast.success("Status order berhasil diperbarui");
      })
      .catch((error: ApiError) => {
        setMessage(error.message);
        toast.error(error.message);
      })
      .finally(() => setUpdatingOrderId(null));
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-4 p-3 pb-8">
      <h1 className="text-2xl font-black">
        {view === "current" ? "Order Saat Ini" : "Riwayat Order"}
      </h1>
      {view === "history" ? (
      <Card className="rounded-3xl" size="sm">
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(event) => {
            event.preventDefault();
            if (new Date(startInput).getTime() > new Date(endInput).getTime()) {
              setMessage("Waktu mulai harus sebelum waktu akhir.");
              return;
            }
            setMessage("");
            setRange({ start: startInput, end: endInput });
          }}>
            <Field label="Dari">
              <input
                className={inputClass()}
                type="datetime-local"
                required
                value={startInput}
                onChange={(event) => setStartInput(event.target.value)}
              />
            </Field>
            <Field label="Sampai">
              <input
                className={inputClass()}
                type="datetime-local"
                required
                value={endInput}
                onChange={(event) => setEndInput(event.target.value)}
              />
            </Field>
            <Button type="submit" className="h-12 self-end rounded-2xl px-6">
              Cari
            </Button>
          </form>
        </CardContent>
      </Card>
      ) : (
        <Button type="button" variant="outline" className="justify-self-start rounded-full"
          disabled={loading} onClick={() => setRefresh((value) => value + 1)}>
          Muat ulang
        </Button>
      )}

      {view === "history" ? (
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="rounded-3xl" size="sm">
          <CardContent>
            <div className="text-sm text-foreground/70">Order selesai / batal</div>
            <div className="text-2xl font-black">
              {completedOrders.length} / {visibleOrders.length - completedOrders.length}
            </div>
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
            <div className="text-2xl font-black">
              {rupiah.format(totalSales)}
            </div>
          </CardContent>
        </Card>
      </div>
      ) : null}

      {loading ? (
        <div className="rounded-3xl bg-card p-6">Memuat order...</div>
      ) : null}
      {message ? <div role="alert" className="rounded-3xl bg-red-50 p-4 text-sm font-semibold text-red-800">{message}</div> : null}

      <div className="grid gap-3">
        {!loading && !message && visibleOrders.map((order) => (
          <Card
            key={order.id}
            className={cn("rounded-3xl border", statusCardClass[order.status])}
          >
            <CardHeader>
              <div className="flex flex-wrap items-start gap-3">
                <div className="mr-auto">
                  <CardTitle>{order.orderNumber}</CardTitle>
                  <div className="text-sm text-foreground/70">
                     {formatDate(order.createdAt)} · {order.cashier?.name ?? "Kasir"}
                  </div>
                </div>
                <div
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-bold",
                    statusBadgeClass[order.status],
                  )}
                >
                  {statusLabel[order.status]}
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-secondary p-3 text-sm"
                  >
                    <div className="flex gap-3">
                      <div className="mr-auto font-bold">
                        {item.menuNameSnapshot}
                      </div>
                      <div>{item.quantity}x</div>
                      <div>{rupiah.format(item.subtotal)}</div>
                    </div>
                    {item.notes ? (
                      <div className="mt-1 text-xs text-foreground/65">
                        Catatan: {item.notes}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
              <div className="grid gap-1 rounded-2xl border border-foreground/10 p-4 text-sm">
                <div className="flex">
                  <span className="mr-auto text-foreground/70">Subtotal</span>
                  <span>{rupiah.format(order.subtotal)}</span>
                </div>
                <div className="flex">
                  <span className="mr-auto text-foreground/70">
                    Pajak {order.taxPercentageSnapshot}%
                  </span>
                  <span>{rupiah.format(order.taxAmount)}</span>
                </div>
                <div className="flex text-lg font-black">
                  <span className="mr-auto">Total</span>
                  <span>{rupiah.format(order.total)}</span>
                </div>
              </div>
               {order.status === "PENDING" && getStoredRole() === "ADMIN" ? (
                <div className="flex flex-wrap gap-2">
                  <OrderStatusAction
                    order={order}
                    status="COMPLETED"
                    disabled={updatingOrderId === order.id}
                    onConfirm={updateStatus}
                  />
                  <OrderStatusAction
                    order={order}
                    status="CANCELLED"
                    disabled={updatingOrderId === order.id}
                    onConfirm={updateStatus}
                  />
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>

      {!loading && !visibleOrders.length && !message ? (
        <div className="rounded-3xl bg-card p-6 text-sm text-foreground/70">
          {view === "current" ? "Tidak ada order pending." : "Tidak ada riwayat order dalam rentang waktu ini."}
        </div>
      ) : null}
    </main>
  );
}

function OrderStatusAction({
  disabled,
  onConfirm,
  order,
  status,
}: {
  disabled: boolean;
  onConfirm: (order: Order, status: Order["status"]) => void;
  order: Order;
  status: "COMPLETED" | "CANCELLED";
}) {
  const [open, setOpen] = useState(false);
  const isComplete = status === "COMPLETED";

  function confirm() {
    setOpen(false);
    onConfirm(order, status);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            size="icon-lg"
            variant={isComplete ? "outline" : "destructive"}
            className={cn(
              "size-12 rounded-full",
              isComplete
                ? "border-green-300 bg-green-100 text-green-900 hover:bg-green-200"
                : "border-red-300 bg-red-100 text-red-900 hover:bg-red-200",
            )}
            disabled={disabled}
            aria-label={
              isComplete
                ? "Konfirmasi order selesai"
                : "Konfirmasi pembatalan order"
            }
          >
            {isComplete ? (
              <CheckIcon className="size-6" />
            ) : (
              <XIcon className="size-6" />
            )}
          </Button>
        }
      />
      <PopoverContent className="w-80 rounded-3xl" side="top" align="start">
        <PopoverHeader>
          <PopoverTitle>
            {isComplete ? "Selesaikan order?" : "Batalkan order?"}
          </PopoverTitle>
        </PopoverHeader>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-12 flex-1 rounded-full"
            onClick={() => setOpen(false)}
          >
            Kembali
          </Button>
          <Button
            type="button"
            variant={isComplete ? "default" : "destructive"}
            className="h-12 flex-1 rounded-full"
            onClick={confirm}
          >
            {isComplete ? "Ya, selesai" : "Ya, batalkan"}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function formatDateInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function loadAllOrders() {
  const first = await ordersApi.list({ page: 1, limit });
  const orders = Array.isArray(first.data) ? [...first.data] : [];
  const totalPages = first.meta?.totalPages ?? 1;
  for (let page = 2; page <= totalPages; page++) {
    const response = await ordersApi.list({ page, limit });
    if (Array.isArray(response.data)) orders.push(...response.data);
  }
  return orders;
}
