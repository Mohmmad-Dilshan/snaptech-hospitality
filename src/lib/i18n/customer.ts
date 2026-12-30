export type CustomerLang = "en" | "hi";

type Pair = readonly [en: string, hi: string];

const LABELS = {
  liveMenu: ["Live Menu", "लाइव मेनू"],
  noLoginNeeded: ["No login needed", "लॉगिन की ज़रूरत नहीं"],
  callWaiter: ["Call Waiter", "वेटर बुलाएं"],
  requestBill: ["Request Bill", "बिल मंगाएं"],
  water: ["Water", "पानी"],
  sending: ["Sending...", "भेजा जा रहा है..."],
  activeOrderPlaced: ["Active order placed", "आपका ऑर्डर चालू है"],
  trackOrder: ["Track Order", "ऑर्डर ट्रैक करें"],
  specialsTitle: ["Today's Specials & Offers", "आज के ख़ास और ऑफ़र"],
  searchPlaceholder: ["Search dishes or drinks...", "डिश या ड्रिंक खोजें..."],
  veg: ["Veg", "वेज"],
  offers: ["Offers", "ऑफ़र"],
  all: ["All", "सभी"],
  add: ["Add", "जोड़ें"],
  noMatches: ["No matching menu items found.", "कोई मैचिंग डिश नहीं मिली।"],
  menuComingSoon: ["Menu is being updated — check back in a moment!", "मेनू अभी अपडेट हो रहा है — थोड़ी देर में फिर देखें!"],
  clearFilters: ["Clear filters", "फ़िल्टर हटाएं"],
  yourOrder: ["Your Order", "आपका ऑर्डर"],
  clearCart: ["Clear", "खाली करें"],
  namePlaceholder: ["Your name (optional)", "आपका नाम (वैकल्पिक)"],
  phonePlaceholder: ["Phone (optional)", "फ़ोन नंबर (वैकल्पिक)"],
  notePlaceholder: ["Note for kitchen (e.g. less spicy, no sugar)", "किचन के लिए नोट (जैसे कम तीखा, बिना चीनी)"],
  itemTotal: ["Item total", "कुल आइटम राशि"],
  gst: ["GST", "GST"],
  toPay: ["To pay", "कुल भुगतान"],
  placeOrder: ["Place order", "ऑर्डर भेजें"],
  sendingToKitchen: ["Sending to kitchen...", "किचन में भेजा जा रहा है..."],
  viewCart: ["View cart", "कार्ट देखें"],
  inclGst: ["incl. GST", "GST सहित"],
  checkout: ["Checkout", "चेकआउट"],
  refreshStatus: ["Refresh status", "स्टेटस रिफ्रेश करें"],
  orderMore: ["Order more items", "और आइटम ऑर्डर करें"],
  orderNo: ["Order #", "ऑर्डर #"],
  payment: ["Payment", "पेमेंट"],
  paid: ["Paid", "भुगतान हो गया"],
  payAtVenue: ["Pay at table / counter", "टेबल / काउंटर पर भुगतान करें"],
  totalInclGst: ["Total (incl. GST)", "कुल (GST सहित)"],
  liveUpdatesHint: ["Live status updates automatically every few seconds", "स्टेटस हर कुछ सेकंड में अपने आप अपडेट होता है"],
  thanksOrder: ["Thanks for ordering with us.", "हमारे यहाँ ऑर्डर करने के लिए धन्यवाद।"],
  rateTitle: ["Rate your experience", "अपना अनुभव रेट करें"],
  rateSubtitle: ["Takes 5 seconds — helps the kitchen improve!", "बस 5 सेकंड — किचन को बेहतर बनाने में मदद मिलेगी!"],
  rateCommentPlaceholder: ["Any quick feedback? (optional)", "कोई सुझाव या फ़ीडबैक? (वैकल्पिक)"],
  submitRating: ["Submit Rating", "रेटिंग भेजें"],
  ratingThanks: ["Thank you for your feedback!", "आपके फ़ीडबैक के लिए धन्यवाद!"],
  addToOrder: ["Add to order", "ऑर्डर में जोड़ें"],
  close: ["Close", "बंद करें"],
  yourOrders: ["Your Orders", "आपके ऑर्डर"],
  allPaid: ["All Paid", "सभी भुगतान पूरे"],
  latestBadge: ["Latest", "नया"],
  cancelledExcluded: ["Cancelled orders excluded", "रद्द ऑर्डर शामिल नहीं"],
} as const satisfies Record<string, Pair>;

