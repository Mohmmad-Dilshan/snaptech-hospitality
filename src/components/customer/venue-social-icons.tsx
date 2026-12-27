import { MapPin, MessageCircle } from "lucide-react";
import {
  resolveVenueSocialLinks,
  type ResolvedSocialLink,
  type VenueSocialLinks,
} from "@/lib/social/links";

const TONE_MAP = {
  instagram: "hover:border-pink-300 hover:bg-pink-50 hover:text-pink-600",
  whatsapp: "hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-600",
  maps: "hover:border-sky-300 hover:bg-sky-50 hover:text-sky-600",
  facebook: "hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600",
} as const;

function SocialIconGlyph({
  kind,
  className,
}: Readonly<{
  kind: ResolvedSocialLink["key"];
  className: string;
}>) {
  if (kind === "whatsapp") return <MessageCircle className={className} />;
  if (kind === "maps") return <MapPin className={className} />;
  if (kind === "instagram") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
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
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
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

  const boxClass = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <div className="flex items-center gap-1.5" aria-label="Venue social links">
      {items.map((item) => (
        <a
          key={item.key}
          href={item.href}
          target="_blank"
          rel="noreferrer"
          title={item.label}
          aria-label={item.label}
          className={`inline-flex ${boxClass} shrink-0 items-center justify-center rounded-full border border-border bg-surface text-foreground/75 shadow-2xs transition-colors ${TONE_MAP[item.key]}`}
        >
          <SocialIconGlyph kind={item.key} className={iconClass} />
        </a>
      ))}
    </div>
  );
}
