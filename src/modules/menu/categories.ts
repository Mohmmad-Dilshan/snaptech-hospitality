export interface MenuCategorySummary {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  itemCount: number;
}

export interface CategoryGroupedItems<T> {
  name: string;
  sortOrder: number;
  items: T[];
}

export function sortMenuCategories(
  categories: readonly MenuCategorySummary[],
): MenuCategorySummary[] {
  return [...categories].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
}

export function groupItemsByCategory<
  T extends { categoryName: string; categorySortOrder?: number },
>(items: readonly T[]): CategoryGroupedItems<T>[] {
  const map = new Map<string, CategoryGroupedItems<T>>();

  for (const item of items) {
    const order = item.categorySortOrder ?? 0;
    const existing = map.get(item.categoryName);
    if (existing) {
      existing.items.push(item);
      if (order < existing.sortOrder) {
        existing.sortOrder = order;
      }
    } else {
      map.set(item.categoryName, {
        name: item.categoryName,
        sortOrder: order,
        items: [item],
      });
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
}

export function buildOrderedCategoryNames<
  T extends { categoryName: string; categorySortOrder?: number },
>(items: readonly T[]): Array<{ name: string; count: number; sortOrder: number }> {
  return groupItemsByCategory(items).map((group) => ({
    name: group.name,
    count: group.items.length,
    sortOrder: group.sortOrder,
  }));
}
