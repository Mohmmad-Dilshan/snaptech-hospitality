import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildOrderedCategoryNames,
  groupItemsByCategory,
  sortMenuCategories,
} from "../src/modules/menu/categories.ts";

describe("menu categories grouping and sorting", () => {
  it("groups items by category in sort_order then alphabetical order", () => {
    const groups = groupItemsByCategory([
      { name: "Gulab Jamun", categoryName: "Desserts", categorySortOrder: 2 },
      { name: "Paneer Tikka", categoryName: "Starters", categorySortOrder: 0 },
      { name: "Cold Coffee", categoryName: "Beverages", categorySortOrder: 1 },
      { name: "Spring Roll", categoryName: "Starters", categorySortOrder: 0 },
    ]);

    assert.deepEqual(
      groups.map((g) => ({ name: g.name, count: g.items.length })),
      [
        { name: "Starters", count: 2 },
        { name: "Beverages", count: 1 },
        { name: "Desserts", count: 1 },
      ],
    );
  });

  it("builds ordered category filter counts respecting sort_order", () => {
    const pills = buildOrderedCategoryNames([
      { name: "C", categoryName: "Main Course", categorySortOrder: 1 },
      { name: "A", categoryName: "Starters", categorySortOrder: 0 },
      { name: "B", categoryName: "Main Course", categorySortOrder: 1 },
    ]);

    assert.deepEqual(pills, [
      { name: "Starters", count: 1, sortOrder: 0 },
      { name: "Main Course", count: 2, sortOrder: 1 },
    ]);
  });

  it("sorts category summaries by sortOrder then name", () => {
    const sorted = sortMenuCategories([
      { id: "2", name: "Soups", sortOrder: 0, isActive: true, itemCount: 2 },
      { id: "1", name: "Beverages", sortOrder: 1, isActive: true, itemCount: 3 },
      { id: "3", name: "Appetizers", sortOrder: 0, isActive: false, itemCount: 0 },
    ]);

    assert.deepEqual(
      sorted.map((c) => c.name),
      ["Appetizers", "Soups", "Beverages"],
    );
  });
});
