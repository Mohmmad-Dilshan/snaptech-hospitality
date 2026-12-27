export interface ShowcaseDish {
  name: string;
  category: string;
  priceRupees: number;
  compareAtRupees?: number;
  dietaryType: "veg" | "non_veg" | "egg" | "vegan";
  prepTimeMinutes: number;
  badgeLabel?: string;
  isFeatured?: boolean;
  description: string;
  imageUrl: string;
}

export interface ShowcaseVenue {
  slug: string;
  email: string;
  ownerName: string;
  name: string;
  businessType: "cafe" | "restaurant" | "hotel" | "cloud_kitchen" | "bakery" | "resort";
  planCode: "free" | "starter" | "professional" | "business_hotel";
  city: string;
  state: string;
  address: string;
  postalCode: string;
  gstin: string;
  phone: string;
  promoBanner: string;
  logoFile: string;
  bannerFile: string;
  instagramUrl: string;
  whatsappNumber: string;
  mapsUrl: string;
  facebookUrl: string;
  categories: readonly string[];
  qrResources: readonly { label: string; type: "table" | "room" | "reception" | "counter" | "menu" }[];
  dishes: readonly ShowcaseDish[];
  reviews: readonly { rating: number; comment: string }[];
}

const U = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&q=80`;

type DishTuple = readonly [
  name: string,
  category: string,
  priceRupees: number,
  dietaryType: ShowcaseDish["dietaryType"],
  prepTimeMinutes: number,
  description: string,
  imageId: string,
  compareAtRupees?: number,
  badgeLabel?: string,
  isFeatured?: boolean,
];

function makeDish(t: DishTuple): ShowcaseDish {
  return {
    name: t[0],
    category: t[1],
    priceRupees: t[2],
    dietaryType: t[3],
    prepTimeMinutes: t[4],
    description: t[5],
    imageUrl: U(t[6]),
    compareAtRupees: t[7],
    badgeLabel: t[8],
    isFeatured: t[9],
  };
}

function makeVenue(t: readonly [
  slug: string,
  email: string,
  ownerName: string,
  name: string,
  businessType: ShowcaseVenue["businessType"],
  planCode: ShowcaseVenue["planCode"],
  city: string,
  state: string,
  address: string,
  postalCode: string,
  gstin: string,
  phone: string,
  promoBanner: string,
  assetKey: string,
  whatsapp: string,
  socialHandle: string,
  categories: readonly string[],
  qrResources: readonly (readonly [string, ShowcaseVenue["qrResources"][number]["type"]])[],
  dishes: readonly DishTuple[],
  reviews: readonly (readonly [number, string])[],
]): ShowcaseVenue {
  return {
    slug: t[0],
    email: t[1],
    ownerName: t[2],
    name: t[3],
    businessType: t[4],
    planCode: t[5],
    city: t[6],
    state: t[7],
    address: t[8],
    postalCode: t[9],
    gstin: t[10],
    phone: t[11],
    promoBanner: t[12],
    logoFile: `/demo/${t[13]}-logo.jpg`,
    bannerFile: `/demo/${t[13]}-banner.jpg`,
    instagramUrl: `https://instagram.com/${t[15]}`,
    whatsappNumber: t[14],
    mapsUrl: `https://maps.google.com/?q=${encodeURIComponent(t[3] + " " + t[6])}`,
    facebookUrl: `https://facebook.com/${t[15]}`,
    categories: t[16],
    qrResources: t[17].map(([label, type]) => ({ label, type })),
    dishes: t[18].map(makeDish),
    reviews: t[19].map(([rating, comment]) => ({ rating, comment })),
  };
}

