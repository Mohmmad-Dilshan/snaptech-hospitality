import type { NavIconKey } from "@/components/shared/nav-icon";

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

export const QUICK_START_STEPS: readonly GuideQuickStep[] = [
  {
    step: 1,
    title: "Add Logo & Venue Info",
    description: "Set your cafe/hotel name, logo, GSTIN, city, and optional Razorpay keys.",
    href: "/dashboard/settings",
    cta: "Open Settings",
  },
  {
    step: 2,
    title: "Build Your Menu & Combos",
    description: "Create categories, upload dish photos with % OFF pricing, combos & banner.",
    href: "/dashboard/menu",
    cta: "Open Menu Builder",
  },
  {
    step: 3,
    title: "Generate & Print QR Codes",
    description: "Create Table, Room, or Main Menu QR standees — download PNG or print A4 sheets.",
    href: "/dashboard/qr",
    cta: "Open QR Codes",
  },
  {
    step: 4,
    title: "Run Live Orders & Sound Alerts",
    description: "Keep Live Orders open at your counter for the 5-second ring alert & KOT printing.",
    href: "/dashboard/orders",
    cta: "Open Live Orders",
  },
  {
    step: 5,
    title: "Enable Loyalty & Bio Protection",
    description: "Keep your Instagram bio menu safe (View Only / Takeaway) and turn on free rewards.",
    href: "/dashboard/crm",
    cta: "Open Customers",
  },
];

