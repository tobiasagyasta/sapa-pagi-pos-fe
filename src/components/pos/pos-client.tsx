"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { OrderDrawer } from "@/components/pos/order-drawer";
import { useAutoOpenOrderDrawer } from "@/hooks/use-auto-open-order-drawer";
import { categoriesApi, menusApi, ordersApi } from "@/lib/api";
import { rupiah } from "@/lib/format";
import type { ApiError, Category, Menu, Order } from "@/lib/types";
import { useCartStore } from "@/stores/cart-store";
import { MinusIcon, PlusIcon, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

export function PosClient() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [orderDrawerOpen, setOrderDrawerOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const cart = useCartStore((state) => state.items);
  const addMenu = useCartStore((state) => state.addMenu);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const updateNotes = useCartStore((state) => state.updateNotes);
  const clearCart = useCartStore((state) => state.clearCart);
  const cartItemCount = cart.length;

  useAutoOpenOrderDrawer(cartItemCount, setOrderDrawerOpen);

  useEffect(() => {
    let alive = true;
    Promise.all([menusApi.list(), categoriesApi.list()])
      .then(([menuData, categoryData]) => {
        if (!alive) return;
        setMenus(menuData);
        setCategories(categoryData);
      })
      .catch((error: ApiError) => setMessage(error.message))
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, []);

  const visibleMenus = useMemo(() => {
    const available = menus.filter((menu) => menu.isAvailable);
    if (activeCategory === "ALL") return available;
    return available.filter((menu) => menu.categoryId === activeCategory);
  }, [activeCategory, menus]);

  const cartByMenuId = useMemo(
    () => new Map(cart.map((item) => [item.menu.id, item])),
    [cart],
  );

  const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);

  async function submitOrder() {
    setMessage("");
    setLastOrder(null);
    setSubmitting(true);
    try {
      const order = await ordersApi.create({
        items: cart.map((item) => ({
          menuId: item.menu.id,
          quantity: item.quantity,
          ...(item.notes.trim() ? { notes: item.notes.trim() } : {}),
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
    <main
      className={`mx-auto grid max-w-6xl gap-4 p-3 pb-24 transition-[padding] duration-300 ${
        orderDrawerOpen ? "pr-[calc(clamp(10rem,44vw,26.25rem)+0.75rem)]" : ""
      }`}
    >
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

        {loading ? (
          <div className="rounded-3xl bg-card p-6">Memuat menu...</div>
        ) : null}

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(10rem,100%),1fr))] gap-3">
          {visibleMenus.map((menu) => {
            const cartItem = cartByMenuId.get(menu.id);
            const quantity = cartItem?.quantity ?? 0;

            return (
              <div
                key={menu.id}
                className={`grid min-h-36 gap-3 overflow-hidden rounded-3xl text-left shadow-xs ring-1 active:scale-[0.99] ${
                  quantity
                    ? "bg-green-50 ring-green-300"
                    : "bg-card ring-foreground/10"
                }`}
              >
                {menu.imageUrl ? (
                  <button
                    type="button"
                    className="relative h-32 overflow-hidden text-left sm:h-36"
                    onClick={() => addMenu(menu)}
                  >
                    <Image
                      src={menu.imageUrl}
                      alt={menu.name}
                      fill
                      sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
                      unoptimized
                      className="size-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
                    {/* {quantity ? (
                      <div className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-green-600 text-sm font-black text-white shadow-sm">
                        {quantity}
                      </div>
                    ) : null} */}
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                      <div className="text-base font-black leading-tight drop-shadow">
                        {menu.name}
                      </div>
                      <div className="mt-1 text-xs text-white/80">
                        {menu.category?.name}
                      </div>
                    </div>
                  </button>
                ) : null}
                <button
                  type="button"
                  className="p-4 text-left"
                  onClick={() => addMenu(menu)}
                >
                  {!menu.imageUrl ? (
                    <div className="flex items-start gap-2">
                      <div className="mr-auto min-w-0">
                        <div className="text-base font-bold leading-tight">
                          {menu.name}
                        </div>
                        <div className="mt-1 text-xs text-foreground/65">
                          {menu.category?.name}
                        </div>
                      </div>
                      {/* {quantity ? (
                        <div className="grid size-8 shrink-0 place-items-center rounded-full bg-green-600 text-sm font-black text-white">
                          {quantity}
                        </div>
                      ) : null} */}
                    </div>
                  ) : null}
                  {menu.imageUrl ? (
                    <div className="flex items-start gap-2">
                      <div className="mr-auto text-lg font-black">
                        {rupiah.format(menu.price)}
                      </div>
                      {/* {menu.description ? (
                        <div className="line-clamp-2 max-w-[55%] text-xs text-foreground/65">
                          {menu.description}
                        </div>
                      ) : null} */}
                    </div>
                  ) : (
                    <>
                      <div className="mt-4 text-lg font-black">
                        {rupiah.format(menu.price)}
                      </div>
                      {menu.description ? (
                        <div className="mt-2 line-clamp-2 text-xs text-foreground/65">
                          {menu.description}
                        </div>
                      ) : null}
                    </>
                  )}
                </button>

                {quantity ? (
                  <div className="mx-4 mb-4 mt-auto flex items-center gap-2 rounded-2xl bg-white/70 p-2 ring-1 ring-green-200">
                    <Button
                      type="button"
                      variant="outline"
                      className="size-11 rounded-full"
                      onClick={() => updateQuantity(menu.id, quantity - 1)}
                      aria-label={`Kurangi ${menu.name}`}
                    >
                      <MinusIcon />
                    </Button>
                    <div className="grid h-11 flex-1 place-items-center rounded-full  text-lg font-black text-green-900">
                      {quantity}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="size-11 rounded-full"
                      onClick={() => updateQuantity(menu.id, quantity + 1)}
                      aria-label={`Tambah ${menu.name}`}
                    >
                      <PlusIcon />
                    </Button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <Button
        type="button"
        size="icon-lg"
        className={`fixed bottom-4 z-40 rounded-full shadow-lg transition-[right] duration-300 ${
          orderDrawerOpen
            ? "right-[calc(clamp(10rem,44vw,26.25rem)+1rem)]"
            : "right-4"
        }`}
        onClick={() => setOrderDrawerOpen(true)}
        aria-label={`Buka keranjang${totalQuantity ? `, ${totalQuantity} item` : ""}`}
      >
        <ShoppingCart />
        {totalQuantity ? (
          <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-destructive px-1 text-[10px] font-black leading-5 text-destructive-foreground">
            {totalQuantity}
          </span>
        ) : null}
      </Button>

      <OrderDrawer
        open={orderDrawerOpen}
        onOpenChange={setOrderDrawerOpen}
        items={cart}
        lastOrder={lastOrder}
        message={message}
        submitting={submitting}
        onQuantityChange={updateQuantity}
        onNotesChange={updateNotes}
        onClear={clearCart}
        onCheckout={submitOrder}
      />
    </main>
  );
}
