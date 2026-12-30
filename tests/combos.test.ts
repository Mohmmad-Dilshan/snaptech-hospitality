import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildComboDescription,
  computeComboRegularMinorUnits,
  inferComboDietaryType,
  isComboMenuItem,
} from "../src/modules/menu/combos.ts";

describe("combo offer helpers", () => {
  const burger = {
    id: "1",
    name: "Crispy Burger",
    basePriceMinorUnits: 19900,
    dietaryType: "veg",
    categoryName: "Burgers",
    badgeLabel: null,
  };
  const chicken = {
    id: "2",
    name: "Chicken Wings",
    basePriceMinorUnits: 24900,
    dietaryType: "non_veg",
    categoryName: "Starters",
    badgeLabel: null,
  };
  const coke = {
    id: "3",
    name: "Cold Drink",
    basePriceMinorUnits: 7900,
    dietaryType: "vegan",
    categoryName: "Drinks",
    badgeLabel: null,
  };

  it("detects combo items by badge or category name", () => {
    assert.equal(isComboMenuItem({ badgeLabel: "COMBO", categoryName: "Specials" }), true);
    assert.equal(isComboMenuItem({ badgeLabel: null, categoryName: "Combos & Offers" }), true);
    assert.equal(isComboMenuItem({ badgeLabel: "BESTSELLER", categoryName: "Burgers" }), false);
  });

  it("infers dietary type conservatively across bundled dishes", () => {
    assert.equal(inferComboDietaryType([{ item: coke, qty: 2 }]), "vegan");
    assert.equal(
      inferComboDietaryType([{ item: burger, qty: 1 }, { item: coke, qty: 1 }]),
      "veg",
    );
    assert.equal(
      inferComboDietaryType([{ item: burger, qty: 1 }, { item: chicken, qty: 1 }]),
      "non_veg",
    );
  });

  it("auto-sums regular MRP and builds readable included-items description", () => {
    const selections = [
      { item: burger, qty: 2 },
      { item: coke, qty: 1 },
    ];
    assert.equal(computeComboRegularMinorUnits(selections), 47700);
    assert.equal(
      buildComboDescription(selections, "Serves 2"),
      "Includes: 2× Crispy Burger + 1× Cold Drink. Serves 2",
    );
  });
});
