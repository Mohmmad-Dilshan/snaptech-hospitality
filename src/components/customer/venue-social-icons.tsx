import { MapPin, MessageCircle } from "lucide-react";
import {
  resolveVenueSocialLinks,
  type ResolvedSocialLink,
  type VenueSocialLinks,
} from "@/lib/social/links";

const BRAND_STYLE_MAP = {
  instagram:
    "bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white border-transparent",
  whatsapp: "bg-[#25D366] text-white border-transparent",
  maps: "bg-[#EA4335] text-white border-transparent",
  facebook: "bg-[#1877F2] text-white border-transparent",
} as const;

function SocialIconGlyph({
  kind,
  className,
}: Readonly<{
  kind: ResolvedSocialLink["key"];
  className: string;
}>) {
  if (kind === "whatsapp") return <MessageCircle className={className} strokeWidth={2.2} />;
  if (kind === "maps") return <MapPin className={className} strokeWidth={2.3} />;
  if (kind === "instagram") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
    </svg>
  );
}

export function VenueSocialIcons({
  links,
  size = "md",
}: Readonly<{
  links: VenueSocialLinks;
  size?: "sm" | "md";
}>) {
  const items = resolveVenueSocialLinks(links);
  if (items.length === 0) return null;

  const boxClass = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const iconClass = size === "sm" ? "h-4 w-4" : "h-4.5 w-4.5";

  return (
    <div className="flex items-center gap-2" aria-label="Venue social links">
      {items.map((item) => (
        <a
          key={item.key}
          href={item.href}
          target="_blank"
          rel="noreferrer"
          title={item.label}
          aria-label={item.label}
          className={`inline-flex ${boxClass} shrink-0 items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-105 active:scale-95 ${BRAND_STYLE_MAP[item.key]}`}
        >
          <SocialIconGlyph kind={item.key} className={iconClass} />
        </a>
      ))}
    </div>
  );
}
