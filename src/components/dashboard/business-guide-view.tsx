"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Lightbulb,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { AppModal } from "@/components/shared/app-modal";
import { NavIcon } from "@/components/shared/nav-icon";
import {
  GUIDE_CATEGORIES,
  GUIDE_FAQS,
  GUIDE_FEATURES,
  QUICK_START_STEPS,
  type GuideCategory,
  type GuideFeatureItem,
} from "@/modules/guide/content";

function matchesGuideFilter(
  feature: GuideFeatureItem,
  category: GuideCategory,
  query: string,
): boolean {
  if (category !== "All" && feature.category !== category) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    feature.title.toLowerCase().includes(q) ||
    feature.summary.toLowerCase().includes(q) ||
    feature.whyItMatters.toLowerCase().includes(q) ||
    feature.proTip.toLowerCase().includes(q) ||
    feature.steps.some((step) => step.toLowerCase().includes(q))
  );
}

export function BusinessGuideView() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<GuideCategory>("All");
  const [selectedFeature, setSelectedFeature] = useState<GuideFeatureItem | null>(null);

  const filteredFeatures = useMemo(
    () => GUIDE_FEATURES.filter((f) => matchesGuideFilter(f, activeCategory, query)),
    [activeCategory, query],
  );

  const hasFilters = activeCategory !== "All" || Boolean(query.trim());

  return (
    <div className="space-y-5">
      {/* Quick-Start 5-Step Setup Roadmap */}
      <section className="surface-panel rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-foreground sm:text-base">
                5-Minute Quick Start
              </h2>
              <p className="text-xs text-muted">
                Follow these 5 steps to go live with QR ordering today.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-primary-soft px-3 py-1 text-[11px] font-bold text-primary">
            {GUIDE_FEATURES.length} Features Explained
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {QUICK_START_STEPS.map((item) => (
            <Link
              key={item.step}
              href={item.href}
              className="group flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/60 p-3.5 transition-colors hover:border-primary/40 hover:bg-surface"
            >
              <div className="space-y-1.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-primary text-[11px] font-extrabold text-white tabular-nums">
                  {item.step}
                </span>
                <h3 className="text-xs font-bold leading-snug text-foreground group-hover:text-primary">
                  {item.title}
                </h3>
                <p className="text-[11px] leading-relaxed text-muted">
                  {item.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary">
                <span>{item.cta}</span>
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Search & Category Filter Toolbar */}
      <section className="surface-panel rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-foreground sm:text-base">
              Every Feature Explained
            </h2>
            <p className="text-xs text-muted">
              Tap any card for step-by-step instructions and real-world tips.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search QR, loyalty, combo, GST..."
              className="input-field !h-9 w-full !py-1.5 !pl-8 !text-xs"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {GUIDE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeCategory === cat
                  ? "bg-primary text-white"
                  : "border border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setActiveCategory("All");
                setQuery("");
              }}
              className="inline-flex shrink-0 items-center gap-1 px-2.5 text-xs font-semibold text-primary hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        {filteredFeatures.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 text-center space-y-2">
            <BookOpen className="mx-auto h-6 w-6 text-muted/60" />
            <p className="text-sm font-semibold text-foreground">No matching guides found</p>
            <p className="text-xs text-muted">
              Try searching for Orders, Menu, QR, Loyalty, GST, or Staff.
            </p>
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredFeatures.map((feature) => (
              <article
                key={feature.id}
                className="flex flex-col justify-between gap-3.5 rounded-2xl border border-border bg-background/50 p-4 transition-colors hover:border-primary/35 hover:bg-surface"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <NavIcon name={feature.icon} className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[10px] font-bold text-muted">
                      {feature.category}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-foreground">{feature.title}</h3>
                    <p className="text-xs leading-relaxed text-muted">{feature.summary}</p>
                  </div>

                  <p className="rounded-xl bg-surface px-3 py-2 text-[11px] leading-relaxed text-foreground/85 border border-border/70">
                    <span className="font-bold text-primary">Why it helps: </span>
                    {feature.whyItMatters}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                  <button
                    type="button"
                    onClick={() => setSelectedFeature(feature)}
                    className="btn-secondary !h-8 !px-3 !text-xs"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Read Guide</span>
                  </button>

                  <Link
                    href={feature.href}
                    className="inline-flex h-8 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-bold text-white transition-colors hover:bg-primary-dark"
                  >
                    <span>Open</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Common Questions (FAQs) */}
      <section className="surface-panel rounded-2xl p-4 sm:p-6 space-y-3.5">
        <div>
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Common Questions &amp; Safety Rules
          </h2>
          <p className="text-xs text-muted">
            Quick answers to the most important real-world cafe &amp; hotel questions.
          </p>
        </div>

        <div className="space-y-2.5">
          {GUIDE_FAQS.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-2xl border border-border bg-background/50 px-4 py-3 open:bg-surface open:border-primary/30"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-bold text-foreground sm:text-sm">
                <span>{faq.question}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2.5 border-t border-border/70 pt-2.5 text-xs leading-relaxed text-muted">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Support Footer Card */}
      <section className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-foreground">Need setup help for your outlet?</h3>
          <p className="text-xs text-muted">
            Reach out to SnapTech Digital for onboarding, QR standee design, or custom domain setup.
          </p>
        </div>
        <a
          href="https://snaptech.digital"
          target="_blank"
          rel="noreferrer"
          className="btn-primary !h-9 w-full !px-4 !text-xs sm:w-auto"
        >
          <span>Visit SnapTech Digital</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </section>

      {/* Step-by-Step Feature Detail Modal */}
      <AppModal
        open={Boolean(selectedFeature)}
        title={selectedFeature?.title ?? ""}
        subtitle={selectedFeature?.category}
        onClose={() => setSelectedFeature(null)}
        maxWidth="lg"
      >
        {selectedFeature && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <NavIcon name={selectedFeature.icon} className="h-5 w-5" />
              </span>
              <p className="text-xs leading-relaxed text-muted sm:text-sm">
                {selectedFeature.summary}
              </p>
            </div>

            <div className="rounded-xl border border-primary/20 bg-primary-soft/60 p-3.5 space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                Why it helps your business
              </p>
              <p className="text-xs leading-relaxed text-foreground">
                {selectedFeature.whyItMatters}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                How to use it
              </p>
              <ul className="space-y-2">
                {selectedFeature.steps.map((step) => (
                  <li key={step} className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground/90">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>
                <strong>Pro Tip: </strong>
                {selectedFeature.proTip}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3.5">
              <button
                type="button"
                onClick={() => setSelectedFeature(null)}
                className="btn-secondary !h-9 !px-4 !text-xs"
              >
                Close
              </button>
              <Link
                href={selectedFeature.href}
                onClick={() => setSelectedFeature(null)}
                className="btn-primary !h-9 !px-4 !text-xs"
              >
                <span>Open {selectedFeature.title}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </AppModal>
    </div>
  );
}