const STATUS_STEPS = {
  pending: ["Received", "प्राप्त"],
  confirmed: ["Confirmed", "स्वीकृत"],
  preparing: ["Preparing", "बन रहा है"],
  ready: ["Ready", "तैयार"],
  served: ["Served", "परोसा गया"],
} as const satisfies Record<string, Pair>;

const STATUS_HEADLINES = {
  pending: ["Order sent to kitchen!", "ऑर्डर किचन में भेज दिया गया!"],
  confirmed: ["Order accepted!", "ऑर्डर स्वीकार कर लिया गया!"],
  preparing: ["Chef is preparing your food", "शेफ़ आपका खाना बना रहे हैं"],
  ready: ["Your order is ready!", "आपका ऑर्डर तैयार है!"],
  served: ["Enjoy your meal!", "खाने का आनंद लें!"],
  completed: ["Enjoy your meal!", "खाने का आनंद लें!"],
  cancelled: ["Order was cancelled", "ऑर्डर रद्द कर दिया गया"],
} as const satisfies Record<string, Pair>;

function pickPairMap<T extends Record<string, Pair>>(
  table: T,
  lang: CustomerLang,
): { [K in keyof T]: string } {
  const idx = lang === "hi" ? 1 : 0;
  const out = {} as { [K in keyof T]: string };
  for (const key of Object.keys(table) as (keyof T)[]) {
    out[key] = table[key][idx];
  }
  return out;
}

function buildCopy(lang: CustomerLang) {
  const isHi = lang === "hi";
  return {
    ...pickPairMap(LABELS, lang),
    statusSteps: pickPairMap(STATUS_STEPS, lang),
    statusHeadlines: pickPairMap(STATUS_HEADLINES, lang),
    dishesAvailable: (n: number) =>
      isHi ? `${n} डिश उपलब्ध` : `${n} ${n === 1 ? "dish" : "dishes"} available`,
    offersLive: (n: number) =>
      isHi ? `आज ${n} ऑफ़र लाइव` : `${n} ${n === 1 ? "offer" : "offers"} live today`,
    inCart: (n: number) => (isHi ? `${n} कार्ट में` : `${n} in cart`),
    itemsLabel: (n: number) =>
      isHi ? `${n} आइटम` : `${n} ${n === 1 ? "item" : "items"}`,
    savingBanner: (amt: string) =>
      isHi ? `इस ऑर्डर पर आप ${amt} बचा रहे हैं!` : `You're saving ${amt} on this order!`,
    saveChip: (amt: string) => (isHi ? `${amt} बचत` : `Save ${amt}`),
    prepTime: (mins: number) => (isHi ? `~${mins} मिनट` : `~${mins} min prep`),
    ordersPlaced: (n: number) =>
      isHi ? `${n} ऑर्डर चालू / हाल के` : `${n} orders placed`,
    trackAllOrders: (n: number) =>
      isHi ? `सभी ट्रैक करें (${n})` : `Track All (${n})`,
    combinedTotalLabel: (n: number) =>
      isHi ? `${n} ऑर्डर का कुल बिल` : `Combined total (${n} orders)`,
    unpaidBalanceLabel: (amt: string) =>
      isHi ? `${amt} बाकी` : `${amt} unpaid`,
    orderSeqLabel: (n: number) => (isHi ? `ऑर्डर #${n}` : `Order #${n}`),
  };
}

export const CUSTOMER_COPY = {
  en: buildCopy("en"),
  hi: buildCopy("hi"),
} as const;
