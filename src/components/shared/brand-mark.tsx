export function BrandMark({
  variant = "default",
  size = "md",
}: {
  variant?: "default" | "light" | "admin";
  size?: "sm" | "md" | "lg";
}) {
  const boxSize =
    size === "sm" ? "h-7 w-7 rounded-lg" : size === "lg" ? "h-10 w-10 rounded-xl" : "h-8 w-8 rounded-lg";
  const svgSize = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-5 w-5" : "h-[18px] w-[18px]";

  const tone =
    variant === "admin"
      ? "bg-amber-400 text-[#111315]"
      : variant === "light"
        ? "bg-white text-primary"
        : "bg-primary text-white";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center shadow-xs ${boxSize} ${tone}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={svgSize}
      >
        <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
        <path d="M13.5 16.75h6.5" />
        <path d="M16.75 13.5v6.5" />
      </svg>
    </span>
  );
}
