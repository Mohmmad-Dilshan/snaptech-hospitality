export type StandeeThemeId = "midnight" | "apple" | "royal" | "bistro";

export interface StandeeTheme {
  id: StandeeThemeId;
  name: string;
  vibe: string;
  isDark: boolean;
  swatchHex: string;
  swatchAccentHex: string;
  // Canvas / Print palette
  outerBg: string;
  cardBgStart: string;
  cardBgEnd: string;
  cardBorder: string;
  innerBorder: string;
  headerStart: string;
  headerEnd: string;
  headerText: string;
  brandText: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  pillText: string;
  bracket: string;
  labelText: string;
  subText: string;
  stepBg: string;
  stepText: string;
  stepNumBg: string;
  stepNumText: string;
  footerText: string;
  divider: string;
}

export const DEFAULT_STANDEE_THEME: StandeeThemeId = "midnight";

export const STANDEE_THEMES: readonly StandeeTheme[] = [
  {
    id: "midnight",
    name: "Midnight",
    vibe: "Modern Cafe / Lounge",
    isDark: true,
    swatchHex: "#0b1526",
    swatchAccentHex: "#0071e3",
    outerBg: "#e8edf5",
    cardBgStart: "#0d1b33",
    cardBgEnd: "#08101f",
    cardBorder: "#1e3a66",
    innerBorder: "rgba(125, 211, 252, 0.22)",
    headerStart: "#0071e3",
    headerEnd: "#00a2ff",
    headerText: "#ffffff",
    brandText: "#ffffff",
    accent: "#3898ff",
    accentSoft: "rgba(0, 113, 227, 0.24)",
    accentBorder: "rgba(125, 211, 252, 0.45)",
    pillText: "#bae6fd",
    bracket: "#3898ff",
    labelText: "#ffffff",
    subText: "#7dd3fc",
    stepBg: "rgba(255, 255, 255, 0.08)",
    stepText: "#cbd5e1",
    stepNumBg: "#0071e3",
    stepNumText: "#ffffff",
    footerText: "#7e95b5",
    divider: "rgba(255, 255, 255, 0.12)",
  },
  {
    id: "apple",
    name: "Apple Blue",
    vibe: "Minimal & Crisp",
    isDark: false,
    swatchHex: "#0071e3",
    swatchAccentHex: "#eef5ff",
    outerBg: "#eef1f6",
    cardBgStart: "#ffffff",
    cardBgEnd: "#f7f9fc",
    cardBorder: "#dce5f2",
    innerBorder: "rgba(0, 113, 227, 0.14)",
    headerStart: "#005ec4",
    headerEnd: "#0099ff",
    headerText: "#ffffff",
    brandText: "#ffffff",
    accent: "#0071e3",
    accentSoft: "#eef5ff",
    accentBorder: "#bfd8fb",
    pillText: "#0071e3",
    bracket: "#0071e3",
    labelText: "#1d1d1f",
    subText: "#0071e3",
    stepBg: "#eef5ff",
    stepText: "#334155",
    stepNumBg: "#0071e3",
    stepNumText: "#ffffff",
    footerText: "#86868b",
    divider: "#e5e5ea",
  },
  {
    id: "royal",
    name: "Royal Gold",
    vibe: "Fine Dining / Hotel",
    isDark: true,
    swatchHex: "#161412",
    swatchAccentHex: "#d4af37",
    outerBg: "#ece8df",
    cardBgStart: "#1a1714",
    cardBgEnd: "#0f0e0c",
    cardBorder: "#c9a342",
    innerBorder: "rgba(212, 175, 55, 0.42)",
    headerStart: "#b88f2d",
    headerEnd: "#e3c567",
    headerText: "#161412",
    brandText: "#f7e7b4",
    accent: "#d4af37",
    accentSoft: "rgba(212, 175, 55, 0.16)",
    accentBorder: "rgba(212, 175, 55, 0.55)",
    pillText: "#f3dc98",
    bracket: "#d4af37",
    labelText: "#faf4e1",
    subText: "#e3c567",
    stepBg: "rgba(212, 175, 55, 0.1)",
    stepText: "#e5d7b0",
    stepNumBg: "#d4af37",
    stepNumText: "#161412",
    footerText: "#9f9478",
    divider: "rgba(212, 175, 55, 0.25)",
  },
  {
    id: "bistro",
    name: "Sunset",
    vibe: "Bakery / Pizza / Bistro",
    isDark: false,
    swatchHex: "#c2410c",
    swatchAccentHex: "#fff7ed",
    outerBg: "#f5efe6",
    cardBgStart: "#fffdf9",
    cardBgEnd: "#fff6eb",
    cardBorder: "#f0d4b3",
    innerBorder: "rgba(234, 88, 12, 0.18)",
    headerStart: "#b45309",
    headerEnd: "#ea580c",
    headerText: "#ffffff",
    brandText: "#ffffff",
    accent: "#c2410c",
    accentSoft: "#ffedd5",
    accentBorder: "#fdba74",
    pillText: "#c2410c",
    bracket: "#ea580c",
    labelText: "#291d14",
    subText: "#c2410c",
    stepBg: "#ffedd5",
    stepText: "#5a3d27",
    stepNumBg: "#ea580c",
    stepNumText: "#ffffff",
    footerText: "#9a7e68",
    divider: "#f0dec8",
  },
] as const;

const THEME_MAP = new Map<StandeeThemeId, StandeeTheme>(
  STANDEE_THEMES.map((t) => [t.id, t]),
);

export function isStandeeThemeId(value: string | null | undefined): value is StandeeThemeId {
  return value === "midnight" || value === "apple" || value === "royal" || value === "bistro";
}

export function getStandeeTheme(id?: StandeeThemeId | null): StandeeTheme {
  if (id && THEME_MAP.has(id)) {
    return THEME_MAP.get(id)!;
  }
  return STANDEE_THEMES[0];
}
