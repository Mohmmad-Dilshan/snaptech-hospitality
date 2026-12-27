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
  phone: string;
  promoBanner: string;
  categories: readonly string[];
  qrResources: readonly { label: string; type: "table" | "room" | "reception" | "counter" | "menu" }[];
  dishes: readonly ShowcaseDish[];
  reviews: readonly { rating: number; comment: string }[];
}

type DishTuple = readonly [
  name: string,
  category: string,
  priceRupees: number,
  dietaryType: ShowcaseDish["dietaryType"],
  prepTimeMinutes: number,
  description: string,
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
    compareAtRupees: t[6],
    badgeLabel: t[7],
    isFeatured: t[8],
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
  phone: string,
  promoBanner: string,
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
    phone: t[8],
    promoBanner: t[9],
    categories: t[10],
    qrResources: t[11].map(([label, type]) => ({ label, type })),
    dishes: t[12].map(makeDish),
    reviews: t[13].map(([rating, comment]) => ({ rating, comment })),
  };
}

export const SHOWCASE_VENUES: readonly ShowcaseVenue[] = [
  makeVenue([
    "demo-roast-crumb-cafe", "demo.cafe@snaptech.digital", "Aarav Mehta", "Roast & Crumb Café",
    "cafe", "starter", "Jaipur", "Rajasthan", "+91 98290 11001",
    "Flat 20% OFF on Iced Coffees · Free Cookie above ₹499!",
    ["Hot Coffee", "Cold Brews", "Fresh Bakes", "Cafe Bites"],
    [["Table 1", "table"], ["Table 2", "table"], ["Window Seat 3", "table"], ["Main Menu", "menu"]],
    [
      ["Classic Cappuccino", "Hot Coffee", 169, "veg", 5, "Velvety steamed milk over double-shot Arabica espresso.", 199, "Bestseller", true],
      ["Hazelnut Flat White", "Hot Coffee", 199, "veg", 6, "Silky microfoam infused with roasted hazelnut."],
      ["Signature Cold Coffee", "Cold Brews", 189, "veg", 4, "Thick blended espresso shake topped with cocoa dust.", 239, "Popular", true],
      ["Orange Zest Cold Brew", "Cold Brews", 219, "vegan", 3, "18-hour steeped cold brew with fresh Nagpur orange.", undefined, "New"],
      ["Butter Croissant", "Fresh Bakes", 149, "egg", 4, "Flaky French-style laminated pastry baked fresh hourly."],
      ["Choco Walnut Brownie", "Fresh Bakes", 179, "egg", 5, "Warm fudgy dark chocolate square with roasted walnuts.", 219],
      ["Pesto Paneer Panini", "Cafe Bites", 249, "veg", 10, "Grilled sourdough stuffed with basil pesto and cottage cheese.", undefined, "Chef Special"],
      ["Peri-Peri Cheese Fries", "Cafe Bites", 169, "veg", 8, "Crispy golden fries tossed in house spice and cheddar drizzle."],
    ],
    [
      [5, "Ordered right from Table 2 QR, coffee arrived steaming hot in 6 minutes!"],
      [5, "Love the hazelnut flat white and super smooth digital menu."],
    ],
  ]),
  makeVenue([
    "demo-spice-route-kitchen", "demo.restaurant@snaptech.digital", "Vikram Rathore", "Spice Route Kitchen",
    "restaurant", "professional", "Udaipur", "Rajasthan", "+91 98290 11002",
    "Family Combo ₹999 · Complimentary Masala Papad on every table!",
    ["Starters", "Main Course", "Tandoor Breads", "Mocktails"],
    [["Table 1", "table"], ["Table 4", "table"], ["Family Booth 6", "table"], ["Main Menu", "menu"]],
    [
      ["Smoked Paneer Tikka", "Starters", 299, "veg", 14, "Charcoal-grilled cottage cheese cubes in spiced yogurt marinade.", 349, "Bestseller", true],
      ["Murgh Malai Kebab", "Starters", 359, "non_veg", 16, "Tender chicken morsels coated with cream, cheese, and cardamom."],
      ["Dal Makhani", "Main Course", 279, "veg", 12, "Slow-simmered black lentils finished with white butter and cream.", 329, "Chef Special", true],
      ["Butter Chicken Royale", "Main Course", 389, "non_veg", 15, "Tandoori chicken simmered in rich velvety tomato-cashew gravy."],
      ["Garlic Butter Naan", "Tandoor Breads", 69, "veg", 6, "Clay-oven leavened flatbread brushed with roasted garlic butter."],
      ["Laccha Paratha", "Tandoor Breads", 59, "veg", 6, "Multi-layered whole wheat crispy flatbread."],
      ["Mint Cucumber Cooler", "Mocktails", 139, "vegan", 4, "Chilled garden mint, lime, and crushed cucumber refresher."],
      ["Kesar Mango Lassi", "Mocktails", 149, "veg", 4, "Thick Alphonso mango yogurt drink topped with saffron strands.", 179],
    ],
    [
      [5, "Dal Makhani and Garlic Naan were phenomenal. Zero waiting for waiters!"],
      [4, "Fast kitchen service and clear Veg/Non-Veg markings on the QR menu."],
    ],
  ]),
  makeVenue([
    "demo-royal-courtyard-hotel", "demo.hotel@snaptech.digital", "Meera Solanki", "Royal Courtyard Hotel",
    "hotel", "business_hotel", "Jodhpur", "Rajasthan", "+91 98290 11003",
    "24×7 In-Room Dining · Scan for Housekeeping & Wake-up Requests",
    ["Breakfast", "In-Room Dining", "Beverages", "Desserts"],
    [["Room 101", "room"], ["Room 102", "room"], ["Suite 201", "room"], ["Reception Desk", "reception"]],
    [
      ["Executive Breakfast Platter", "Breakfast", 349, "egg", 15, "Eggs to order, toasted multigrain, hash brown, and seasonal fruit.", 399, "Popular", true],
      ["Aloo Pyaaz Paratha Set", "Breakfast", 219, "veg", 12, "Two stuffed parathas served with fresh curd and mango pickle."],
      ["Club Chicken Sandwich", "In-Room Dining", 329, "non_veg", 14, "Triple-decker grilled sandwich with fries and coleslaw.", undefined, undefined, true],
      ["Veg Hakka Noodles", "In-Room Dining", 269, "vegan", 12, "Wok-tossed noodles with crisp bell peppers and soy glaze."],
      ["Masala Chai Flask", "Beverages", 159, "veg", 6, "Serves 2 cups — ginger-cardamom brewed Indian milk tea.", undefined, "Guest Favorite"],
      ["Fresh Watermelon Juice", "Beverages", 149, "vegan", 4, "Cold-pressed seasonal juice with zero added sugar."],
      ["Warm Gulab Jamun (2 pcs)", "Desserts", 129, "veg", 5, "Soft khoya dumplings soaked in rose-cardamom syrup.", 159],
      ["Saffron Phirni Bowl", "Desserts", 169, "veg", 4, "Chilled earthen-pot rice pudding garnished with pistachios."],
    ],
    [
      [5, "Room 101 QR ordering + extra towel request worked seamlessly!"],
      [5, "Best hotel room-service experience in Jodhpur."],
    ],
  ]),
  makeVenue([
    "demo-biryani-bowl-co", "demo.cloud@snaptech.digital", "Rohan Verma", "Biryani & Bowl Co.",
    "cloud_kitchen", "professional", "Indore", "Madhya Pradesh", "+91 98290 11004",
    "Flat 25% OFF on Combo Bowls · Express Dispatch in 15 mins!",
    ["Dum Biryani", "Rice Bowls", "Sides & Kebabs", "Coolers"],
    [["Pickup Counter", "counter"], ["Main Menu", "menu"], ["Dispatch Desk", "counter"]],
    [
      ["Hyderabadi Chicken Dum Biryani", "Dum Biryani", 289, "non_veg", 12, "Aged basmati layered with spiced chicken, saffron, and mint.", 359, "Bestseller", true],
      ["Subz Nawabi Biryani", "Dum Biryani", 239, "veg", 10, "Aromatic veg dum biryani served with mirchi salan and raita.", 299, "25% OFF", true],
      ["Paneer Butter Masala Bowl", "Rice Bowls", 219, "veg", 9, "Jeera rice topped with creamy paneer makhani and kachumber."],
      ["Egg Curry Power Bowl", "Rice Bowls", 199, "egg", 10, "Two boiled eggs simmered in homestyle masala over steamed rice."],
      ["Crispy Hara Bhara Kebab", "Sides & Kebabs", 169, "veg", 8, "Spinach and green pea patties served with mint chutney."],
      ["Burhani Garlic Raita", "Sides & Kebabs", 79, "veg", 2, "Chilled yogurt tempered with toasted garlic and cumin."],
      ["Masala Jeera Soda", "Coolers", 69, "vegan", 2, "Fizzy spiced cumin digestive cooler."],
      ["Cold Rose Milk", "Coolers", 99, "veg", 2, "Chilled milk blended with fragrant Damask rose syrup."],
    ],
    [
      [5, "Super quick pickup counter flow and piping hot dum biryani."],
      [4, "Great value combo bowls and accurate prep-time estimates."],
    ],
  ]),
  makeVenue([
    "demo-sugar-crust-bakehouse", "demo.bakery@snaptech.digital", "Ananya Desai", "Sugar Crust Bakehouse",
    "bakery", "free", "Ahmedabad", "Gujarat", "+91 98290 11005",
    "Buy 2 Pastries Get 1 Cookie Free · Eggless Celebration Cakes!",
    ["Pastries", "Cakes (500g)", "Savories", "Thick Shakes"],
    [["Bakery Counter", "counter"], ["Main Menu", "menu"], ["Cake Display QR", "menu"]],
    [
      ["Belgian Truffle Pastry", "Pastries", 129, "veg", 2, "Eggless dark chocolate sponge layered with silky ganache.", 159, "Bestseller", true],
      ["Biscoff Cheesecake Slice", "Pastries", 199, "veg", 2, "No-bake Lotus Biscoff cream cheese slice on biscuit crust.", undefined, "Trending", true],
      ["Dutch Chocolate Cake (500g)", "Cakes (500g)", 549, "veg", 10, "Rich 100% eggless celebration cake ready for pickup.", 649],
      ["Red Velvet Cream Cake (500g)", "Cakes (500g)", 599, "veg", 10, "Velvety cocoa sponge frosted with whipped cream cheese."],
      ["Cheesy Corn Puff", "Savories", 69, "veg", 4, "Flaky oven-baked puff filled with sweet corn and mozzarella."],
      ["Garlic Herb Bread Loaf", "Savories", 119, "vegan", 5, "Soft crusty loaf infused with roasted garlic and rosemary."],
      ["KitKat Crunch Shake", "Thick Shakes", 169, "veg", 4, "Chilled chocolate ice cream shake loaded with wafer crunch."],
      ["Blueberry Blast Shake", "Thick Shakes", 179, "veg", 4, "Creamy compote-blended berry shake topped with cream."],
    ],
    [
      [5, "Finally a clean eggless bakery menu — ordered our birthday cake in 1 min!"],
      [5, "Biscoff cheesecake is heavenly."],
    ],
  ]),
  makeVenue([
    "demo-lakeview-retreat-resort", "demo.resort@snaptech.digital", "Kabir Singhania", "Lakeview Retreat Resort",
    "resort", "business_hotel", "Mount Abu", "Rajasthan", "+91 98290 11006",
    "Sunset Grill Live 6 PM · Scan from Poolside or Villa!",
    ["Poolside Bites", "Sunset Grill", "Signature Drinks", "Desserts"],
    [["Villa 01", "room"], ["Pool Cabana 4", "table"], ["Garden Deck 2", "table"], ["Reception Desk", "reception"]],
    [
      ["Wood-Fired Margherita", "Poolside Bites", 379, "veg", 14, "Hand-stretched crust with San Marzano sauce and fresh basil.", 449, "Popular", true],
      ["Loaded Nachos Grande", "Poolside Bites", 289, "veg", 8, "Tortilla chips topped with salsa, jalapeños, and warm queso."],
      ["Herb Grilled Chicken Platter", "Sunset Grill", 489, "non_veg", 18, "Flame-charred chicken breast with sautéed veggies and mash.", undefined, "Chef Special", true],
      ["Tandoori Malai Broccoli", "Sunset Grill", 329, "veg", 14, "Smoky charred florets glazed in spiced cashew cream."],
      ["Tropical Sunset Mocktail", "Signature Drinks", 219, "vegan", 5, "Layered passionfruit, pineapple, and grenadine spritzer.", 259, "New"],
      ["Fresh Tender Coconut", "Signature Drinks", 129, "vegan", 2, "Chilled natural coconut water served poolside."],
      ["Tiramisu Jar", "Desserts", 269, "egg", 3, "Espresso-soaked sponge layered with mascarpone mousse."],
      ["Sizzling Brownie & Vanilla", "Desserts", 249, "egg", 7, "Hot skillet brownie crowned with vanilla scoop and fudge."],
    ],
    [
      [5, "Ordered wood-fired pizza right from Pool Cabana 4 — unbelievable UX!"],
      [5, "Luxury resort feel, zero app download required for guests."],
    ],
  ]),
];