export const SHOWCASE_VENUES: readonly ShowcaseVenue[] = [
  makeVenue([
    "demo-roast-crumb-cafe", "demo.cafe@snaptech.digital", "Aarav Mehta", "Roast & Crumb Café",
    "cafe", "starter", "Jaipur", "Rajasthan", "14, C-Scheme, Ashok Marg", "302001", "08ABCDE1234F1Z5", "+91 98290 11001",
    "Flat 20% OFF on Iced Coffees · Free Cookie above ₹499!", "cafe", "9829011001", "roastandcrumb.jaipur",
    ["Hot Coffee", "Cold Brews", "Fresh Bakes", "Cafe Bites"],
    [["Table 1", "table"], ["Table 2", "table"], ["Window Seat 3", "table"], ["Main Menu", "menu"]],
    [
      ["Classic Cappuccino", "Hot Coffee", 169, "veg", 5, "Velvety steamed milk over double-shot Arabica espresso.", "1509042239860-f550ce710b93", 199, "Bestseller", true],
      ["Hazelnut Flat White", "Hot Coffee", 199, "veg", 6, "Silky microfoam infused with roasted hazelnut.", "1495474472287-4d71bcdd2085"],
      ["Signature Cold Coffee", "Cold Brews", 189, "veg", 4, "Thick blended espresso shake topped with cocoa dust.", "1461023058943-07fcbe16d735", 239, "Popular", true],
      ["Orange Zest Cold Brew", "Cold Brews", 219, "vegan", 3, "18-hour steeped cold brew with fresh Nagpur orange.", "1517701550927-30cf4ba1dba5", undefined, "New"],
      ["Butter Croissant", "Fresh Bakes", 149, "egg", 4, "Flaky French-style laminated pastry baked fresh hourly.", "1555507036-ab1f4038808a"],
      ["Choco Walnut Brownie", "Fresh Bakes", 179, "egg", 5, "Warm fudgy dark chocolate square with roasted walnuts.", "1606313564200-e75d5e30476c", 219],
      ["Pesto Paneer Panini", "Cafe Bites", 249, "veg", 10, "Grilled sourdough stuffed with basil pesto and cottage cheese.", "1528735602780-2552fd46c7af", undefined, "Chef Special"],
      ["Peri-Peri Cheese Fries", "Cafe Bites", 169, "veg", 8, "Crispy golden fries tossed in house spice and cheddar drizzle.", "1573080496219-bb080dd4f877"],
    ],
    [
      [5, "Ordered right from Table 2 QR, coffee arrived steaming hot in 6 minutes!"],
      [5, "Love the hazelnut flat white and super smooth digital menu."],
    ],
  ]),
  makeVenue([
    "demo-spice-route-kitchen", "demo.restaurant@snaptech.digital", "Vikram Rathore", "Spice Route Kitchen",
    "restaurant", "professional", "Udaipur", "Rajasthan", "22, Fateh Sagar Promenade", "313001", "08FGHIJ5678K1Z2", "+91 98290 11002",
    "Family Combo ₹999 · Complimentary Masala Papad on every table!", "restaurant", "9829011002", "spiceroute.udaipur",
    ["Starters", "Main Course", "Tandoor Breads", "Mocktails"],
    [["Table 1", "table"], ["Table 4", "table"], ["Family Booth 6", "table"], ["Main Menu", "menu"]],
    [
      ["Smoked Paneer Tikka", "Starters", 299, "veg", 14, "Charcoal-grilled cottage cheese cubes in spiced yogurt marinade.", "1567188040759-fb8a883dc6d8", 349, "Bestseller", true],
      ["Murgh Malai Kebab", "Starters", 359, "non_veg", 16, "Tender chicken morsels coated with cream, cheese, and cardamom.", "1599487488170-d11ec9c172f0"],
      ["Dal Makhani", "Main Course", 279, "veg", 12, "Slow-simmered black lentils finished with white butter and cream.", "1546833999-b9f581a1996d", 329, "Chef Special", true],
      ["Butter Chicken Royale", "Main Course", 389, "non_veg", 15, "Tandoori chicken simmered in rich velvety tomato-cashew gravy.", "1603894584373-5ac82b2ae398"],
      ["Garlic Butter Naan", "Tandoor Breads", 69, "veg", 6, "Clay-oven leavened flatbread brushed with roasted garlic butter.", "1601050690597-df0568f70950"],
      ["Laccha Paratha", "Tandoor Breads", 59, "veg", 6, "Multi-layered whole wheat crispy flatbread.", "1565557623262-b51c2513a641"],
      ["Mint Cucumber Cooler", "Mocktails", 139, "vegan", 4, "Chilled garden mint, lime, and crushed cucumber refresher.", "1513558161293-cdaf765ed2fd"],
      ["Kesar Mango Lassi", "Mocktails", 149, "veg", 4, "Thick Alphonso mango yogurt drink topped with saffron strands.", "1623065422902-30a2d299bbe4", 179],
    ],
    [
      [5, "Dal Makhani and Garlic Naan were phenomenal. Zero waiting for waiters!"],
      [4, "Fast kitchen service and clear Veg/Non-Veg markings on the QR menu."],
    ],
  ]),
  makeVenue([
    "demo-royal-courtyard-hotel", "demo.hotel@snaptech.digital", "Meera Solanki", "Royal Courtyard Hotel",
    "hotel", "business_hotel", "Jodhpur", "Rajasthan", "8, Heritage Palace Road, Ratanada", "342001", "08KLMNO9012P1Z8", "+91 98290 11003",
    "24×7 In-Room Dining · Scan for Housekeeping & Wake-up Requests", "hotel", "9829011003", "royalcourtyard.jodhpur",
    ["Breakfast", "In-Room Dining", "Beverages", "Desserts"],
    [["Room 101", "room"], ["Room 102", "room"], ["Suite 201", "room"], ["Reception Desk", "reception"]],
    [
      ["Executive Breakfast Platter", "Breakfast", 349, "egg", 15, "Eggs to order, toasted multigrain, hash brown, and seasonal fruit.", "1533089860892-a7c6f0a88666", 399, "Popular", true],
      ["Aloo Pyaaz Paratha Set", "Breakfast", 219, "veg", 12, "Two stuffed parathas served with fresh curd and mango pickle.", "1626132647523-66f5bf380027"],
      ["Club Chicken Sandwich", "In-Room Dining", 329, "non_veg", 14, "Triple-decker grilled sandwich with fries and coleslaw.", "1567234669003-dce7a7a88821", undefined, undefined, true],
      ["Veg Hakka Noodles", "In-Room Dining", 269, "vegan", 12, "Wok-tossed noodles with crisp bell peppers and soy glaze.", "1585032226651-759b368d7246"],
      ["Masala Chai Flask", "Beverages", 159, "veg", 6, "Serves 2 cups — ginger-cardamom brewed Indian milk tea.", "1571934811356-5cc061b6821f", undefined, "Guest Favorite"],
      ["Fresh Watermelon Juice", "Beverages", 149, "vegan", 4, "Cold-pressed seasonal juice with zero added sugar.", "1589733955941-5eeaf752f6dd"],
      ["Warm Gulab Jamun (2 pcs)", "Desserts", 129, "veg", 5, "Soft khoya dumplings soaked in rose-cardamom syrup.", "1666190092159-3171cf0fbb12", 159],
      ["Saffron Phirni Bowl", "Desserts", 169, "veg", 4, "Chilled earthen-pot rice pudding garnished with pistachios.", "1551024601-bec78aea704b"],
    ],
    [
      [5, "Room 101 QR ordering + extra towel request worked seamlessly!"],
      [5, "Best hotel room-service experience in Jodhpur."],
    ],
  ]),
  makeVenue([
    "demo-biryani-bowl-co", "demo.cloud@snaptech.digital", "Rohan Verma", "Biryani & Bowl Co.",
    "cloud_kitchen", "professional", "Indore", "Madhya Pradesh", "Unit 3, Vijay Nagar Food Hub", "452010", "23QRSTU3456V1Z1", "+91 98290 11004",
    "Flat 25% OFF on Combo Bowls · Express Dispatch in 15 mins!", "cloud", "9829011004", "biryaniandbowl.indore",
    ["Dum Biryani", "Rice Bowls", "Sides & Kebabs", "Coolers"],
    [["Pickup Counter", "counter"], ["Main Menu", "menu"], ["Dispatch Desk", "counter"]],
    [
      ["Hyderabadi Chicken Dum Biryani", "Dum Biryani", 289, "non_veg", 12, "Aged basmati layered with spiced chicken, saffron, and mint.", "1563379091339-03b21ab4a4f8", 359, "Bestseller", true],
      ["Subz Nawabi Biryani", "Dum Biryani", 239, "veg", 10, "Aromatic veg dum biryani served with mirchi salan and raita.", "1589302168068-964664d93dc0", 299, "25% OFF", true],
      ["Paneer Butter Masala Bowl", "Rice Bowls", 219, "veg", 9, "Jeera rice topped with creamy paneer makhani and kachumber.", "1588166524941-3bf61a9c41db"],
      ["Egg Curry Power Bowl", "Rice Bowls", 199, "egg", 10, "Two boiled eggs simmered in homestyle masala over steamed rice.", "1604908176997-125f25cc6f3d"],
      ["Crispy Hara Bhara Kebab", "Sides & Kebabs", 169, "veg", 8, "Spinach and green pea patties served with mint chutney.", "1606491956689-2ea866880c84"],
      ["Burhani Garlic Raita", "Sides & Kebabs", 79, "veg", 2, "Chilled yogurt tempered with toasted garlic and cumin.", "1563379926898-05f4575a45d8"],
      ["Masala Jeera Soda", "Coolers", 69, "vegan", 2, "Fizzy spiced cumin digestive cooler.", "1544145945-f90425340c7e"],
      ["Cold Rose Milk", "Coolers", 99, "veg", 2, "Chilled milk blended with fragrant Damask rose syrup.", "1579954115545-a95591f28bfc"],
    ],
    [
      [5, "Super quick pickup counter flow and piping hot dum biryani."],
      [4, "Great value combo bowls and accurate prep-time estimates."],
    ],
  ]),
  makeVenue([
    "demo-sugar-crust-bakehouse", "demo.bakery@snaptech.digital", "Ananya Desai", "Sugar Crust Bakehouse",
    "bakery", "free", "Ahmedabad", "Gujarat", "Shop 7, Sindhu Bhavan Road", "380054", "24WXYZA7890B1Z4", "+91 98290 11005",
    "Buy 2 Pastries Get 1 Cookie Free · Eggless Celebration Cakes!", "bakery", "9829011005", "sugarcrust.amd",
    ["Pastries", "Cakes (500g)", "Savories", "Thick Shakes"],
    [["Bakery Counter", "counter"], ["Main Menu", "menu"], ["Cake Display QR", "menu"]],
    [
      ["Belgian Truffle Pastry", "Pastries", 129, "veg", 2, "Eggless dark chocolate sponge layered with silky ganache.", "1578985545062-69928b1d9587", 159, "Bestseller", true],
      ["Biscoff Cheesecake Slice", "Pastries", 199, "veg", 2, "No-bake Lotus Biscoff cream cheese slice on biscuit crust.", "1533134242443-d4fd215305ad", undefined, "Trending", true],
      ["Dutch Chocolate Cake (500g)", "Cakes (500g)", 549, "veg", 10, "Rich 100% eggless celebration cake ready for pickup.", "1578985545062-69928b1d9587", 649],
      ["Red Velvet Cream Cake (500g)", "Cakes (500g)", 599, "veg", 10, "Velvety cocoa sponge frosted with whipped cream cheese.", "1586788680434-30d324b2d46f"],
      ["Cheesy Corn Puff", "Savories", 69, "veg", 4, "Flaky oven-baked puff filled with sweet corn and mozzarella.", "1623334044303-241021148842"],
      ["Garlic Herb Bread Loaf", "Savories", 119, "vegan", 5, "Soft crusty loaf infused with roasted garlic and rosemary.", "1509440159596-0249088772ff"],
      ["KitKat Crunch Shake", "Thick Shakes", 169, "veg", 4, "Chilled chocolate ice cream shake loaded with wafer crunch.", "1572490122747-3968b75cc699"],
      ["Blueberry Blast Shake", "Thick Shakes", 179, "veg", 4, "Creamy compote-blended berry shake topped with cream.", "1553530666-ba11a7da3888"],
    ],
    [
      [5, "Finally a clean eggless bakery menu — ordered our birthday cake in 1 min!"],
      [5, "Biscoff cheesecake is heavenly."],
    ],
  ]),
  makeVenue([
    "demo-lakeview-retreat-resort", "demo.resort@snaptech.digital", "Kabir Singhania", "Lakeview Retreat Resort",
    "resort", "business_hotel", "Mount Abu", "Rajasthan", "Nakki Lake Ridge, Aravalli Hills", "307501", "08CDEFG2468H1Z9", "+91 98290 11006",
    "Sunset Grill Live 6 PM · Scan from Poolside or Villa!", "resort", "9829011006", "lakeviewretreat.abu",
    ["Poolside Bites", "Sunset Grill", "Signature Drinks", "Desserts"],
    [["Villa 01", "room"], ["Pool Cabana 4", "table"], ["Garden Deck 2", "table"], ["Reception Desk", "reception"]],
    [
      ["Wood-Fired Margherita", "Poolside Bites", 379, "veg", 14, "Hand-stretched crust with San Marzano sauce and fresh basil.", "1513104890138-7c749659a591", 449, "Popular", true],
      ["Loaded Nachos Grande", "Poolside Bites", 289, "veg", 8, "Tortilla chips topped with salsa, jalapeños, and warm queso.", "1513456852971-30c0b8199d4d"],
      ["Herb Grilled Chicken Platter", "Sunset Grill", 489, "non_veg", 18, "Flame-charred chicken breast with sautéed veggies and mash.", "1532550907401-a500c9a57435", undefined, "Chef Special", true],
      ["Tandoori Malai Broccoli", "Sunset Grill", 329, "veg", 14, "Smoky charred florets glazed in spiced cashew cream.", "1540420773420-3366772f4999"],
      ["Tropical Sunset Mocktail", "Signature Drinks", 219, "vegan", 5, "Layered passionfruit, pineapple, and grenadine spritzer.", "1551538827-9c037cb4f32a", 259, "New"],
      ["Fresh Tender Coconut", "Signature Drinks", 129, "vegan", 2, "Chilled natural coconut water served poolside.", "1589734580748-6d9421464885"],
      ["Tiramisu Jar", "Desserts", 269, "egg", 3, "Espresso-soaked sponge layered with mascarpone mousse.", "1571877227200-a0d98ea607e9"],
      ["Sizzling Brownie & Vanilla", "Desserts", 249, "egg", 7, "Hot skillet brownie crowned with vanilla scoop and fudge.", "1563805042-7684c019e1cb"],
    ],
    [
      [5, "Ordered wood-fired pizza right from Pool Cabana 4 — unbelievable UX!"],
      [5, "Luxury resort feel, zero app download required for guests."],
    ],
  ]),
];
