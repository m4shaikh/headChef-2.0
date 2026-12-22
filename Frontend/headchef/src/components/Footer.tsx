import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'

const Footer = () => {
    return (
        <div>
            <footer className="border-t border-border bg-surface text-ink">
                <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-14">
                    <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
                        {/* Brand Column */}
                        <div className="space-y-4 md:col-span-5">
                            <Link
                                href="/home"
                                className=" "
                            >
                                <Image
                                    src="/logo.png"
                                    alt="HeadChef"
                                    width={116}
                                    height={56}
                                    className="h-auto w-32 object-contain mb-4"
                                />
                            </Link>

                            <p className="max-w-sm text-sm leading-relaxed font-semibold text-ink-secondary">
                                Step-by-step guided recipes with smart timers and adaptive weekly meal
                                plans built for real schedules and real cravings.
                            </p>

                            <Link
                                href="/auth"
                                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand hover:underline"
                            >
                                Create a free account
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        {/* Kitchen Column */}
                        <div className="md:col-span-2">
                            <h3 className="text-xs font-extrabold tracking-wider uppercase text-ink">
                                Kitchen
                            </h3>
                            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-ink-secondary">
                                <li>
                                    <a href="#on-the-menu" className="transition-colors hover:text-ink">
                                        All recipes
                                    </a>
                                </li>
                                <li>
                                    <a href="#categories" className="transition-colors hover:text-ink">
                                        Categories
                                    </a>
                                </li>
                                <li>
                                    <Link
                                        href="/cook/tomato-chickpea-stew"
                                        className="transition-colors hover:text-ink"
                                    >
                                        Today&apos;s pick
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/planner" className="transition-colors hover:text-ink">
                                        Guest planner
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        {/* Features Column */}
                        <div className="md:col-span-3">
                            <h3 className="text-xs font-extrabold tracking-wider uppercase text-ink">
                                Features
                            </h3>
                            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-ink-secondary">
                                <li>
                                    <Link
                                        href="/cook/basil-pesto-burrata-pasta"
                                        className="transition-colors hover:text-ink"
                                    >
                                        Guided cook mode
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/planner" className="transition-colors hover:text-ink">
                                        Weekly &amp; monthly plans
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/planner" className="transition-colors hover:text-ink">
                                        Calorie banking
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/auth" className="transition-colors hover:text-ink">
                                        Log in / Sign up
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        {/* Support Column */}
                        <div className="md:col-span-2">
                            <h3 className="text-xs font-extrabold tracking-wider uppercase text-ink">
                                Support
                            </h3>
                            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-ink-secondary">
                                <li>
                                    <Link href="/about" className="transition-colors hover:text-ink">
                                        About
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/faq" className="transition-colors hover:text-ink">
                                        Help &amp; FAQ
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/privacy" className="transition-colors hover:text-ink">
                                        Privacy
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/terms" className="transition-colors hover:text-ink">
                                        Terms
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* Bottom Copyright Bar */}
                    <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs font-semibold text-ink-muted sm:flex-row sm:items-center">
                        <p>&copy; 2026 HeadChef. All rights reserved.</p>
                        <p>Cook without stress &mdash; guided timers &amp; flexible meal planning.</p>
                    </div>
                </div>
            </footer>
        </div>
    )
}

export default Footer