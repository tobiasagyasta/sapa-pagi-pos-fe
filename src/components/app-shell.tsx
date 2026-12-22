"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ordersApi } from "@/lib/api";
import { clearSession, getStoredRole } from "@/lib/auth";
import { pendingOrdersChangedEvent } from "@/lib/order-count";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "POS", admin: false },
  { href: "/admin/orders", label: "Orders", admin: false },
  { href: "/admin/orders/history", label: "Riwayat", admin: true },
  { href: "/admin/menus", label: "Menu", admin: true },
  { href: "/admin/categories", label: "Kategori", admin: true },
  { href: "/admin/users", label: "User", admin: true },
  { href: "/admin/settings", label: "Pengaturan", admin: true },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const role = getStoredRole();
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    let requestId = 0;
    function refreshCount() {
      const currentRequest = ++requestId;
      ordersApi.pendingCount()
        .then(({ count }) => {
          if (alive && currentRequest === requestId) setPendingCount(count);
        })
        .catch(() => {
          if (alive && currentRequest === requestId) setPendingCount(null);
        });
    }

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") refreshCount();
    }

    refreshCount();
    const interval = window.setInterval(refreshWhenVisible, 2 * 60 * 1000);
    window.addEventListener(pendingOrdersChangedEvent, refreshCount);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      alive = false;
      window.clearInterval(interval);
      window.removeEventListener(pendingOrdersChangedEvent, refreshCount);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  function logout() {
    clearSession();
    router.replace("/login");
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-foreground/10 bg-background/95 px-3 py-3">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <Link href="/" className="mr-auto leading-tight" prefetch={false}>
            <Image
              src="/ada-kitchen.png"
              alt="Ada Kitchen SCBD"
              width={90}
              height={52}
            />
          </Link>
          <nav className="hidden gap-2 md:flex">
            {links
              .filter((link) => !link.admin || role === "ADMIN")
              .map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold",
                    pathname === link.href
                      ? "bg-primary text-primary-foreground"
                      : "bg-card",
                  )}
                >
                  {link.label}
                  {link.href === "/admin/orders" && pendingCount !== null ? (
                    <span className="ml-2 inline-flex min-w-6 items-center justify-center rounded-full bg-yellow-100 px-1.5 py-0.5 text-xs font-bold text-yellow-900"
                      aria-label={`${pendingCount} order pending`}>
                      {pendingCount}
                    </span>
                  ) : null}
                </Link>
              ))}
          </nav>
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-full px-4"
            onClick={logout}
          >
            Keluar
          </Button>
        </div>
        <nav className="mx-auto mt-3 flex max-w-6xl gap-2 overflow-x-auto md:hidden">
          {links
            .filter((link) => !link.admin || role === "ADMIN")
            .map((link) => (
              <Link
                key={link.href}
                href={link.href}
                prefetch={false}
                className={cn(
                  "shrink-0 rounded-full px-4 py-3 text-sm font-semibold",
                  pathname === link.href
                    ? "bg-primary text-primary-foreground"
                    : "bg-card",
                )}
              >
                  {link.label}
                  {link.href === "/admin/orders" && pendingCount !== null ? (
                    <span className="ml-2 inline-flex min-w-6 items-center justify-center rounded-full bg-yellow-100 px-1.5 py-0.5 text-xs font-bold text-yellow-900"
                      aria-label={`${pendingCount} order pending`}>
                      {pendingCount}
                    </span>
                  ) : null}
              </Link>
            ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
