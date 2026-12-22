"use client";

import { Trash2, X } from "lucide-react";
import { QuantityControl } from "@/components/pos/quantity-control";
import { Button } from "@/components/ui/button";
import { DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { inputClass } from "@/components/ui/field";
import { rupiah } from "@/lib/format";
import type { CartItem } from "@/stores/cart-store";

type OrderDrawerProps = {
  items: CartItem[];
  subtotal: number;
  message: string;
  submitting: boolean;
  onQuantityChange: (menuId: string, quantity: number) => void;
  onNotesChange: (menuId: string, notes: string) => void;
  onClear: () => void;
  onCheckout: () => void;
};

export function OrderDrawer({
  items, subtotal, message, submitting,
  onQuantityChange, onNotesChange, onClear, onCheckout,
}: OrderDrawerProps) {
  return (
    <DrawerContent aria-describedby={undefined} className="mx-auto w-full max-w-xl data-[vaul-drawer-direction=bottom]:max-h-[90dvh] data-[vaul-drawer-direction=bottom]:rounded-t-3xl">
      <DrawerHeader className="flex-row items-center justify-between gap-2 border-b text-left">
        <DrawerTitle className="text-xl font-bold">Keranjang</DrawerTitle>
        <div className="flex">
          <Button variant="ghost" size="icon" className="size-11" disabled={!items.length || submitting}
            aria-label="Kosongkan keranjang" onClick={onClear}><Trash2 /></Button>
          <DrawerClose disabled={submitting} aria-label="Tutup keranjang" className="grid size-11 place-items-center"><X className="size-5" /></DrawerClose>
        </div>
      </DrawerHeader>
      <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain bg-background p-4">
        {!items.length && <p className="py-6 text-center">Keranjang kosong</p>}
        {items.map(({ menu, quantity, notes }) => (
          <article key={menu.id} className="rounded-2xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-base font-bold break-words">{menu.name}</h3>
                <p>{rupiah.format(menu.price * quantity)}</p>
              </div>
              <QuantityControl name={menu.name} quantity={quantity} disabled={submitting}
                onChange={(n) => onQuantityChange(menu.id, n)} />
            </div>
            <input className={inputClass("mt-3 h-11 w-full bg-background text-base")}
              aria-label={`Catatan untuk ${menu.name}`} placeholder="Catatan"
              maxLength={500} value={notes} disabled={submitting} onChange={(e) => onNotesChange(menu.id, e.target.value)} />
          </article>
        ))}
        {message && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{message}</p>}
      </div>
      <DrawerFooter className="border-t pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {items.length ? <>
          <p className="flex justify-between font-bold">Subtotal <span>{rupiah.format(subtotal)}</span></p>
          <Button disabled={submitting} onClick={onCheckout} className="h-12 rounded-full">
            {submitting ? "Memproses…" : "Checkout"}
          </Button>
        </> : <DrawerClose className="h-12 rounded-full bg-primary font-bold text-primary-foreground">Kembali ke menu</DrawerClose>}
      </DrawerFooter>
    </DrawerContent>
  );
}
