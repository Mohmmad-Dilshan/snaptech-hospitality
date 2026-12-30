export type StandeeThemeId = "midnight" | "apple" | "royal" | "bistro";
export type QrCardStyle = "plain" | StandeeThemeId;

export interface StandeeTheme {
  id: StandeeThemeId;
  name: string;
  vibe: string;
  isDark: boolean;
  swatchHex: string;
  swatchAccentHex: string;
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

type ThemeTuple = readonly [
  StandeeThemeId, string, string, boolean,
  string, string, string, string, string, string, string,
  string, string, string, string, string, string, string,
  string, string, string, string, string, string, string,
  string, string, string,
];

function fromTuple(t: ThemeTuple): StandeeTheme {
  return {
    id: t[0], name: t[1], vibe: t[2], isDark: t[3],
    swatchHex: t[4], swatchAccentHex: t[5], outerBg: t[6],
    cardBgStart: t[7], cardBgEnd: t[8], cardBorder: t[9], innerBorder: t[10],
    headerStart: t[11], headerEnd: t[12], headerText: t[13], brandText: t[14],
    accent: t[15], accentSoft: t[16], accentBorder: t[17], pillText: t[18],
    bracket: t[19], labelText: t[20], subText: t[21],
    stepBg: t[22], stepText: t[23], stepNumBg: t[24], stepNumText: t[25],
    footerText: t[26], divider: t[27],
  };
}

export const DEFAULT_STANDEE_THEME: StandeeThemeId = "apple";

export const STANDEE_THEMES: readonly StandeeTheme[] = (
  [
    ["midnight", "Midnight", "Modern Cafe / Lounge", true, "#0b1526", "#0071e3", "#e8edf5", "#0d1b33", "#08101f", "#1e3a66", "rgba(125, 211, 252, 0.22)", "#0071e3", "#00a2ff", "#ffffff", "#ffffff", "#3898ff", "rgba(0, 113, 227, 0.24)", "rgba(125, 211, 252, 0.45)", "#bae6fd", "#3898ff", "#ffffff", "#7dd3fc", "rgba(255, 255, 255, 0.08)", "#cbd5e1", "#0071e3", "#ffffff", "#7e95b5", "rgba(255, 255, 255, 0.12)"],
    ["apple", "Apple Blue", "Minimal & Crisp", false, "#0071e3", "#eef5ff", "#eef1f6", "#ffffff", "#f7f9fc", "#dce5f2", "rgba(0, 113, 227, 0.14)", "#005ec4", "#0099ff", "#ffffff", "#ffffff", "#0071e3", "#eef5ff", "#bfd8fb", "#0071e3", "#0071e3", "#1d1d1f", "#0071e3", "#eef5ff", "#334155", "#0071e3", "#ffffff", "#86868b", "#e5e5ea"],
    ["royal", "Royal Gold", "Fine Dining / Hotel", true, "#161412", "#d4af37", "#ece8df", "#1a1714", "#0f0e0c", "#c9a342", "rgba(212, 175, 55, 0.42)", "#b88f2d", "#e3c567", "#161412", "#f7e7b4", "#d4af37", "rgba(212, 175, 55, 0.16)", "rgba(212, 175, 55, 0.55)", "#f3dc98", "#d4af37", "#faf4e1", "#e3c567", "rgba(212, 175, 55, 0.1)", "#e5d7b0", "#d4af37", "#161412", "#9f9478", "rgba(212, 175, 55, 0.25)"],
    ["bistro", "Sunset", "Bakery / Pizza / Bistro", false, "#c2410c", "#fff7ed", "#f5efe6", "#fffdf9", "#fff6eb", "#f0d4b3", "rgba(234, 88, 12, 0.18)", "#b45309", "#ea580c", "#ffffff", "#ffffff", "#c2410c", "#ffedd5", "#fdba74", "#c2410c", "#ea580c", "#291d14", "#c2410c", "#ffedd5", "#5a3d27", "#ea580c", "#ffffff", "#9a7e68", "#f0dec8"],
  ] as const
).map(fromTuple);

const THEME_MAP = new Map<StandeeThemeId, StandeeTheme>(
  STANDEE_THEMES.map((t) => [t.id, t]),
);

export function isStandeeThemeId(value: string | null | undefined): value is StandeeThemeId {
  return value === "midnight" || value === "apple" || value === "royal" || value === "bistro";
}

export function isQrCardStyle(value: string | null | undefined): value is QrCardStyle {
  return value === "plain" || isStandeeThemeId(value);
}

export function getStandeeTheme(id?: StandeeThemeId | null): StandeeTheme {
  return (id && THEME_MAP.get(id)) || STANDEE_THEMES[1];
}
