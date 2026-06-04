"use client";

import { Button } from "@/components/ui/button";
import { DrawerFooter, DrawerHeader } from "@/components/ui/drawer";
import { inputClass } from "@/components/ui/field";
import { rupiah } from "@/lib/format";
import type { Order } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { CartItem } from "@/stores/cart-store";
import { Trash2 } from "lucide-react";

type OrderDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CartItem[];
  lastOrder: Order | null;
  message: string;
  submitting: boolean;
  onQuantityChange: (menuId: string, quantity: number) => void;
  onNotesChange: (menuId: string, notes: string) => void;
  onClear: () => void;
  onCheckout: () => void;
};

export function OrderDrawer({
  open,
  onOpenChange,
  items,
  lastOrder,
  message,
  submitting,
  onQuantityChange,
  onNotesChange,
  onClear,
  onCheckout,
}: OrderDrawerProps) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.menu.price * item.quantity,
    0,
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      <div
        role="dialog"
        aria-modal="false"
        aria-labelledby="order-drawer-title"
        aria-describedby="order-drawer-description"
        className={cn(
          "pointer-events-auto fixed inset-y-0 right-0 flex h-full w-[clamp(10rem,44vw,26.25rem)] flex-col rounded-l-xl border-l bg-popover text-sm text-popover-foreground shadow-2xl transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <DrawerHeader className="border-b border-foreground/10">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2
                id="order-drawer-title"
                className="font-heading text-xl font-medium text-foreground"
              >
                Keranjang
              </h2>
              <p
                id="order-drawer-description"
                className="text-sm text-muted-foreground"
              >
                Review order sebelum checkout.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={!items.length || submitting}
              onClick={onClear}
              aria-label="Kosongkan keranjang"
              title="Kosongkan keranjang"
            >
              <Trash2 />
            </Button>
          </div>
        </DrawerHeader>

        <div className="grid flex-1 auto-rows-min gap-3 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="rounded-2xl bg-secondary p-4 text-sm text-foreground/70">
              Ketuk menu untuk mulai order.
            </div>
          ) : null}

          {items.map((item) => (
            <div key={item.menu.id} className="rounded-2xl bg-secondary p-3">
              <div className="grid gap-2 min-[520px]:flex min-[520px]:items-start">
                <div className="mr-auto min-w-0">
                  <div className="font-bold leading-tight">
                    {item.menu.name}
                  </div>
                  <div className="text-sm text-foreground/70">
                    Estimasi {rupiah.format(item.menu.price)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="size-10 shrink-0 rounded-full"
                    onClick={() =>
                      onQuantityChange(item.menu.id, item.quantity - 1)
                    }
                  >
                    -
                  </Button>
                  <div className="grid size-10 shrink-0 place-items-center font-black">
                    {item.quantity}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="size-10 shrink-0 rounded-full"
                    onClick={() =>
                      onQuantityChange(item.menu.id, item.quantity + 1)
                    }
                  >
                    +
                  </Button>
                </div>
              </div>
              <input
                className={inputClass("mt-3 w-full text-sm")}
                value={item.notes}
                placeholder="Catatan, contoh: less ice"
                maxLength={500}
                onChange={(event) =>
                  onNotesChange(item.menu.id, event.target.value)
                }
              />
            </div>
          ))}

          {lastOrder ? (
            <div className="rounded-2xl bg-accent p-4 text-sm">
              <div className="font-bold">Order {lastOrder.orderNumber}</div>
              <div>Subtotal {rupiah.format(lastOrder.subtotal)}</div>
              <div>
                Pajak {lastOrder.taxPercentageSnapshot}%:{" "}
                {rupiah.format(lastOrder.taxAmount)}
              </div>
              <div className="text-lg font-black">
                Total {rupiah.format(lastOrder.total)}
              </div>
            </div>
          ) : null}

          {message ? (
            <div className="rounded-2xl bg-card p-3 text-sm font-semibold">
              {message}
            </div>
          ) : null}
        </div>

        <DrawerFooter className="border-t border-foreground/10">
          <div className="rounded-2xl border border-foreground/10 p-4">
            <div className="flex text-sm text-foreground/70">
              <span className="mr-auto">Estimasi subtotal</span>
              <span>{rupiah.format(subtotal)}</span>
            </div>
            <div className="mt-2 text-xs text-foreground/60">
              Pajak dan total final dihitung backend saat order dibuat.
            </div>
          </div>
          <Button
            type="button"
            className="h-14 rounded-2xl text-base font-black"
            disabled={!items.length || submitting}
            onClick={onCheckout}
          >
            Checkout
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-12 rounded-2xl"
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </Button>
        </DrawerFooter>
      </div>
    </div>
  );
}
