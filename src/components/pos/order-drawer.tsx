"use client";

import { Button } from "@/components/ui/button";
import { DrawerFooter, DrawerHeader } from "@/components/ui/drawer";
import { inputClass } from "@/components/ui/field";
import { rupiah } from "@/lib/format";
import type { Order } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { CartItem } from "@/stores/cart-store";
import { Trash2, X } from "lucide-react";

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
          "pointer-events-auto fixed inset-y-0 right-0 flex h-full w-[clamp(10rem,44vw,26.25rem)] flex-col rounded-l-xl border-l bg-popover text-xs text-popover-foreground shadow-2xl transition-transform duration-300 ease-out min-[900px]:text-sm",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <DrawerHeader className="border-b border-foreground/10 p-2.5 min-[900px]:p-4">
          <div className="flex items-start gap-2 min-[900px]:gap-3">
            <div className="min-w-0 flex-1">
              <h2
                id="order-drawer-title"
                className="font-heading text-base font-medium leading-tight text-foreground min-[900px]:text-xl"
              >
                Keranjang
              </h2>
              <p
                id="order-drawer-description"
                className="text-[11px] leading-tight text-muted-foreground min-[900px]:text-sm"
              >
                Review order sebelum checkout.
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="size-8 min-[900px]:size-9"
                disabled={!items.length || submitting}
                onClick={onClear}
                aria-label="Kosongkan keranjang"
                title="Kosongkan keranjang"
              >
                <Trash2 className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="size-8 min-[900px]:size-9"
                onClick={() => onOpenChange(false)}
                aria-label="Tutup keranjang"
                title="Tutup keranjang"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
        </DrawerHeader>

        <div className="grid flex-1 auto-rows-min gap-2 overflow-y-auto p-2.5 min-[900px]:gap-3 min-[900px]:p-4">
          {items.length === 0 ? (
            <div className="rounded-xl bg-secondary p-3 text-xs text-foreground/70 min-[900px]:rounded-2xl min-[900px]:p-4 min-[900px]:text-sm">
              Ketuk menu untuk mulai order.
            </div>
          ) : null}

          {items.map((item) => (
            <div key={item.menu.id} className="rounded-xl bg-secondary p-2.5 min-[900px]:rounded-2xl min-[900px]:p-3">
              <div className="grid gap-1.5 min-[520px]:flex min-[520px]:items-start min-[900px]:gap-2">
                <div className="mr-auto min-w-0">
                  <div className="text-xs font-bold leading-tight min-[900px]:text-sm">
                    {item.menu.name}
                  </div>
                  <div className="text-[11px] leading-tight text-foreground/70 min-[900px]:text-sm">
                    {rupiah.format(item.menu.price)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 min-[900px]:gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="size-8 shrink-0 rounded-full text-xs min-[900px]:size-10 min-[900px]:text-sm"
                    onClick={() =>
                      onQuantityChange(item.menu.id, item.quantity - 1)
                    }
                  >
                    -
                  </Button>
                  <div className="grid size-8 shrink-0 place-items-center text-xs font-black min-[900px]:size-10 min-[900px]:text-sm">
                    {item.quantity}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="size-8 shrink-0 rounded-full text-xs min-[900px]:size-10 min-[900px]:text-sm"
                    onClick={() =>
                      onQuantityChange(item.menu.id, item.quantity + 1)
                    }
                  >
                    +
                  </Button>
                </div>
              </div>
              <input
                className={inputClass("mt-2 h-9 w-full text-xs min-[900px]:mt-3 min-[900px]:h-10 min-[900px]:text-sm")}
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
            <div className="rounded-xl bg-accent p-3 text-xs min-[900px]:rounded-2xl min-[900px]:p-4 min-[900px]:text-sm">
              <div className="font-bold">Order {lastOrder.orderNumber}</div>
              <div>Subtotal {rupiah.format(lastOrder.subtotal)}</div>
              <div>
                Pajak {lastOrder.taxPercentageSnapshot}%:{" "}
                {rupiah.format(lastOrder.taxAmount)}
              </div>
              <div className="text-sm font-black min-[900px]:text-lg">
                Total {rupiah.format(lastOrder.total)}
              </div>
            </div>
          ) : null}

          {message ? (
            <div className="rounded-xl bg-card p-2.5 text-xs font-semibold min-[900px]:rounded-2xl min-[900px]:p-3 min-[900px]:text-sm">
              {message}
            </div>
          ) : null}
        </div>

        <DrawerFooter className="gap-1.5 border-t border-foreground/10 p-2.5 min-[900px]:gap-2 min-[900px]:p-4">
          <div className="rounded-xl border border-foreground/10 p-2.5 min-[900px]:rounded-2xl min-[900px]:p-4">
            <div className="flex text-xs text-foreground min-[900px]:text-sm">
              <span className="mr-auto">Subtotal</span>
              <span>{rupiah.format(subtotal)}</span>
            </div>
            {/* <div className="mt-2 text-xs text-foreground/60">
              Pajak dan total final dihitung backend saat order dibuat.
            </div> */}
          </div>
          <Button
            type="button"
            className="h-9 rounded-xl text-xs font-black min-[900px]:h-11 min-[900px]:rounded-2xl min-[900px]:text-sm"
            disabled={!items.length || submitting}
            onClick={onCheckout}
          >
            Checkout
          </Button>
        </DrawerFooter>
      </div>
    </div>
  );
}
