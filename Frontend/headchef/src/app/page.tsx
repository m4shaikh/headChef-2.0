"use client";



import Image from "next/image";

import Link from "next/link";

import { useTheme } from "next-themes";

import { useEffect, useMemo, useState } from "react";

import {

  ArrowDown,

  ArrowRight,

  Bookmark,

  Calendar,

  CalendarDays,

  Clock,

  Flame,

  Heart,

  Leaf,

  Moon,

  ShoppingBag,

  Sun,

  Utensils,

  Zap,

} from "lucide-react";

import HeroComponent from "@/components/HeroComponent";

import Footer from "@/components/Footer";

import Navbar from "@/components/Navbar/Navbar";



type CategoryId =

  | "all"

  | "quick"

  | "plant-forward"

  | "high-protein"

  | "comfort";



interface Recipe {

  id: string;

  slug: string;

  title: string;

  cookMins: number;

  dietLabel: string;

  categories: Exclude<CategoryId, "all">[];

  image: string;

  fallbackGradient: string;

  description: string;

}



const RECIPES: Recipe[] = [

  {

    id: "1",

    slug: "basil-pesto-burrata-pasta",

    title: "Basil Pesto & Burrata Pasta",

    cookMins: 20,

    dietLabel: "Vegetarian",

    categories: ["quick", "plant-forward", "comfort"],

    image: "/food/pesto.webp",

    fallbackGradient: "from-emerald-900/80 via-emerald-700/70 to-amber-900/60",

    description:

      "Bright homemade basil pesto tossed with al dente pasta and creamy torn burrata.",

  },

  {

    id: "2",

    slug: "miso-salmon-rice-bowl",

    title: "Miso Salmon Rice Bowl",

    cookMins: 30,

    dietLabel: "High protein",

    categories: ["quick", "high-protein"],

    image: "/food/salmon.webp",

    fallbackGradient: "from-amber-900/80 via-orange-800/70 to-emerald-950/75",

    description:

      "Caramelized white-miso glazed salmon over steamed rice with crisp greens and avocado.",

  },

  {

    id: "3",

    slug: "crispy-cauliflower-tacos",

    title: "Crispy Cauliflower Tacos",

    cookMins: 25,

    dietLabel: "Plant-based",

    categories: ["quick", "plant-forward"],

    image: "/food/tacos.webp",

    fallbackGradient: "from-orange-900/80 via-amber-700/70 to-lime-900/70",

    description:

      "Spiced roasted cauliflower florets in warm tortillas topped with crunchy slaw and lime.",

  },

  {

    id: "4",

    slug: "lemon-herb-roast-chicken",

    title: "Lemon & Herb Roast Chicken",

    cookMins: 45,

    dietLabel: "High protein",

    categories: ["high-protein", "comfort"],

    image: "/food/chicken.webp",

    fallbackGradient: "from-amber-800/85 via-orange-900/75 to-stone-900/80",

    description:

      "Golden pan-roasted chicken thighs with blistered garlic, fresh thyme, and charred lemon.",

  },

  {

    id: "5",

    slug: "tomato-chickpea-stew",

    title: "Tomato & Chickpea Stew",

    cookMins: 25,

    dietLabel: "Plant-based",

    categories: ["plant-forward", "comfort"],

    image: "/food/chickpeas.webp",

    fallbackGradient: "from-red-900/85 via-orange-800/75 to-amber-900/75",

    description:

      "Smoky paprika and pantry chickpeas make a tomato stew that's ready in 25 minutes. Keep some crusty bread handy for the sauce.",

  },

  {

    id: "6",

    slug: "wild-mushroom-thyme-risotto",

    title: "Wild Mushroom & Thyme Risotto",

    cookMins: 40,

    dietLabel: "Vegetarian",

    categories: ["plant-forward", "comfort"],

    image: "/food/risotto.webp",

    fallbackGradient: "from-stone-800/85 via-amber-950/75 to-stone-700/80",

    description:

      "Slow-stirred arborio rice folded with seared wild mushrooms, fresh thyme, and aged cheese.",

  },

];



const CATEGORIES: Array<{

  id: CategoryId;

  label: string;

  count: number;

  icon: typeof Utensils;

  iconBg: string;

  iconColor: string;

}> = [

    {

      id: "all",

      label: "All recipes",

      count: 6,

      icon: Utensils,

      iconBg: "bg-brand-soft",

      iconColor: "text-brand",

    },

    {

      id: "quick",

      label: "Quick meals",

      count: 3,

      icon: Zap,

      iconBg: "bg-macro-carbs-soft",

      iconColor: "text-macro-carbs",

    },

    {

      id: "plant-forward",

      label: "Plant-forward",

      count: 4,

      icon: Leaf,

      iconBg: "bg-macro-protein-soft",

      iconColor: "text-macro-protein",

    },

    {

      id: "high-protein",

      label: "High protein",

      count: 2,

      icon: Flame,

      iconBg: "bg-macro-fat-soft",

      iconColor: "text-macro-fat",

    },

    {

      id: "comfort",

      label: "Comfort food",

      count: 4,

      icon: Heart,

      iconBg: "bg-brand-soft",

      iconColor: "text-brand",

    },

  ];



