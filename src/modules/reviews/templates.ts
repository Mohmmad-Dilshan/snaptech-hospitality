export interface ReviewTagOption {
  id: string;
  label: string;
  phrase: string;
}

export const REVIEW_TAGS: readonly ReviewTagOption[] = [
  { id: "taste", label: "Great Taste", phrase: "delicious food" },
  { id: "service", label: "Fast Service", phrase: "quick service" },
  { id: "ambience", label: "Nice Ambience", phrase: "lovely ambience" },
  { id: "staff", label: "Friendly Staff", phrase: "warm and polite staff" },
  { id: "value", label: "Value for Money", phrase: "great value for money" },
  { id: "clean", label: "Clean & Hygienic", phrase: "clean and well-maintained place" },
  { id: "drinks", label: "Awesome Drinks", phrase: "refreshing drinks" },
  { id: "fresh", label: "Freshly Made", phrase: "freshly prepared dishes" },
];

export const CONSTRUCTIVE_TAGS: readonly ReviewTagOption[] = [
  { id: "wait", label: "Slow Service", phrase: "waiting time" },
  { id: "temp", label: "Food Temperature", phrase: "serving temperature" },
  { id: "portion", label: "Portion Size", phrase: "portion size" },
  { id: "cleanliness", label: "Cleanliness", phrase: "cleanliness" },
  { id: "pricing", label: "Pricing", phrase: "pricing" },
  { id: "order_mix", label: "Order Accuracy", phrase: "order accuracy" },
];

export function isSafeGoogleReviewUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function joinNaturalList(items: readonly string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0]!;
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}`;
}

function resolveTagPhrases(
  selectedTagIds: readonly string[],
  rating: number,
): string[] {
  const pool = rating >= 4 ? REVIEW_TAGS : CONSTRUCTIVE_TAGS;
  const byId = new Map(pool.map((t) => [t.id, t.phrase]));
  const phrases: string[] = [];
  for (const id of selectedTagIds) {
    const phrase = byId.get(id);
    if (phrase) phrases.push(phrase);
  }
  return phrases;
}

export function buildReviewDraft(input: {
  venueName: string;
  rating: number;
  selectedTagIds: readonly string[];
  customNote?: string;
  variant?: number;
}): string {
  const venue = input.venueName.trim() || "this place";
  const safeRating = Math.min(5, Math.max(1, Math.round(input.rating || 5)));
  const variantIdx = Math.abs(Math.floor(input.variant ?? 0)) % 3;
  const phrases = resolveTagPhrases(input.selectedTagIds, safeRating);
  const highlightList = joinNaturalList(phrases);
  const note = input.customNote?.trim().replace(/\.$/, "") ?? "";
  const noteSentence = note ? ` ${note}.` : "";

  if (safeRating >= 4) {
    const detail = highlightList || "good food and a welcoming vibe";
    const positiveTemplates = [
      `Had a wonderful experience at ${venue}! Really enjoyed the ${detail}.${noteSentence} Definitely worth a visit.`,
      `Loved my visit to ${venue}. Standout highlights were the ${detail}.${noteSentence} Will gladly come back again!`,
      `${venue} exceeded expectations — ${detail} made the meal truly enjoyable.${noteSentence} Highly recommended.`,
    ];
    return positiveTemplates[variantIdx]!;
  }

  const area = highlightList || "a few areas during my visit";
  const constructiveTemplates = [
    `Visited ${venue} recently. Hope the team can improve on ${area}.${noteSentence} Sharing honest feedback to help them do better.`,
    `My experience at ${venue} could have been better regarding ${area}.${noteSentence} Looking forward to seeing improvements next time.`,
    `Leaving feedback for ${venue}: there is room to improve on ${area}.${noteSentence} Appreciate the team looking into it.`,
  ];
  return constructiveTemplates[variantIdx]!;
}

export const GOOGLE_REVIEW_COMMENT_PREFIX = "[Google Review] ";

export function formatGoogleReviewComment(text: string): string {
  const clean = text.replaceAll(/\s+/g, " ").trim();
  const maxBody = 500 - GOOGLE_REVIEW_COMMENT_PREFIX.length;
  return `${GOOGLE_REVIEW_COMMENT_PREFIX}${clean.slice(0, maxBody)}`;
}

export function parseFeedbackSource(comment: string | null | undefined): {
  source: "google" | "order";
  text: string;
} {
  const raw = comment?.trim() ?? "";
  if (raw.startsWith(GOOGLE_REVIEW_COMMENT_PREFIX)) {
    return {
      source: "google",
      text: raw.slice(GOOGLE_REVIEW_COMMENT_PREFIX.length).trim(),
    };
  }
  return { source: "order", text: raw };
}