export const GUIDE_FEATURES: readonly GuideFeatureItem[] = [
  {
    id: "overview",
    title: "Overview Dashboard",
    href: "/dashboard",
    icon: "home",
    category: "Operations",
    summary: "One-glance daily snapshot of orders, revenue, active tables, and quick actions.",
    whyItMatters:
      "Lets owners instantly see how today is going without opening spreadsheets or asking staff.",
    steps: [
      "Check live order counts, pending queue, and today's sales summary.",
      "Use quick links to jump straight into Live Orders, Menu Builder, or QR Codes.",
      "Watch your trial/subscription status banner so service never stops unexpectedly.",
    ],
    proTip: "Install the Business App (PWA) from the sidebar to launch Overview from your home screen like a native app.",
  },
  {
    id: "orders",
    title: "Live Orders & Alerts",
    href: "/dashboard/orders",
    icon: "orders",
    category: "Operations",
    summary: "Real-time order queue with 5-second ring alert, 1-tap status progression, KOT print & payment pills.",
    whyItMatters:
      "Replaces shouting orders or missed paper slips — staff handle more tables faster with zero confusion.",
    steps: [
      "When a customer orders via QR, your counter rings automatically for 5 seconds.",
      "Tap Accept Order → Start Preparing → Mark Ready → Mark Served → Complete Order.",
      "Mark payment cleanly using Cash, UPI, or Card pills, and tap Print KOT for thermal printers.",
    ],
    proTip: "Instagram bio / Main Menu takeaway orders show a distinct amber TAKEAWAY badge so kitchen staff never confuse them with seated table orders.",
  },
  {
    id: "kitchen",
    title: "Kitchen Display (KDS)",
    href: "/dashboard/kitchen",
    icon: "kitchen",
    category: "Operations",
    summary: "Focused kitchen screen built for chefs to track preparing and ready items without distractions.",
    whyItMatters:
      "Cuts kitchen mistakes and preparation delays during rush hours while keeping the counter team synced.",
    steps: [
      "Mount a tablet or laptop on the kitchen pass open to Kitchen Display.",
      "Chefs see incoming confirmed orders with item quantities and customer notes (e.g. Less spicy).",
      "Tap items ready so waiters know immediately which table or room to serve.",
    ],
    proTip: "Pair a cheap Android tablet with the PWA Install button so the screen stays clean and dedicated to the kitchen.",
  },
  {
    id: "tables",
    title: "Tables & Dining Spaces",
    href: "/dashboard/tables",
    icon: "tables",
    category: "Operations",
    summary: "Manage dining tables, seating capacity, and table availability across your floor.",
    whyItMatters:
      "Keeps table labels organized and connects directly to table-specific QR codes and live order tracking.",
    steps: [
      "Add all your tables (e.g. Table 01, Rooftop 2, Garden 4) with guest capacity.",
      "Generate a matching QR code for each table from QR Codes.",
      "Update table names or disable inactive tables anytime without breaking past orders.",
    ],
    proTip: "Use clear short labels like 'T1' or 'Patio 2' — they print neatly on thermal KOT slips and mobile order tickets.",
  },
  {
    id: "menu",
    title: "Menu Builder & Offers",
    href: "/dashboard/menu",
    icon: "menu",
    category: "Catalog",
    summary: "Add dishes via fast popups, upload photos, set cut-price % OFF, manage categories, combos & banners.",
    whyItMatters:
      "Changes reflect instantly on every customer QR menu — zero reprinting costs whenever prices or specials change.",
    steps: [
      "Menu Items tab: tap Add New Dish to upload a photo, set price, optional cut-price (auto % OFF badge), GST, and prep time.",
      "Combos tab: bundle multiple dishes (e.g. Burger + Fries + Coke) with auto-calculated MRP and discount.",
      "Categories tab: add/edit/delete sections in clean popups, reorder with arrows, or hide seasonal sections from QR.",
      "Banner & Socials tab: set your cover photo, promo announcement strip, and colored social icons (Instagram, WhatsApp, Google Maps, Facebook).",
    ],
    proTip: "Use the bulk All Available / All Sold out buttons when an ingredient finishes suddenly — no need to delete dishes.",
  },
  {
    id: "qr",
    title: "QR Codes & Standees",
    href: "/dashboard/qr",
    icon: "qr",
    category: "Catalog",
    summary: "Branded designer QR standees for Tables, Hotel Rooms, Reception, and Main Menu links.",
    whyItMatters:
      "Every QR knows the exact table or room — customers order in 2 taps without downloading any app.",
    steps: [
      "Choose QR type: Table, Room, Reception, or Main Menu (great for Instagram bio or Google profile).",
      "Download crisp branded PNG standees for acrylic stands or print ready-to-cut sheets.",
      "Regenerate or deactivate any damaged or misused QR code from the same page.",
    ],
    proTip: "Put your Main Menu link in your Instagram bio and Google Business profile — it automatically defaults to View Only so outsiders cannot place fake dine-in orders.",
  },
  {
    id: "billing",
    title: "Billing & GST Invoices",
    href: "/dashboard/billing",
    icon: "billing",
    category: "Management",
    summary: "View itemized bills, GST tax breakdowns, paid vs unpaid status, and printable receipts.",
    whyItMatters:
      "Separates payment status from order status so you never miss unpaid tables or mess up daily GST totals.",
    steps: [
      "Filter bills by payment status to quickly spot open unpaid orders before guests leave.",
      "Review automatic subtotal, GST calculation (using paise-accurate math), and final total.",
      "Collect via Cash, UPI, or Card and mark paid cleanly in one tap.",
    ],
    proTip: "Set your GSTIN inside Settings so tax details stay accurate across every generated bill.",
  },
  {
    id: "analytics",
    title: "Reports & Analytics",
    href: "/dashboard/analytics",
    icon: "analytics",
    category: "Management",
    summary: "Track revenue trends, average order value, best-selling dishes, and export clean reports.",
    whyItMatters:
      "Shows which dishes actually make money and which hours are busiest so you staff and stock smarter.",
    steps: [
      "Switch date ranges to compare daily, weekly, or monthly sales performance.",
      "Spot top-selling dishes and consider turning popular pairings into Combo Offers.",
      "Export menu/sales data to CSV anytime for your accountant or review meetings.",
    ],
    proTip: "Pair your top seller with a high-margin drink inside Combos to raise average bill value by 20–30%.",
  },
  {
    id: "crm",
    title: "Customers, Loyalty & Bio Link",
    href: "/dashboard/crm",
    icon: "crm",
    category: "Growth & CRM",
    summary: "Repeat guest directory, star ratings, loyalty reward milestones, and Instagram bio ordering rules.",
    whyItMatters:
      "Turns one-time walk-ins into regulars with free rewards while protecting your cafe from fake remote orders.",
    steps: [
      "Main Menu / Bio Mode: keep View Only (safe default) or switch to Allow Takeaway (requires Name + 10-digit Phone).",
      "Loyalty Rewards: switch ON, set Target Orders (e.g. 50) and Reward Label (e.g. 1 Free Coffee).",
      "When a guest hits the milestone, tap Mark Redeemed → Confirm Given to prevent double-claims and start their next cycle.",
      "Phone formats like +91 98765 43210 and 9876543210 merge automatically into one accurate guest profile.",
    ],
    proTip: "Check Recent Guest Ratings regularly — a quick reply or free treat for an unhappy customer protects your Google reviews.",
  },
  {
    id: "inventory",
    title: "Inventory & Stock",
    href: "/dashboard/inventory",
    icon: "inventory",
    category: "Management",
    summary: "Track key ingredients, stock adjustments, and low-stock alerts in one place.",
    whyItMatters:
      "Prevents sudden mid-service stockouts (milk, coffee beans, buns, cheese) that cost you orders.",
    steps: [
      "Add your critical raw materials and set minimum reorder thresholds.",
      "Record purchases, usage, or wastage adjustments cleanly with full ledger history.",
      "Check low-stock warnings each morning before opening.",
    ],
    proTip: "Whenever a finished item can't be restored immediately, mark it Sold out in Menu Builder so customers can't order it.",
  },
  {
    id: "staff",
    title: "Staff & Role Permissions",
    href: "/dashboard/staff",
    icon: "staff",
    category: "Management",
    summary: "Invite waiters, chefs, cashiers, and managers with role-scoped access.",
    whyItMatters:
      "Your team gets only the screens they need — chefs see kitchen orders while owners keep full control of pricing & settings.",
    steps: [
      "Send an invite with the staff member's email and choose their role (Owner, Admin, Manager, Cashier, Waiter, Kitchen).",
      "Staff sign up with the exact invited email to auto-join your venue securely.",
      "Deactivate access in 1 click if a staff member leaves.",
    ],
    proTip: "Only Owner/Admin/Manager/Cashier can redeem Loyalty rewards — keeping freebies safe from misuse.",
  },
  {
    id: "hotel",
    title: "Hotel Rooms & Service",
    href: "/dashboard/hotel",
    icon: "hotel",
    category: "Operations",
    summary: "Manage hotel rooms, room-service QR ordering, and housekeeping/guest requests.",
    whyItMatters:
      "Replaces dusty printed room-service folders — guests scan once to order food, request towels, water, or housekeeping.",
    steps: [
      "Add rooms (e.g. 101, 102, Suite A) and generate room-specific QR codes.",
      "Incoming room requests move smoothly from Submitted → In Progress → Completed.",
      "Room food orders clearly display the Room # on Live Orders and KOT slips.",
    ],
    proTip: "Guests also have quick Call Waiter, Request Bill, and Water alert buttons built right into QR menus.",
  },
  {
    id: "subscription",
    title: "Subscription & Trial",
    href: "/dashboard/subscription",
    icon: "subscription",
    category: "Account",
    summary: "Track your live trial countdown, all-features-included billing cycles (1M/3M/6M/1Y) & savings.",
    whyItMatters:
      "Every plan unlocks the full platform with zero hidden feature gates — save more with 3M, 6M, or 1Y bundles.",
    steps: [
      "View your exact remaining days and renewal date with the live countdown bar.",
      "Compare 1 Month, 3 Months, 6 Months, and 1 Year bundle pricing side by side.",
      "Contact SnapTech Digital to activate or extend your preferred bundle cleanly.",
    ],
    proTip: "Use 3 Months or Annual bundles to lock in the lowest effective monthly rate for your outlet.",
  },
  {
    id: "settings",
    title: "Business Settings & Payments",
    href: "/dashboard/settings",
    icon: "settings",
    category: "Account",
    summary: "Configure venue logo, contact details, GSTIN, social links, and optional client-owned Razorpay keys.",
    whyItMatters:
      "Your brand stays front and center — and if you enable online payments later, money goes directly to YOUR own Razorpay account.",
    steps: [
      "Keep your venue name, city, phone, and logo up to date so QR menus and bills look sharp.",
      "Add Instagram, WhatsApp, Maps & Facebook URLs for one-tap customer engagement.",
      "Leave online payments OFF to collect Cash/UPI/Card at the counter — or connect your own Razorpay keys anytime.",
    ],
    proTip: "All payments settled via your own Razorpay credentials bypass middlemen completely.",
  },
];

