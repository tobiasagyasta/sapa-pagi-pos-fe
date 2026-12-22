"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronUp, Search, Utensils, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { OrderDrawer } from "@/components/pos/order-drawer";
import { QuantityControl } from "@/components/pos/quantity-control";
import { Drawer, DrawerTrigger } from "@/components/ui/drawer";
import { categoriesApi, menusApi, ordersApi } from "@/lib/api";
import { rupiah } from "@/lib/format";
import { notifyPendingOrdersChanged } from "@/lib/order-count";
import type { ApiError, Category, Menu } from "@/lib/types";
import { useCartStore } from "@/stores/cart-store";

const pageSize = 5;

export function PosClient({
  categories: initialCategories,
}: {
  categories: Pick<Category, "id" | "name">[] | null;
}) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [categoryError, setCategoryError] = useState("");
  const [categoryRetry, setCategoryRetry] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState<{
    page: number;
    categoryId?: string;
    search?: string;
  }>({ page: 1 });
  const { page: menuPage, categoryId } = query;
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [totalMenuPages, setTotalMenuPages] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const { items, addMenu, updateQuantity, updateNotes, clearCart } =
    useCartStore();

  useEffect(() => {
    if (categories !== null) return;
    let alive = true;
    categoriesApi
      .list()
      .then((data) => {
        if (alive) setCategories(data);
      })
      .catch((error: ApiError) => {
        if (alive) setCategoryError(error.message);
      });
    return () => {
      alive = false;
    };
  }, [categories, categoryRetry]);

  useEffect(() => {
    const search = searchInput.trim() || undefined;
    if (search === query.search) return;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setLoadError("");
      setTotalMenuPages(1);
      setQuery((current) => ({ ...current, page: 1, search }));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, query.search]);

  useEffect(() => {
    const controller = new AbortController();
    async function load(background: boolean) {
      try {
        const { page, categoryId } = query;
        const { data, meta } = await menusApi.list(
          page,
          categoryId,
          controller.signal,
          query.search,
        );
        if (controller.signal.aborted) return;
        const matches = data.filter(
          (menu) =>
            menu.isAvailable &&
            (!categoryId ||
              (menu.categoryId ?? menu.category?.id) === categoryId),
        );
        // Older servers may return the entire catalog without pagination.
        const fullCatalog = data.length > pageSize;
        const offset = fullCatalog ? (page - 1) * pageSize : 0;
        setMenus(matches.slice(offset, offset + pageSize));
        setTotalMenuPages(
          fullCatalog
            ? Math.max(1, Math.ceil(matches.length / pageSize))
            : meta.totalPages || Math.ceil(meta.total / pageSize) || 1,
        );
        setLoadError("");
      } catch (error) {
        if (!controller.signal.aborted && !background)
          setLoadError((error as ApiError).message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load(false);
    const refresh = window.setInterval(() => void load(true), 12 * 60 * 1000);
    return () => {
      controller.abort();
      window.clearInterval(refresh);
    };
  }, [query]);

  function showPage(page: number, category = categoryId) {
    const nextCategory = category === "ALL" ? undefined : category;
    if (nextCategory !== categoryId) setTotalMenuPages(1);
    setQuery({ ...query, page, categoryId: nextCategory });
    setLoadError("");
    setLoading(true);
  }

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
      <div className="relative max-w-sm">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          aria-label="Cari menu"
          placeholder="Search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          className="h-10 w-full rounded-full border bg-card pl-9 pr-3 text-base focus-visible:ring-2 focus-visible:ring-primary sm:text-sm"
        />
      </div>
      <div
        aria-label="Kategori menu"
        role="group"
        className="flex gap-2 overflow-x-auto py-4"
      >
        {[{ id: "ALL", name: "Semua" }, ...(categories ?? [])].map(
          ({ id, name }) => (
            <button
              key={id}
              aria-pressed={(categoryId ?? "ALL") === id}
              onClick={() => showPage(1, id)}
              className="min-h-11 shrink-0 rounded-full border bg-card px-5 text-sm font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {name}
            </button>
          ),
        )}
      </div>
      {categories === null && (
        <p role="alert" className="pb-4 text-destructive">
          {categoryError || "Memuat kategori…"}{" "}
          {categoryError && (
            <button
              className="underline"
              onClick={() => {
                setCategoryError("");
                setCategoryRetry((n) => n + 1);
              }}
            >
              Coba lagi
            </button>
          )}
        </p>
      )}
      <section className="rounded-3xl border bg-card px-4 sm:px-6">
        <h2 className="border-b py-4 text-xl font-bold">
          {categories?.find((c) => c.id === categoryId)?.name ?? "Semua menu"}
        </h2>
        <nav
          aria-label="Halaman menu"
          className="flex flex-wrap items-center justify-between gap-2 border-b py-3 text-sm"
        >
          <button
            disabled={loading || menuPage <= 1}
            onClick={() => showPage(menuPage - 1)}
            className="min-h-11 rounded-full border px-3 font-semibold disabled:opacity-40"
          >
            Sebelumnya
          </button>
          <span aria-live="polite">
            {menuPage} / {totalMenuPages}
          </span>
          <button
            disabled={loading || menuPage >= totalMenuPages}
            onClick={() => showPage(menuPage + 1)}
            className="min-h-11 rounded-full border px-3 font-semibold disabled:opacity-40"
          >
            Berikutnya
          </button>
        </nav>
        {loading ? (
          <p role="status" className="py-8 text-center">
            Memuat menu…
          </p>
        ) : loadError ? null : (
          <div className="grid gap-x-8 md:grid-cols-2">
            {menus.map((menu) => {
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
        {!loading && !menus.length && !loadError ? (
          <p className="py-8 text-center">
            {menuPage < totalMenuPages
              ? "Tidak ada menu tersedia di halaman ini."
              : "Tidak ada menu yang ditemukan."}
          </p>
        ) : null}
        {loadError ? (
          <p role="alert" className="py-3 text-center text-destructive">
            {loadError}{" "}
            <button className="underline" onClick={() => showPage(menuPage)}>
              Coba lagi
            </button>
          </p>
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