const THIS_WEEK_SLUGS = [

  "basil-pesto-burrata-pasta",

  "miso-salmon-rice-bowl",

  "crispy-cauliflower-tacos",

];



const THIS_MONTH_SLUGS = [

  "wild-mushroom-thyme-risotto",

  "tomato-chickpea-stew",

  "lemon-herb-roast-chicken",

];



const KITCHEN_NOTES = [

  {

    icon: CalendarDays,

    title: "Plan three dinners",

    body: "Pick three recipes before you shop. Leave a night open for leftovers or a change of plans.",

  },

  {

    icon: ShoppingBag,

    title: "Shop for overlap",

    body: "Use the same bunch of herbs in two recipes. Try cilantro on tacos and in a salmon bowl.",

  },

  {

    icon: Clock,

    title: "Make tomorrow's lunch",

    body: "Double a stew or set aside a serving of rice when you cook. Pack it before you sit down.",

  },

];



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



export default function HomePage() {



  const [activeCategory, setActiveCategory] = useState<CategoryId>("all");

  const [savedIds, setSavedIds] = useState<string[]>([]);



  const featuredRecipe =

    RECIPES.find((r) => r.slug === "tomato-chickpea-stew") ?? RECIPES[0];



  const filteredRecipes = useMemo(() => {

    if (activeCategory === "all") return RECIPES;

    return RECIPES.filter((r) => r.categories.includes(activeCategory));

  }, [activeCategory]);



  const thisWeekRecipes = useMemo(

    () =>

      THIS_WEEK_SLUGS.map((slug) => RECIPES.find((r) => r.slug === slug)).filter(

        Boolean

      ) as Recipe[],

    []

  );



  const thisMonthRecipes = useMemo(

    () =>

      THIS_MONTH_SLUGS.map((slug) =>

        RECIPES.find((r) => r.slug === slug)

      ).filter(Boolean) as Recipe[],

    []

  );



  const toggleSave = (id: string) => {

    setSavedIds((prev) =>

      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]

    );

  };



  return (

    <div className="min-h-screen bg-canvas text-ink">

      <Navbar />

      <main className="w-full flex flex-col space-y-14 px-12 pt-6 pb-16 sm:space-y-16 sm:px-12 sm:pt-8">

        {/* ================================================================

2. HERO BANNER

================================================================ */}

        <section className="relative w-full min-w-[684px] max-w-[1400px] self-center overflow-hidden rounded-[1.75rem] border border-border bg-surface-stone shadow-card">



          <HeroComponent />

        </section>

        {/* ================================================================

3. BROWSE BY CATEGORY

================================================================ */}

        <section id="categories" className="space-y-4">

          <div>

            <p className="text-[11px] pb-4 font-extrabold tracking-widest uppercase text-brand">

              &mdash; Find your next meal

            </p>

            <section className="hc-card overflow-hidden">

              <div className="grid grid-cols-1 lg:grid-cols-12">

                {/* Left Details */}

                <div className="flex flex-col justify-center bg-surface-muted/55 p-7 sm:p-10 lg:col-span-6">

                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-widest uppercase text-brand">

                    <Flame className="h-3.5 w-3.5" />

                    Today&apos;s Kitchen Pick

                  </span>



                  <p className="mt-3 text-xs font-bold text-ink-muted">

                    Saturday, Dec 19

                  </p>



                  <h2 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">

                    {featuredRecipe.title}

                  </h2>



                  <p className="mt-3 max-w-md text-sm leading-relaxed font-semibold text-ink-secondary">

                    {featuredRecipe.description}

                  </p>



                  <div className="hc-nums mt-5 flex items-center gap-2 text-xs font-bold text-ink-secondary">

                    <Clock className="h-3.5 w-3.5 text-brand" />

                    <span>{featuredRecipe.cookMins} min</span>

                    <span>&middot;</span>

                    <span>{featuredRecipe.dietLabel}</span>

                  </div>



                  <div className="mt-6">

                    <Link

                      href={`/cook/${featuredRecipe.slug}`}

                      className="hc-btn-primary inline-flex items-center gap-2 px-5 py-3 text-sm"

                    >

                      Get the recipe

                      <ArrowRight className="h-4 w-4" />

                    </Link>

                  </div>

                </div>



                {/* Right Full-Bleed Dish Image */}

                <div className="relative max-h-[260px] contain lg:col-span-6 lg:min-h-[340px]">

                  <DishPhoto

                    src={featuredRecipe.image}

                    alt={featuredRecipe.title}

                    fallbackGradient={featuredRecipe.fallbackGradient}

                  />

                </div>

              </div>

            </section>

            <h2 className="hc-heading mt-4 text-3xl text-ink sm:text-4xl">

              Browse by category

            </h2>

          </div>



          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">

            {CATEGORIES.map((cat) => {

              const Icon = cat.icon;

              const isActive = activeCategory === cat.id;

              return (

                <button

                  key={cat.id}

                  type="button"

                  onClick={() => setActiveCategory(cat.id)}

                  className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${isActive

                    ? "border-brand bg-brand-soft/60 shadow-card"

                    : "border-border bg-surface hover:-translate-y-0.5 hover:border-border-strong"

                    }`}

                >

                  <span

                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${cat.iconBg} ${cat.iconColor}`}

                  >

                    <Icon className="h-4 w-4" />

                  </span>

                  <div className="min-w-0">

                    <p className="truncate text-xs font-extrabold text-ink sm:text-sm">

                      {cat.label}

                    </p>

                    <p className="hc-nums text-[11px] font-semibold text-ink-muted">

                      {cat.count} recipes

                    </p>

                  </div>

                </button>

              );

            })}

          </div>

          <section id="on-the-menu" className="space-y-5 scroll-mt-24">

            <div className="flex flex-wrap items-end justify-between gap-3">

              <div>

                <p className="mt-1 text-sm font-semibold text-ink-secondary">

                  {filteredRecipes.length} recipe

                  {filteredRecipes.length === 1 ? "" : "s"} to browse and cook,

                  without an account.

                </p>

              </div>



              {activeCategory !== "all" && (

                <button

                  type="button"

                  onClick={() => setActiveCategory("all")}

                  className="text-xs font-extrabold text-brand hover:underline"

                >

                  Show all 6 recipes

                </button>

              )}

            </div>



            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">

              {filteredRecipes.map((recipe) => {

                const isSaved = savedIds.includes(recipe.id);

                return (

                  <article

                    key={recipe.id}

                    className="hc-card group overflow-hidden transition-transform duration-200 hover:-translate-y-1"

                  >

                    {/* Image + Bookmark */}

                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">

                      <Link href={`/cook/${recipe.slug}`} className="block h-full w-full">

                        <DishPhoto

                          src={recipe.image}

                          alt={recipe.title}

                          fallbackGradient={recipe.fallbackGradient}

                          className="transition-transform duration-300 group-hover:scale-105"

                        />

                      </Link>



                      <button

                        type="button"

                        onClick={() => toggleSave(recipe.id)}

                        aria-label={

                          isSaved

                            ? `Remove ${recipe.title} from bookmarks`

                            : `Save ${recipe.title}`

                        }

                        className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full shadow-pill transition-colors ${isSaved

                          ? "bg-brand text-white dark:text-brand-foreground"

                          : "bg-surface/95 text-ink hover:bg-brand-soft"

                          }`}

                      >

                        <Bookmark

                          className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`}

                        />

                      </button>

                    </div>



                    {/* Card Body */}

                    <div className="p-4 sm:p-5">

                      <div className="hc-nums flex items-center gap-1.5 text-xs font-bold text-ink-muted">

                        <Clock className="h-3.5 w-3.5 text-brand" />

                        <span>{recipe.cookMins} min</span>

                        <span>&middot;</span>

                        <span>{recipe.dietLabel}</span>

                      </div>



                      <Link href={`/cook/${recipe.slug}`}>

                        <h3 className="hc-heading mt-1.5 text-2xl text-ink transition-colors group-hover:text-brand">

                          {recipe.title}

                        </h3>

                      </Link>

                    </div>

                  </article>

                );

              })}

            </div>

          </section>

        </section>



        {/* ================================================================

4. TODAY'S KITCHEN PICK (FEATURED SPLIT CARD)

================================================================ */}





        {/* ================================================================

5. ON THE MENU (RECIPE GRID)

================================================================ */}





        {/* ================================================================

6. TOP RECIPES (THE HEADCHEF SHORTLIST)

================================================================ */}

        <section className="rounded-[1.75rem] border border-border bg-surface-muted/75 p-6 sm:p-8 lg:p-10">

          <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">

            &mdash; The HeadChef shortlist

          </p>

          <h2 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">

            Top recipes

          </h2>

          <p className="mt-1 text-sm font-semibold text-ink-secondary">

            Our kitchen&apos;s picks for weeknights and slower weekends.

          </p>



          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">

            {/* This Week */}

            <div className="hc-card p-5 sm:p-6">

              <h3 className="text-lg font-extrabold text-ink">This week</h3>

              <p className="text-xs font-semibold text-ink-muted">

                Fast dinners for busy nights.

              </p>



              <ul className="mt-4 divide-y divide-border">

                {thisWeekRecipes.map((recipe, idx) => (

                  <li key={recipe.id}>

                    <Link

                      href={`/cook/${recipe.slug}`}

                      className="group flex items-center gap-3.5 py-3 transition-colors"

                    >

                      <span className="hc-nums w-6 font-mono text-xs font-bold text-ink-muted">

                        #{idx + 1}

                      </span>

                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-surface-muted">

                        <DishPhoto

                          src={recipe.image}

                          alt={recipe.title}

                          fallbackGradient={recipe.fallbackGradient}

                        />

                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="truncate text-sm font-extrabold text-ink group-hover:text-brand">

                          {recipe.title}

                        </p>

                        <p className="hc-nums text-xs font-semibold text-ink-muted">

                          {recipe.cookMins} min

                        </p>

                      </div>

                      <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />

                    </Link>

                  </li>

                ))}

              </ul>

            </div>



            {/* This Month */}

            <div className="hc-card p-5 sm:p-6">

              <h3 className="text-lg font-extrabold text-ink">This month</h3>

              <p className="text-xs font-semibold text-ink-muted">

                Hearty meals worth making again.

              </p>



              <ul className="mt-4 divide-y divide-border">

                {thisMonthRecipes.map((recipe, idx) => (

                  <li key={recipe.id}>

                    <Link

                      href={`/cook/${recipe.slug}`}

                      className="group flex items-center gap-3.5 py-3 transition-colors"

                    >

                      <span className="hc-nums w-6 font-mono text-xs font-bold text-ink-muted">

                        #{idx + 1}

                      </span>

                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-surface-muted">

                        <DishPhoto

                          src={recipe.image}

                          alt={recipe.title}

                          fallbackGradient={recipe.fallbackGradient}

                        />

                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="truncate text-sm font-extrabold text-ink group-hover:text-brand">

                          {recipe.title}

                        </p>

                        <p className="hc-nums text-xs font-semibold text-ink-muted">

                          {recipe.cookMins} min

                        </p>

                      </div>

                      <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />

                    </Link>

                  </li>

                ))}

              </ul>

            </div>

          </div>

        </section>



        {/* ================================================================

7. KITCHEN NOTES

================================================================ */}

        <section className="space-y-5">

          <div>

            <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">

              &mdash; Kitchen notes

            </p>

            <h2 className="hc-heading mt-1 text-3xl text-ink sm:text-4xl">

              A little prep goes a long way

            </h2>

          </div>



          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">

            {KITCHEN_NOTES.map((note) => {

              const Icon = note.icon;

              return (

                <article key={note.title} className="hc-card p-6">

                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">

                    <Icon className="h-5 w-5" />

                  </span>

                  <h3 className="mt-4 text-base font-extrabold text-ink">

                    {note.title}

                  </h3>

                  <p className="mt-2 text-xs leading-relaxed font-semibold text-ink-secondary sm:text-sm">

                    {note.body}

                  </p>

                </article>

              );

            })}

          </div>

        </section>



        {/* ================================================================

8. GUEST PLANNER BANNER

================================================================ */}

        <section className="flex flex-col justify-between gap-5 rounded-3xl border border-brand/25 bg-brand-soft p-6 sm:flex-row sm:items-center sm:p-8">

          <div>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-widest uppercase text-brand">

              <Calendar className="h-3.5 w-3.5" />

              Guest Planner

            </span>

            <h2 className="hc-heading mt-1.5 text-3xl text-brand-soft-foreground sm:text-4xl">

              Try planning a week of dinners

            </h2>

            <p className="mt-1.5 text-xs font-semibold text-brand-soft-foreground/80 sm:text-sm">

              Pick a few meals to see how it works. Guest plans aren&apos;t

              saved after this visit.

            </p>

          </div>



          <Link

            href="/planner"

            className="hc-btn-primary inline-flex w-fit shrink-0 items-center gap-2 px-6 py-3 text-sm"

          >

            Try the planner

            <ArrowRight className="h-4 w-4" />

          </Link>

        </section>

      </main>



      {/* ================================================================

9. FOOTER

================================================================ */}

      <Footer />

    </div>

  );

}

