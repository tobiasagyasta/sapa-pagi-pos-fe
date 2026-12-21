"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronUp, Coffee, ShoppingBag, Sunrise } from "lucide-react";
import { toast } from "sonner";
import { OrderDrawer } from "@/components/pos/order-drawer";
import { QuantityControl } from "@/components/pos/quantity-control";
import { Drawer, DrawerTrigger } from "@/components/ui/drawer";
import { categoriesApi, menusApi, ordersApi } from "@/lib/api";
import { rupiah } from "@/lib/format";
import type { ApiError, Category, Menu, Order } from "@/lib/types";
import { useCartStore } from "@/stores/cart-store";

export function PosClient() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { items, addMenu, updateQuantity, updateNotes, clearCart } = useCartStore();

  useEffect(() => {
    let alive = true;
    Promise.all([menusApi.list(), categoriesApi.list()])
      .then(([menuData, categoryData]) => {
        if (!alive) return;
        setMenus(menuData);
        setCategories(categoryData);
      })
      .catch((error: ApiError) => alive && setLoadError(error.message))
      .finally(() => alive && setLoading(false));
    // Refresh signed image URLs before their 15-minute expiry.
    const refresh = window.setInterval(() => {
      menusApi.list()
        .then((data) => { if (alive) setMenus(data); })
        .catch(() => { /* Keep the current menu during transient outages. */ });
    }, 12 * 60 * 1000);
    return () => {
      alive = false;
      window.clearInterval(refresh);
    };
  }, []);

  const visibleMenus = menus.filter((menu) => menu.isAvailable &&
    (activeCategory === "ALL" || menu.categoryId === activeCategory));
  const quantities = new Map(items.map(({ menu, quantity }) => [menu.id, quantity]));
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.menu.price, 0);

  async function submitOrder() {
    if (submitting || !items.length) return;
    setMessage("");
    setLastOrder(null);
    setSubmitting(true);
    try {
      const order = await ordersApi.create({
        items: items.map(({ menu, quantity, notes }) => ({
          menuId: menu.id, quantity, ...(notes.trim() ? { notes: notes.trim() } : {}),
        })),
      });
      setLastOrder(order);
      clearCart();
      toast.success(`Order ${order.orderNumber} berhasil dibuat`);
    } catch (error) {
      setMessage((error as ApiError).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-3 pt-4 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:px-6">
      <header className="relative isolate overflow-hidden rounded-3xl bg-accent px-5 py-6 sm:px-8">
        <Sunrise aria-hidden className="absolute -right-5 -bottom-12 -z-10 size-52 rotate-[-12deg] text-primary/10" strokeWidth={1} />
        <p className="text-xs font-bold tracking-widest uppercase">Sapa Pagi · Kasir</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight">Pesanan baru</h1>
      </header>
      <div aria-label="Kategori menu" role="group" className="flex gap-2 overflow-x-auto py-4">
        {[{ id: "ALL", name: "Semua" }, ...categories].map(({ id, name }) => (
          <button key={id} aria-pressed={activeCategory === id} onClick={() => setActiveCategory(id)}
            className="min-h-11 shrink-0 rounded-full border bg-card px-5 text-sm font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground">
            {name}
          </button>
        ))}
      </div>
      <section className="rounded-3xl border bg-card px-4 sm:px-6">
        <h2 className="border-b py-4 text-xl font-bold">{categories.find((c) => c.id === activeCategory)?.name ?? "Semua menu"}</h2>
        {loading || loadError || !visibleMenus.length ? (
          <p role="status" className="py-8 text-center">{loading ? "Memuat menu…" : loadError || "Tidak ada menu yang ditemukan."}</p>
        ) : (
          <div className="grid gap-x-8 md:grid-cols-2">
            {visibleMenus.map((menu) => {
              const quantity = quantities.get(menu.id) ?? 0;
              return (
                <article key={menu.id} className="flex min-w-0 justify-between gap-3 border-b border-dashed py-5">
                  <div className="min-w-0 break-words">
                    <p className="text-xs font-semibold text-foreground/65">{menu.category?.name}</p>
                    <h3 className="mt-1 text-lg leading-tight font-bold">{menu.name}</h3>
                    {menu.description && <p className="mt-2 line-clamp-3 text-sm text-foreground/75">{menu.description}</p>}
                    <p className="mt-3 font-bold">{rupiah.format(menu.price)}</p>
                  </div>
                  <div className="flex w-32 max-w-[46%] shrink-0 flex-col items-center">
                    <div className="relative grid h-24 w-full place-items-center overflow-hidden rounded-2xl bg-secondary/45">
                      {menu.imageUrl ? <Image src={menu.imageUrl} alt="" fill sizes="128px" unoptimized className="object-cover" /> :
                        <Coffee aria-hidden className="size-9 text-primary/45" strokeWidth={1.4} />}
                    </div>
                    <div className="relative -mt-3">
                      {quantity ? <QuantityControl name={menu.name} quantity={quantity} onChange={(n) => updateQuantity(menu.id, n)} /> :
                        <button aria-label={`Tambah ${menu.name}`} onClick={() => { setMessage(""); setLastOrder(null); addMenu(menu); }}
                          className="h-11 rounded-full border border-green-700 bg-card px-5 text-sm font-bold text-green-800 shadow-sm">Tambah</button>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <Drawer direction="bottom" dismissible={!submitting}>
        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-3 pt-2 pb-[calc(.5rem+env(safe-area-inset-bottom))] backdrop-blur">
          <DrawerTrigger className="mx-auto flex min-h-14 w-full max-w-xl items-center gap-3 rounded-full bg-green-800 px-5 text-white shadow-md hover:bg-green-900">
            <ShoppingBag aria-hidden />
            <span className="mr-auto text-left"><strong className="block text-sm">Lihat keranjang</strong><span className="text-xs">{count} item</span></span>
            <strong>{rupiah.format(subtotal)}</strong><ChevronUp aria-hidden className="size-4" />
          </DrawerTrigger>
        </div>
        <OrderDrawer items={items} subtotal={subtotal} lastOrder={lastOrder} message={message} submitting={submitting}
          onQuantityChange={updateQuantity} onNotesChange={updateNotes} onClear={clearCart} onCheckout={submitOrder} />
      </Drawer>
    </main>
  );
}
