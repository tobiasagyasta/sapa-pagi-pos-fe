"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { clearSession, getStoredRole } from "@/lib/auth";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "POS", admin: false },
  { href: "/admin/menus", label: "Menu", admin: true },
  { href: "/admin/categories", label: "Kategori", admin: true },
  { href: "/admin/orders", label: "Order", admin: false },
  { href: "/admin/users", label: "User", admin: true },
  { href: "/admin/settings", label: "Pengaturan", admin: true },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const role = getStoredRole();

  function logout() {
    clearSession();
    router.replace("/login");
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-foreground/10 bg-background/95 px-3 py-3">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <Link href="/" className="mr-auto leading-tight" prefetch={false}>
            <Image src="/ada-kitchen.png" alt="Ada Kitchen SCBD" width={90} height={52} />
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
              </Link>
            ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
