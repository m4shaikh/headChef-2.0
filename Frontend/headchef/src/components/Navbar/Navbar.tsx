import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useState, useEffect } from 'react'
import { useTheme } from 'next-themes'

import { Sun, Moon } from 'lucide-react'

const Navbar = () => {
    const { resolvedTheme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    const isDark = mounted && resolvedTheme === "dark";
    return (
        <div>
            <header className="sticky top-0 z-40 border-b border-border bg-surface/95 shadow-nav backdrop-blur-md">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
                    {/* Logo */}
                    <Link
                        href="/home"
                    >
                        <Image
                            src="/logo.png"
                            alt="HeadChef"
                            width={114}
                            height={45}
                            priority
                            className="h-auto w-24 object-contain sm:w-28"
                        />
                    </Link>

                    {/* Center Links */}
                    <nav
                        aria-label="Primary"
                        className="hidden items-center gap-7 text-sm font-bold md:flex"
                    >
                        <Link
                            href="/home"
                            className="relative py-1 text-ink after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-full after:bg-brand"
                        >
                            Home
                        </Link>
                        <a
                            href="/explore"
                            className="py-1 text-ink-secondary transition-colors hover:text-ink"
                        >
                            Explore
                        </a>
                        <Link
                            href="/planner"
                            className="py-1 text-ink-secondary transition-colors hover:text-ink"
                        >
                            Meal Plan
                        </Link>
                    </nav>

                    {/* Right Actions */}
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

                        <Link
                            href="/auth"
                            className="px-2.5 py-2 text-xs font-extrabold text-ink transition-colors hover:text-brand sm:text-sm"
                        >
                            Log in
                        </Link>

                        <Link
                            href="/auth"
                            className="hc-btn-primary px-4 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm"
                        >
                            Join for free
                        </Link>
                    </div>
                </div>
            </header>
        </div>
    )
}

export default Navbar