import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: {
    default: "SnapTech Business OS",
    template: "%s | SnapTech Business OS",
  },
  robots: { index: false, follow: false },
  manifest: "/manifest-business.json",
  appleWebApp: {
    capable: true,
    title: "SnapTech OS",
    statusBarStyle: "default",
  },
  icons: {
    apple: "/icons/business-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0066ff",
};

export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