export const GUIDE_FAQS: readonly GuideFaqItem[] = [
  {
    question: "If I put my Main Menu link in Instagram Bio, can outsiders place fake orders from home?",
    answer:
      "No. Main Menu links default to View Only mode — customers can browse dishes, photos, combos, and prices, but Add/Cart/Checkout are blocked both in the UI and on the server. If you want pickup orders from Instagram, switch to Allow Takeaway in Customers → Bio Link settings; it forces Name + 10-digit Phone and tags tickets as TAKEAWAY.",
  },
  {
    question: "What happens if a customer places a second order 2 minutes after their first?",
    answer:
      "Both orders stay tracked together! Customers see chronological tabs (Order #2 Latest, Order #1) with a live Combined Total card (excluding cancelled orders) and automatic 12-second status updates.",
  },
  {
    question: "How does the 50 Orders → 1 Free Coffee loyalty reward work?",
    answer:
      "Turn it ON in Customers, choose your target count and reward text. Customers enter their 10-digit mobile number on the QR menu to see their live progress bar (cancelled orders are excluded). Once unlocked, tap Mark Redeemed → Confirm Given in Customers to prevent double-claims and roll them cleanly to the next milestone.",
  },
  {
    question: "Do I have to turn ON online payments (Razorpay)?",
    answer:
      "No. Online payments are OFF by default so you can accept Cash, counter UPI, or Card immediately. Whenever you want online checkout, add your own Razorpay keys in Settings so funds go straight to your bank account.",
  },
  {
    question: "Will my counter hear a sound when a new QR order arrives?",
    answer:
      "Yes! Keeping Live Orders open plays a clear 5-second ring alert automatically whenever a new pending order comes in — tap once anywhere on the page after opening to satisfy browser audio permission.",
  },
  {
    question: "Can I install this as an app on my mobile phone or billing PC?",
    answer:
      "Yes! Tap the Install Business App button in the sidebar on Chrome/Edge (or Share → Add to Home Screen on iPhone/iPad Safari). Customers never need to install anything — QR menus open directly in the browser.",
  },
  {
    question: "How do Combo Offers & % OFF cut prices work?",
    answer:
      "Go to Menu Builder → Combos → New Combo Offer. Pick existing dishes to auto-calculate their combined MRP, then enter your lower combo price — SnapTech automatically displays the cut-price, % OFF chip, and COMBO badge live on your QR menu.",
  },
  {
    question: "Are all features included during the free trial?",
    answer:
      "Yes! Every plan includes the full SnapTech Hospitality platform — QR Menu, Live Orders, KDS, Combos, Loyalty, CRM, Inventory, Staff Roles, Billing & GST, and Hotel Rooms.",
  },
];
