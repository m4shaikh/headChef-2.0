import React from 'react'
import { Utensils, ArrowDown, Calendar, } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react';
/** Renders local WebP dish photos with a warm gradient fallback if the file isn't added yet. */
function DishPhoto({
    src,
    alt,
    fallbackGradient,
    className = "",
}: {
    src: string;
    alt: string;
    fallbackGradient: string;
    className?: string;
}) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return (
            <div
                aria-label={alt}
                className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${fallbackGradient} ${className}`}
            >
                <Utensils className="h-7 w-7 text-white/40" />
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover ${className}`}
        />
    );
}


const HeroComponent = () => {
    return (
        <div className="grid min-h-[410px] grid-cols-1 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="relative z-10 flex flex-col justify-center p-7 sm:p-10 lg:col-span-6 lg:p-12">
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-surface/90 px-3.5 py-1.5 text-[11px] font-extrabold tracking-wider uppercase text-ink shadow-sm dark:bg-surface-elevated/90">
                    <Utensils className="h-3.5 w-3.5 text-brand" />
                    Welcome to HeadChef
                </span>

                <h1 className="hc-heading mt-5 text-5xl text-ink sm:text-6xl">
                    Cook Without
                    <br />
                    Stress<span className="text-brand">.</span>
                </h1>

                <p className="mt-4 max-w-md text-sm leading-relaxed font-semibold text-ink/85 sm:text-base dark:text-ink-secondary">
                    Find something good to cook tonight. Browse recipes, follow
                    step-by-step guides, and try the meal planner without an
                    account.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                    <a
                        href="#on-the-menu"
                        className="hc-btn-primary inline-flex items-center gap-2 px-5 py-3 text-sm"
                    >
                        Explore recipes
                        <ArrowDown className="h-4 w-4" />
                    </a>
                    <Link
                        href="/planner"
                        className="hc-btn-secondary inline-flex items-center gap-2 px-5 py-3 text-sm"
                    >
                        <Calendar className="h-4 w-4 text-brand" />
                        Try the planner
                    </Link>
                </div>
            </div>

            {/* Right Visual Plate */}
            <div className="relative max-h-[440px] min-h-[260px] lg:col-span-6 lg:min-h-full">
                <DishPhoto
                    src="/food/salmon.webp"
                    alt="Seared salmon and herb grain bowl from the HeadChef kitchen"
                    fallbackGradient="from-stone-800 via-amber-950/90 to-emerald-950"
                />
                {/* Soft Left Fade into Stone Hero on Desktop */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 hidden w-28 bg-gradient-to-r from-surface-stone to-transparent lg:block"
                />
                <span className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-3.5 py-1.5 text-[11px] font-extrabold text-ink shadow-pill backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                    From the HeadChef kitchen
                </span>
            </div>
        </div>

    )
}

export default HeroComponent