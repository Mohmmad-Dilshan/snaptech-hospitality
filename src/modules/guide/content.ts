import type { NavIconKey } from "@/components/shared/nav-icon";
import guideData from "@/modules/guide/content.json";

export type GuideCategory =
  | "All"
  | "Operations"
  | "Catalog"
  | "Growth & CRM"
  | "Management"
  | "Account";

export interface GuideFeatureItem {
  id: string;
  title: string;
  href: string;
  icon: NavIconKey;
  category: Exclude<GuideCategory, "All">;
  summary: string;
  whyItMatters: string;
  steps: readonly string[];
  proTip: string;
}

export interface GuideQuickStep {
  step: number;
  title: string;
  description: string;
  href: string;
  cta: string;
}

export interface GuideFaqItem {
  question: string;
  answer: string;
}

export const GUIDE_CATEGORIES: readonly GuideCategory[] = [
  "All",
  "Operations",
  "Catalog",
  "Growth & CRM",
  "Management",
  "Account",
];

export const QUICK_START_STEPS = guideData.quickStartSteps as readonly GuideQuickStep[];
export const GUIDE_FEATURES = guideData.features as readonly GuideFeatureItem[];
export const GUIDE_FAQS = guideData.faqs as readonly GuideFaqItem[];
