import { useId } from "react";

export type BrandVariant = "default" | "light" | "admin";
export type BrandSize = "sm" | "md" | "lg";

/**
 * Compact square viewfinder icon mark for favicons and tight slots.
 */
export function BrandMark({
  variant = "default",
  size = "md",
}: Readonly<{
  variant?: BrandVariant;
  size?: BrandSize;
}>) {
  const gradId = useId();
  let boxSize = "h-8 w-8 rounded-lg";
  let svgSize = "h-5 w-5";
  if (size === "sm") {
    boxSize = "h-7 w-7 rounded-lg";
    svgSize = "h-[18px] w-[18px]";
  } else if (size === "lg") {
    boxSize = "h-10 w-10 rounded-xl";
    svgSize = "h-6 w-6";
  }

  const isDarkSurface = variant === "admin" || variant === "light";
  const boxTone = isDarkSurface
    ? "bg-white/10 ring-1 ring-white/15"
    : "bg-white ring-1 ring-border shadow-xs";
  const letterColor = isDarkSurface ? "#FFFFFF" : "#021E4A";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${boxSize} ${boxTone}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" fill="none" className={svgSize}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0099FF" />
            <stop offset="100%" stopColor="#0066FF" />
          </linearGradient>
        </defs>
        <path
          d="M5 13V7a2 2 0 0 1 2-2h6"
          stroke={`url(#${gradId})`}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M27 19v6a2 2 0 0 1-2 2h-6"
          stroke={`url(#${gradId})`}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="16"
          y="21.5"
          textAnchor="middle"
          fill={letterColor}
          fontFamily="var(--font-jakarta), ui-sans-serif, system-ui, sans-serif"
          fontSize="16"
          fontWeight="800"
        >
          S
        </text>
      </svg>
    </span>
  );
}

/**
 * Official Snaptech bracket wordmark matching snaptech.digital.
 * Uses deep navy (#021E4A) on light surfaces and white on dark surfaces,
 * paired with electric blue gradient (#0099FF -> #0066FF) brackets and "tech".
 */
export function BrandLogo({
  variant = "default",
  size = "md",
}: Readonly<{
  variant?: BrandVariant;
  size?: BrandSize;
}>) {
  const gradId = useId();
  const isDarkSurface = variant === "admin" || variant === "light";
  const snapColor = isDarkSurface ? "text-white" : "text-[#021E4A]";

  let textSize = "text-[20px] px-3 py-1.5";
  let topBracket = "h-4 w-6";
  if (size === "sm") {
    textSize = "text-[17px] px-2.5 py-1";
    topBracket = "h-3.5 w-5";
  } else if (size === "lg") {
    textSize = "text-[25px] px-3.5 py-2";
    topBracket = "h-5 w-7";
  }

  return (
    <span className={`relative inline-flex w-fit shrink-0 items-center select-none ${textSize}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 28 20"
        fill="none"
        className={`pointer-events-none absolute left-0 top-0 ${topBracket}`}
      >
        <defs>
          <linearGradient id={`${gradId}-tl`} x1="0" y1="20" x2="28" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0099FF" />
            <stop offset="100%" stopColor="#0066FF" />
          </linearGradient>
        </defs>
        <path
          d="M2.5 17.5V4a1.5 1.5 0 0 1 1.5-1.5h21.5"
          stroke={`url(#${gradId}-tl)`}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 28 20"
        fill="none"
        className={`pointer-events-none absolute bottom-0 right-0 ${topBracket}`}
      >
        <defs>
          <linearGradient id={`${gradId}-br`} x1="28" y1="0" x2="0" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0099FF" />
            <stop offset="100%" stopColor="#0066FF" />
          </linearGradient>
        </defs>
        <path
          d="M25.5 2.5V16a1.5 1.5 0 0 1-1.5 1.5H2.5"
          stroke={`url(#${gradId}-br)`}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-extrabold leading-none tracking-[-0.03em]">
        <span className={snapColor}>Snap</span>
        <span className="bg-gradient-to-r from-[#0066FF] to-[#0099FF] bg-clip-text text-transparent">
          tech
        </span>
      </span>
    </span>
  );
}
