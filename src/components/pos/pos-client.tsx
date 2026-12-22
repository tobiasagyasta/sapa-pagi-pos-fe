"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronUp, Utensils, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { OrderDrawer } from "@/components/pos/order-drawer";
import { QuantityControl } from "@/components/pos/quantity-control";
import { Drawer, DrawerTrigger } from "@/components/ui/drawer";
import { categoriesApi, menusApi, ordersApi } from "@/lib/api";
import { rupiah } from "@/lib/format";
import { notifyPendingOrdersChanged } from "@/lib/order-count";
import type { ApiError, Category, Menu } from "@/lib/types";
import { useCartStore } from "@/stores/cart-store";

export function PosClient() {
  const router = useRouter();
  const [menus, setMenus] = useState<Menu[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [menuPage, setMenuPage] = useState(1);
  const [totalMenuPages, setTotalMenuPages] = useState(1);
  const loadedPage = useRef(1);
  const loadingMoreRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const { items, addMenu, updateQuantity, updateNotes, clearCart } =
    useCartStore();

  useEffect(() => {
    let alive = true;
    Promise.all([menusApi.list(1), categoriesApi.list()])
      .then(([menuResponse, categoryData]) => {
        if (!alive) return;
        setMenus(menuResponse.data);
        setTotalMenuPages(menuResponse.meta.totalPages);
        setCategories(categoryData);
      })
      .catch((error: ApiError) => alive && setLoadError(error.message))
      .finally(() => alive && setLoading(false));
    // Refresh signed image URLs for pages already loaded before their 15-minute expiry.
    const refresh = window.setInterval(
      () => {
        Promise.all(
          Array.from({ length: loadedPage.current }, (_, index) =>
            menusApi.list(index + 1),
          ),
        )
          .then((pages) => {
            if (!alive) return;
            const fresh = new Map(
              pages.flatMap((page) => page.data).map((menu) => [menu.id, menu]),
            );
            setMenus((current) =>
              current.map((menu) => fresh.get(menu.id) ?? menu),
            );
          })
          .catch(() => {
            /* Keep the current menu during transient outages. */
          });
      },
      12 * 60 * 1000,
    );
    return () => {
      alive = false;
      window.clearInterval(refresh);
    };
  }, []);

  async function loadMoreMenus() {
    if (loadingMoreRef.current || menuPage >= totalMenuPages) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadError("");
    try {
      const nextPage = menuPage + 1;
      const response = await menusApi.list(nextPage);
      setMenus((current) => {
        const existingIds = new Set(current.map((menu) => menu.id));
        return [
          ...current,
          ...response.data.filter((menu) => !existingIds.has(menu.id)),
        ];
      });
      setMenuPage(nextPage);
      loadedPage.current = nextPage;
      setTotalMenuPages(response.meta.totalPages);
    } catch (error) {
      setLoadError((error as ApiError).message);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }

  const visibleMenus = menus.filter(
    (menu) =>
      menu.isAvailable &&
      (activeCategory === "ALL" || menu.categoryId === activeCategory),
  );
  const quantities = new Map(
    items.map(({ menu, quantity }) => [menu.id, quantity]),
  );
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.menu.price,
    0,
  );

  async function submitOrder() {
    if (submitting || !items.length) return;
    setMessage("");
    setSubmitting(true);
    try {
      const order = await ordersApi.create({
        items: items.map(({ menu, quantity, notes }) => ({
          menuId: menu.id,
          quantity,
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        })),
      });
      clearCart();
      notifyPendingOrdersChanged();
      toast.success(`Order ${order.orderNumber} berhasil dibuat`);
      router.push("/admin/orders");
    } catch (error) {
      setMessage((error as ApiError).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-3 pt-4 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:px-6">
      {/* <header className="rounded-3xl bg-primary px-5 py-6 text-primary-foreground sm:px-8">
        <h1 className="text-3xl font-black tracking-tight">Pesanan baru</h1>
      </header> */}
      <div
        aria-label="Kategori menu"
        role="group"
        className="flex gap-2 overflow-x-auto py-4"
      >
        {[{ id: "ALL", name: "Semua" }, ...categories].map(({ id, name }) => (
          <button
            key={id}
            aria-pressed={activeCategory === id}
            onClick={() => setActiveCategory(id)}
            className="min-h-11 shrink-0 rounded-full border bg-card px-5 text-sm font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {name}
          </button>
        ))}
      </div>
      <section className="rounded-3xl border bg-card px-4 sm:px-6">
        <h2 className="border-b py-4 text-xl font-bold">
          {categories.find((c) => c.id === activeCategory)?.name ??
            "Semua menu"}
        </h2>
        {loading ? (
          <p role="status" className="py-8 text-center">
            Memuat menu…
          </p>
        ) : (
          <div className="grid gap-x-8 md:grid-cols-2">
            {visibleMenus.map((menu) => {
              const quantity = quantities.get(menu.id) ?? 0;
              return (
                <article
                  key={menu.id}
                  className="flex min-w-0 justify-between gap-3 border-b border-dashed py-5"
                >
                  <div className="min-w-0 break-words">
                    <p className="text-xs font-semibold text-foreground/65">
                      {menu.category?.name}
                    </p>
                    <h3 className="mt-1 text-lg leading-tight font-bold">
                      {menu.name}
                    </h3>
                    {menu.description && (
                      <p className="mt-2 line-clamp-3 text-sm text-foreground/75">
                        {menu.description}
                      </p>
                    )}
                    <p className="mt-3 font-bold">
                      {rupiah.format(menu.price)}
                    </p>
                  </div>
                  <div className="flex w-32 max-w-[46%] shrink-0 flex-col items-center">
                    <div className="relative grid h-24 w-full place-items-center overflow-hidden rounded-2xl bg-secondary/45">
                      {menu.imageUrl ? (
                        <Image
                          src={menu.imageUrl}
                          alt=""
                          fill
                          sizes="128px"
                          loading="lazy"
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <Utensils
                          aria-hidden
                          className="size-9 text-primary/45"
                          strokeWidth={1.4}
                        />
                      )}
                    </div>
                    <div className="relative -mt-3">
                      {quantity ? (
                        <QuantityControl
                          name={menu.name}
                          quantity={quantity}
                          onChange={(n) => updateQuantity(menu.id, n)}
                        />
                      ) : (
                        <button
                          aria-label={`Tambah ${menu.name}`}
                          onClick={() => {
                            setMessage("");
                            addMenu(menu);
                          }}
                          className="h-11 rounded-full border border-primary bg-card px-5 text-sm font-bold text-primary shadow-sm hover:bg-secondary"
                        >
                          Tambah
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {!loading && !visibleMenus.length && !loadError ? (
          <p className="py-8 text-center">
            {menuPage < totalMenuPages
              ? "Belum ada menu pada halaman yang dimuat."
              : "Tidak ada menu yang ditemukan."}
          </p>
        ) : null}
        {loadError ? (
          <p role="alert" className="py-3 text-center text-destructive">
            {loadError}
          </p>
        ) : null}
        {!loading && menuPage < totalMenuPages ? (
          <div className="border-t py-4 text-center">
            <button
              type="button"
              onClick={loadMoreMenus}
              disabled={loadingMore}
              className="min-h-11 rounded-full border bg-card px-6 text-sm font-bold disabled:opacity-50"
            >
              {loadingMore
                ? "Memuat menu…"
                : `Muat lebih banyak (${menuPage}/${totalMenuPages})`}
            </button>
          </div>
        ) : null}
      </section>
      <Drawer direction="bottom" dismissible={!submitting}>
        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-3 pt-2 pb-[calc(.5rem+env(safe-area-inset-bottom))] backdrop-blur">
          <DrawerTrigger className="mx-auto flex min-h-14 w-full max-w-xl items-center gap-3 rounded-full bg-primary px-5 text-primary-foreground shadow-md hover:bg-secondary-foreground">
            <ShoppingBag aria-hidden />
            <span className="mr-auto text-left">
              <strong className="block text-sm">Lihat keranjang</strong>
              <span className="text-xs">{count} item</span>
            </span>
            <strong>{rupiah.format(subtotal)}</strong>
            <ChevronUp aria-hidden className="size-4" />
          </DrawerTrigger>
        </div>
        <OrderDrawer
          items={items}
          subtotal={subtotal}
          message={message}
          submitting={submitting}
          onQuantityChange={updateQuantity}
          onNotesChange={updateNotes}
          onClear={clearCart}
          onCheckout={submitOrder}
        />
      </Drawer>
    </main>
  );
}
