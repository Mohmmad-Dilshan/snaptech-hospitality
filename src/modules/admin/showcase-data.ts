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

export const SHOWCASE_VENUES: readonly ShowcaseVenue[] = [
  {
    slug: "demo-roast-crumb-cafe",
    email: "demo.cafe@snaptech.digital",
    ownerName: "Aarav Mehta",
    name: "Roast & Crumb Café",
    businessType: "cafe",
    planCode: "starter",
    city: "Jaipur",
    state: "Rajasthan",
    phone: "+91 98290 11001",
    promoBanner: "Flat 20% OFF on Iced Coffees · Free Cookie above ₹499!",
    categories: ["Hot Coffee", "Cold Brews", "Fresh Bakes", "Cafe Bites"],
    qrResources: [
      { label: "Table 1", type: "table" },
      { label: "Table 2", type: "table" },
      { label: "Window Seat 3", type: "table" },
      { label: "Main Menu", type: "menu" },
    ],
    dishes: [
      { name: "Classic Cappuccino", category: "Hot Coffee", priceRupees: 169, compareAtRupees: 199, dietaryType: "veg", prepTimeMinutes: 5, badgeLabel: "Bestseller", isFeatured: true, description: "Velvety steamed milk over double-shot Arabica espresso." },
      { name: "Hazelnut Flat White", category: "Hot Coffee", priceRupees: 199, dietaryType: "veg", prepTimeMinutes: 6, description: "Silky microfoam infused with roasted hazelnut." },
      { name: "Signature Cold Coffee", category: "Cold Brews", priceRupees: 189, compareAtRupees: 239, dietaryType: "veg", prepTimeMinutes: 4, badgeLabel: "Popular", isFeatured: true, description: "Thick blended espresso shake topped with cocoa dust." },
      { name: "Orange Zest Cold Brew", category: "Cold Brews", priceRupees: 219, dietaryType: "vegan", prepTimeMinutes: 3, badgeLabel: "New", description: "18-hour steeped cold brew with fresh Nagpur orange." },
      { name: "Butter Croissant", category: "Fresh Bakes", priceRupees: 149, dietaryType: "egg", prepTimeMinutes: 4, description: "Flaky French-style laminated pastry baked fresh hourly." },
      { name: "Choco Walnut Brownie", category: "Fresh Bakes", priceRupees: 179, compareAtRupees: 219, dietaryType: "egg", prepTimeMinutes: 5, description: "Warm fudgy dark chocolate square with roasted walnuts." },
      { name: "Pesto Paneer Panini", category: "Cafe Bites", priceRupees: 249, dietaryType: "veg", prepTimeMinutes: 10, badgeLabel: "Chef Special", description: "Grilled sourdough stuffed with basil pesto and cottage cheese." },
      { name: "Peri-Peri Cheese Fries", category: "Cafe Bites", priceRupees: 169, dietaryType: "veg", prepTimeMinutes: 8, description: "Crispy golden fries tossed in house spice and cheddar drizzle." },
    ],
    reviews: [
      { rating: 5, comment: "Ordered right from Table 2 QR, coffee arrived steaming hot in 6 minutes!" },
      { rating: 5, comment: "Love the hazelnut flat white and super smooth digital menu." },
    ],
  },
  {
    slug: "demo-spice-route-kitchen",
    email: "demo.restaurant@snaptech.digital",
    ownerName: "Vikram Rathore",
    name: "Spice Route Kitchen",
    businessType: "restaurant",
    planCode: "professional",
    city: "Udaipur",
    state: "Rajasthan",
    phone: "+91 98290 11002",
    promoBanner: "Family Combo ₹999 · Complimentary Masala Papad on every table!",
    categories: ["Starters", "Main Course", "Tandoor Breads", "Mocktails"],
    qrResources: [
      { label: "Table 1", type: "table" },
      { label: "Table 4", type: "table" },
      { label: "Family Booth 6", type: "table" },
      { label: "Main Menu", type: "menu" },
    ],
    dishes: [
      { name: "Smoked Paneer Tikka", category: "Starters", priceRupees: 299, compareAtRupees: 349, dietaryType: "veg", prepTimeMinutes: 14, badgeLabel: "Bestseller", isFeatured: true, description: "Charcoal-grilled cottage cheese cubes in spiced yogurt marinade." },
      { name: "Murgh Malai Kebab", category: "Starters", priceRupees: 359, dietaryType: "non_veg", prepTimeMinutes: 16, description: "Tender chicken morsels coated with cream, cheese, and cardamom." },
      { name: "Dal Makhani", category: "Main Course", priceRupees: 279, compareAtRupees: 329, dietaryType: "veg", prepTimeMinutes: 12, badgeLabel: "Chef Special", isFeatured: true, description: "Slow-simmered black lentils finished with white butter and cream." },
      { name: "Butter Chicken Royale", category: "Main Course", priceRupees: 389, dietaryType: "non_veg", prepTimeMinutes: 15, description: "Tandoori chicken simmered in rich velvety tomato-cashew gravy." },
      { name: "Garlic Butter Naan", category: "Tandoor Breads", priceRupees: 69, dietaryType: "veg", prepTimeMinutes: 6, description: "Clay-oven leavened flatbread brushed with roasted garlic butter." },
      { name: "Laccha Paratha", category: "Tandoor Breads", priceRupees: 59, dietaryType: "veg", prepTimeMinutes: 6, description: "Multi-layered whole wheat crispy flatbread." },
      { name: "Mint Cucumber Cooler", category: "Mocktails", priceRupees: 139, dietaryType: "vegan", prepTimeMinutes: 4, description: "Chilled garden mint, lime, and crushed cucumber refresher." },
      { name: "Kesar Mango Lassi", category: "Mocktails", priceRupees: 149, compareAtRupees: 179, dietaryType: "veg", prepTimeMinutes: 4, description: "Thick Alphonso mango yogurt drink topped with saffron strands." },
    ],
    reviews: [
      { rating: 5, comment: "Dal Makhani and Garlic Naan were phenomenal. Zero waiting for waiters!" },
      { rating: 4, comment: "Fast kitchen service and clear Veg/Non-Veg markings on the QR menu." },
    ],
  },
  {
    slug: "demo-royal-courtyard-hotel",
    email: "demo.hotel@snaptech.digital",
    ownerName: "Meera Solanki",
    name: "Royal Courtyard Hotel",
    businessType: "hotel",
    planCode: "business_hotel",
    city: "Jodhpur",
    state: "Rajasthan",
    phone: "+91 98290 11003",
    promoBanner: "24×7 In-Room Dining · Scan for Housekeeping & Wake-up Requests",
    categories: ["Breakfast", "In-Room Dining", "Beverages", "Desserts"],
    qrResources: [
      { label: "Room 101", type: "room" },
      { label: "Room 102", type: "room" },
      { label: "Suite 201", type: "room" },
      { label: "Reception Desk", type: "reception" },
    ],
    dishes: [
      { name: "Executive Breakfast Platter", category: "Breakfast", priceRupees: 349, compareAtRupees: 399, dietaryType: "egg", prepTimeMinutes: 15, badgeLabel: "Popular", isFeatured: true, description: "Eggs to order, toasted multigrain, hash brown, and seasonal fruit." },
      { name: "Aloo Pyaaz Paratha Set", category: "Breakfast", priceRupees: 219, dietaryType: "veg", prepTimeMinutes: 12, description: "Two stuffed parathas served with fresh curd and mango pickle." },
      { name: "Club Chicken Sandwich", category: "In-Room Dining", priceRupees: 329, dietaryType: "non_veg", prepTimeMinutes: 14, isFeatured: true, description: "Triple-decker grilled sandwich with fries and coleslaw." },
      { name: "Veg Hakka Noodles", category: "In-Room Dining", priceRupees: 269, dietaryType: "vegan", prepTimeMinutes: 12, description: "Wok-tossed noodles with crisp bell peppers and soy glaze." },
      { name: "Masala Chai Flask", category: "Beverages", priceRupees: 159, dietaryType: "veg", prepTimeMinutes: 6, badgeLabel: "Guest Favorite", description: "Serves 2 cups — ginger-cardamom brewed Indian milk tea." },
      { name: "Fresh Watermelon Juice", category: "Beverages", priceRupees: 149, dietaryType: "vegan", prepTimeMinutes: 4, description: "Cold-pressed seasonal juice with zero added sugar." },
      { name: "Warm Gulab Jamun (2 pcs)", category: "Desserts", priceRupees: 129, compareAtRupees: 159, dietaryType: "veg", prepTimeMinutes: 5, description: "Soft khoya dumplings soaked in rose-cardamom syrup." },
      { name: "Saffron Phirni Bowl", category: "Desserts", priceRupees: 169, dietaryType: "veg", prepTimeMinutes: 4, description: "Chilled earthen-pot rice pudding garnished with pistachios." },
    ],
    reviews: [
      { rating: 5, comment: "Room 101 QR ordering + extra towel request worked seamlessly!" },
      { rating: 5, comment: "Best hotel room-service experience in Jodhpur." },
    ],
  },
  {
    slug: "demo-biryani-bowl-co",
    email: "demo.cloud@snaptech.digital",
    ownerName: "Rohan Verma",
    name: "Biryani & Bowl Co.",
    businessType: "cloud_kitchen",
    planCode: "professional",
    city: "Indore",
    state: "Madhya Pradesh",
    phone: "+91 98290 11004",
    promoBanner: "Flat 25% OFF on Combo Bowls · Express Dispatch in 15 mins!",
    categories: ["Dum Biryani", "Rice Bowls", "Sides & Kebabs", "Coolers"],
    qrResources: [
      { label: "Pickup Counter", type: "counter" },
      { label: "Main Menu", type: "menu" },
      { label: "Dispatch Desk", type: "counter" },
    ],
    dishes: [
      { name: "Hyderabadi Chicken Dum Biryani", category: "Dum Biryani", priceRupees: 289, compareAtRupees: 359, dietaryType: "non_veg", prepTimeMinutes: 12, badgeLabel: "Bestseller", isFeatured: true, description: "Aged basmati layered with spiced chicken, saffron, and mint." },
      { name: "Subz Nawabi Biryani", category: "Dum Biryani", priceRupees: 239, compareAtRupees: 299, dietaryType: "veg", prepTimeMinutes: 10, badgeLabel: "25% OFF", isFeatured: true, description: "Aromatic veg dum biryani served with mirchi salan and raita." },
      { name: "Paneer Butter Masala Bowl", category: "Rice Bowls", priceRupees: 219, dietaryType: "veg", prepTimeMinutes: 9, description: "Jeera rice topped with creamy paneer makhani and kachumber." },
      { name: "Egg Curry Power Bowl", category: "Rice Bowls", priceRupees: 199, dietaryType: "egg", prepTimeMinutes: 10, description: "Two boiled eggs simmered in homestyle masala over steamed rice." },
      { name: "Crispy Hara Bhara Kebab", category: "Sides & Kebabs", priceRupees: 169, dietaryType: "veg", prepTimeMinutes: 8, description: "Spinach and green pea patties served with mint chutney." },
      { name: "Burhani Garlic Raita", category: "Sides & Kebabs", priceRupees: 79, dietaryType: "veg", prepTimeMinutes: 2, description: "Chilled yogurt tempered with toasted garlic and cumin." },
      { name: "Masala Jeera Soda", category: "Coolers", priceRupees: 69, dietaryType: "vegan", prepTimeMinutes: 2, description: "Fizzy spiced cumin digestive cooler." },
      { name: "Cold Rose Milk", category: "Coolers", priceRupees: 99, dietaryType: "veg", prepTimeMinutes: 2, description: "Chilled milk blended with fragrant Damask rose syrup." },
    ],
    reviews: [
      { rating: 5, comment: "Super quick pickup counter flow and piping hot dum biryani." },
      { rating: 4, comment: "Great value combo bowls and accurate prep-time estimates." },
    ],
  },
  {
    slug: "demo-sugar-crust-bakehouse",
    email: "demo.bakery@snaptech.digital",
    ownerName: "Ananya Desai",
    name: "Sugar Crust Bakehouse",
    businessType: "bakery",
    planCode: "free",
    city: "Ahmedabad",
    state: "Gujarat",
    phone: "+91 98290 11005",
    promoBanner: "Buy 2 Pastries Get 1 Cookie Free · Eggless Celebration Cakes!",
    categories: ["Pastries", "Cakes (500g)", "Savories", "Thick Shakes"],
    qrResources: [
      { label: "Bakery Counter", type: "counter" },
      { label: "Main Menu", type: "menu" },
      { label: "Cake Display QR", type: "menu" },
    ],
    dishes: [
      { name: "Belgian Truffle Pastry", category: "Pastries", priceRupees: 129, compareAtRupees: 159, dietaryType: "veg", prepTimeMinutes: 2, badgeLabel: "Bestseller", isFeatured: true, description: "Eggless dark chocolate sponge layered with silky ganache." },
      { name: "Biscoff Cheesecake Slice", category: "Pastries", priceRupees: 199, dietaryType: "veg", prepTimeMinutes: 2, badgeLabel: "Trending", isFeatured: true, description: "No-bake Lotus Biscoff cream cheese slice on biscuit crust." },
      { name: "Dutch Chocolate Cake (500g)", category: "Cakes (500g)", priceRupees: 549, compareAtRupees: 649, dietaryType: "veg", prepTimeMinutes: 10, description: "Rich 100% eggless celebration cake ready for pickup." },
      { name: "Red Velvet Cream Cake (500g)", category: "Cakes (500g)", priceRupees: 599, dietaryType: "veg", prepTimeMinutes: 10, description: "Velvety cocoa sponge frosted with whipped cream cheese." },
      { name: "Cheesy Corn Puff", category: "Savories", priceRupees: 69, dietaryType: "veg", prepTimeMinutes: 4, description: "Flaky oven-baked puff filled with sweet corn and mozzarella." },
      { name: "Garlic Herb Bread Loaf", category: "Savories", priceRupees: 119, dietaryType: "vegan", prepTimeMinutes: 5, description: "Soft crusty loaf infused with roasted garlic and rosemary." },
      { name: "KitKat Crunch Shake", category: "Thick Shakes", priceRupees: 169, dietaryType: "veg", prepTimeMinutes: 4, description: "Chilled chocolate ice cream shake loaded with wafer crunch." },
      { name: "Blueberry Blast Shake", category: "Thick Shakes", priceRupees: 179, dietaryType: "veg", prepTimeMinutes: 4, description: "Creamy compote-blended berry shake topped with cream." },
    ],
    reviews: [
      { rating: 5, comment: "Finally a clean eggless bakery menu — ordered our birthday cake in 1 min!" },
      { rating: 5, comment: "Biscoff cheesecake is heavenly." },
    ],
  },
  {
    slug: "demo-lakeview-retreat-resort",
    email: "demo.resort@snaptech.digital",
    ownerName: "Kabir Singhania",
    name: "Lakeview Retreat Resort",
    businessType: "resort",
    planCode: "business_hotel",
    city: "Mount Abu",
    state: "Rajasthan",
    phone: "+91 98290 11006",
    promoBanner: "Sunset Grill Live 6 PM · Scan from Poolside or Villa!",
    categories: ["Poolside Bites", "Sunset Grill", "Signature Drinks", "Desserts"],
    qrResources: [
      { label: "Villa 01", type: "room" },
      { label: "Pool Cabana 4", type: "table" },
      { label: "Garden Deck 2", type: "table" },
      { label: "Reception Desk", type: "reception" },
    ],
    dishes: [
      { name: "Wood-Fired Margherita", category: "Poolside Bites", priceRupees: 379, compareAtRupees: 449, dietaryType: "veg", prepTimeMinutes: 14, badgeLabel: "Popular", isFeatured: true, description: "Hand-stretched crust with San Marzano sauce and fresh basil." },
      { name: "Loaded Nachos Grande", category: "Poolside Bites", priceRupees: 289, dietaryType: "veg", prepTimeMinutes: 8, description: "Tortilla chips topped with salsa, jalapeños, and warm queso." },
      { name: "Herb Grilled Chicken Platter", category: "Sunset Grill", priceRupees: 489, dietaryType: "non_veg", prepTimeMinutes: 18, badgeLabel: "Chef Special", isFeatured: true, description: "Flame-charred chicken breast with sautéed veggies and mash." },
      { name: "Tandoori Malai Broccoli", category: "Sunset Grill", priceRupees: 329, dietaryType: "veg", prepTimeMinutes: 14, description: "Smoky charred florets glazed in spiced cashew cream." },
      { name: "Tropical Sunset Mocktail", category: "Signature Drinks", priceRupees: 219, compareAtRupees: 259, dietaryType: "vegan", prepTimeMinutes: 5, badgeLabel: "New", description: "Layered passionfruit, pineapple, and grenadine spritzer." },
      { name: "Fresh Tender Coconut", category: "Signature Drinks", priceRupees: 129, dietaryType: "vegan", prepTimeMinutes: 2, description: "Chilled natural coconut water served poolside." },
      { name: "Tiramisu Jar", category: "Desserts", priceRupees: 269, dietaryType: "egg", prepTimeMinutes: 3, description: "Espresso-soaked sponge layered with mascarpone mousse." },
      { name: "Sizzling Brownie & Vanilla", category: "Desserts", priceRupees: 249, dietaryType: "egg", prepTimeMinutes: 7, description: "Hot skillet brownie crowned with vanilla scoop and fudge." },
    ],
    reviews: [
      { rating: 5, comment: "Ordered wood-fired pizza right from Pool Cabana 4 — unbelievable UX!" },
      { rating: 5, comment: "Luxury resort feel, zero app download required for guests." },
    ],
  },
];
