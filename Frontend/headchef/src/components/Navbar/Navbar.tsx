"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useEffect, useRef, useState } from "react";
import {
  CalendarRange,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Sun,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/planner", label: "Meal Plan" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { user, isAuthenticated, isLoading, openAuthModal, logout } = useAuth();

  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setMounted(true), []);

  // Close user dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  const isDark = mounted && resolvedTheme === "dark";
  const initial = (user?.name?.trim()?.[0] || user?.email?.[0] || "C").toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 shadow-nav backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8 lg:px-12">
        {/* Logo */}
        <Link
          href="/"
          className="inline-flex items-center border border-border shadow-md rounded-[16px]"
        >
          <Image
            src="/logo.png"
            alt="HeadChef"
            width={112}
            height={46}
            priority
            className="h-auto w-24 object-contain sm:w-28"
          />
        </Link>

        {/* Center Nav Links */}
        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm font-bold md:flex">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1 transition-colors ${
                  active
                    ? "text-ink after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-full after:bg-brand"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label="Toggle color theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-muted/60 text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-accent-amber" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {!isLoading && isAuthenticated && user ? (
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs font-extrabold text-ink transition-colors hover:border-brand sm:text-sm"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-xs font-extrabold text-brand-foreground">
                  {initial}
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">
                  {user.name || "Chef"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-border bg-surface-elevated p-1.5 shadow-card">
                  <div className="border-b border-border px-3 py-2">
                    <p className="truncate text-xs font-extrabold text-ink">
                      {user.name || "Chef"}
                    </p>
                    <p className="truncate text-[11px] font-semibold text-ink-muted">
                      {user.email}
                    </p>
                  </div>

                  <Link
                    href="/planner"
                    className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-ink hover:bg-surface-muted"
                  >
                    <CalendarRange className="h-4 w-4 text-brand" />
                    Meal Plan
                  </Link>
                  <Link
                    href="/profile"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-ink hover:bg-surface-muted"
                  >
                    <User className="h-4 w-4 text-brand" />
                    Profile &amp; Goals
                  </Link>

                  <button
                    type="button"
                    onClick={logout}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-border px-3 py-2 text-xs font-bold text-status-overflow hover:bg-status-overflow-soft"
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="px-2.5 py-2 text-xs font-extrabold text-ink transition-colors hover:text-brand sm:text-sm"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => openAuthModal("signup")}
                className="hc-btn-primary px-4 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm"
              >
                Join for free
              </button>
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-muted/60 text-ink md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-extrabold ${
                    active
                      ? "bg-brand-soft text-ink"
                      : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {!isAuthenticated && (
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal("login");
                }}
                className="rounded-xl border border-border bg-surface-muted/60 py-2.5 text-xs font-extrabold text-ink"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal("signup");
                }}
                className="hc-btn-primary py-2.5 text-xs"
              >
                Join for free
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}