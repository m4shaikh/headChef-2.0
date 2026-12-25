"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, LogOut, Sparkles, User } from "lucide-react";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer";
import BodyGoalCard from "@/components/Profile/BodyGoalCard";
import FoodRulesCard from "@/components/Profile/FoodRulesCard";
import RemindersCard from "@/components/Profile/RemindersCard";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

export default function ProfilePage() {
  const router = useRouter();
  const {
    user,
    isAuthenticated,
    isLoading,
    openOnboardingModal,
    refreshUser,
    logout,
  } = useAuth();

  const [name, setName] = useState("");
  const [servings, setServings] = useState(1);
  const [accountSaved, setAccountSaved] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setServings(user.household_servings || 1);
  }, [user]);

  const handleSaveAccount = async (nextServings = servings) => {
    try {
      await apiFetch("/auth/me/", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          household_servings: nextServings,
        }),
      });
      await refreshUser();
    } catch {}
    setAccountSaved(true);
    setTimeout(() => setAccountSaved(false), 1600);
  };

  if (isLoading || !isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="w-full space-y-6 px-4 py-6 pb-20 sm:px-8 lg:px-12">
        {/* Full-Width Page Header (matches Landing & Explore alignment) */}
        <section className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="text-[11px] font-extrabold tracking-widest uppercase text-brand">
              &mdash; Account &amp; Preferences
            </p>
            <h1 className="hc-heading mt-1 text-4xl text-ink sm:text-5xl">
              Profile &amp; Settings
            </h1>
            <p className="mt-1 text-xs font-semibold text-ink-secondary">
              {user?.email}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openOnboardingModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-extrabold text-ink shadow-xs transition-colors hover:border-brand"
            >
              <Sparkles className="h-3.5 w-3.5 text-brand" />
              Setup Wizard
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-extrabold text-status-overflow transition-colors hover:bg-status-overflow-soft"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log out
            </button>
          </div>
        </section>

        {/* Balanced 12-Column Split Grid */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* LEFT 5 COLS: Account Basics + Body & Goal */}
          <div className="space-y-6 lg:col-span-5">
            <section className="hc-card space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-brand" />
                  <h2 className="hc-heading text-2xl text-ink">Kitchen Profile</h2>
                </div>
                {accountSaved && (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-status-safe">
                    <Check className="h-3.5 w-3.5" /> Saved
                  </span>
                )}
              </div>

              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-[11px] font-bold uppercase text-ink-secondary">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface-muted/50 px-3.5 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveAccount(servings)}
                  className="hc-btn-primary px-4 py-2 text-xs"
                >
                  Save
                </button>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase text-ink-secondary">
                  Usually Cooks For
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setServings(n);
                        handleSaveAccount(n);
                      }}
                      className={`hc-nums rounded-xl border py-2 text-xs font-extrabold transition-all ${
                        servings === n
                          ? "border-brand bg-brand text-brand-foreground"
                          : "border-border bg-surface-muted/40 text-ink hover:border-border-strong"
                      }`}
                    >
                      {n === 5 ? "5+" : n}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <BodyGoalCard />
          </div>

          {/* RIGHT 7 COLS: Food Rules & Splurges + Reminders */}
          <div className="space-y-6 lg:col-span-7">
            <FoodRulesCard />
            <RemindersCard />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}