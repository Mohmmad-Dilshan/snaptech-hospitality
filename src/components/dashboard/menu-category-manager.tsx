"use client";

import { useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  Layers,
  Loader2,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import {
  createMenuCategoryAction,
  deleteMenuCategoryAction,
  renameMenuCategoryAction,
  reorderMenuCategoriesAction,
  toggleMenuCategoryActiveAction,
  type ActionResult,
} from "@/modules/menu/actions";
import type { MenuCategorySummary } from "@/modules/menu/categories";

interface MenuCategoryManagerProps {
  readonly categories: readonly MenuCategorySummary[];
}

function noticeClass(ok: boolean): string {
  return ok
    ? "border-success/25 bg-success/10 text-success"
    : "border-danger/25 bg-danger/10 text-danger";
}

export function MenuCategoryManager({ categories }: MenuCategoryManagerProps) {
  const [busy, startTransition] = useTransition();
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [feedback, setFeedback] = useState<ActionResult | null>(null);

  const runAction = (fn: () => Promise<ActionResult>, onSuccess?: () => void) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      setFeedback(res);
      if (res.ok && onSuccess) {
        onSuccess();
      }
    });
  };

  const handleAdd = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newName.trim();
    if (trimmed.length < 2) {
      setFeedback({ ok: false, message: "Enter at least 2 characters for the category name." });
      return;
    }
    runAction(() => createMenuCategoryAction(trimmed), () => setNewName(""));
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= categories.length) return;
    const nextOrder = [...categories];
    const [moved] = nextOrder.splice(index, 1);
    if (!moved) return;
    nextOrder.splice(target, 0, moved);
    runAction(() => reorderMenuCategoriesAction(nextOrder.map((c) => c.id)));
  };

  const handleSaveRename = (categoryId: string) => {
    const trimmed = editName.trim();
    if (trimmed.length < 2) {
      setFeedback({ ok: false, message: "Category name must be at least 2 characters." });
      return;
    }
    runAction(() => renameMenuCategoryAction(categoryId, trimmed), () => {
      setEditingId(null);
      setEditName("");
    });
  };

  return (
    <div className="space-y-4">
      {/* Add Category Card */}
      <div className="surface-panel rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <FolderPlus className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-foreground">Create Menu Category</h2>
            <p className="text-xs text-muted">
              Organize dishes like Starters, Main Course, Beverages, Desserts. Order here controls
              how sections appear on your customer QR menu.
            </p>
          </div>
        </div>

        <form onSubmit={handleAdd} className="flex flex-col gap-2.5 sm:flex-row">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={60}
            placeholder="e.g. Mocktails, Wood-Fired Pizza, Combos..."
            className="input-field min-w-0 flex-1"
          />
          <button type="submit" disabled={busy} className="btn-primary shrink-0 !px-5">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Add Category
          </button>
        </form>
      </div>

      {feedback && (
        <output
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-semibold ${noticeClass(feedback.ok)}`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-bold underline underline-offset-2"
          >
            Dismiss
          </button>
        </output>
      )}

      {/* Existing Categories List */}
      <div className="surface-panel rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-bold text-foreground">
            Your Categories{" "}
            <span className="text-xs font-semibold text-muted tabular-nums">
              ({categories.length})
            </span>
          </h3>
          <span className="text-[11px] text-muted">Top category shows first on QR menu</span>
        </div>

        {categories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 text-center">
            <Layers className="mx-auto h-6 w-6 text-muted/60" />
            <p className="mt-2 text-sm font-semibold text-foreground">No categories yet</p>
            <p className="mt-1 text-xs text-muted">
              Create your first category above, or add a dish directly in Menu Items.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {categories.map((cat, idx) => {
              const isEditing = editingId === cat.id;
              const dishNoun = cat.itemCount === 1 ? "dish" : "dishes";
              return (
                <div
                  key={cat.id}
                  className={`flex flex-col gap-3 rounded-2xl border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    cat.isActive
                      ? "border-border bg-background/40"
                      : "border-warning/30 bg-warning/[0.04] opacity-85"
                  }`}
                >
                  {/* Row 1: Order index + full readable category name + count badge */}
                  <div className="flex min-w-0 items-center gap-3 sm:flex-1">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-xs font-bold text-muted tabular-nums">
                      {idx + 1}
                    </span>

                    {isEditing ? (
                      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          maxLength={60}
                          aria-label={`Rename ${cat.name}`}
                          className="input-field !h-9 w-full flex-1 !py-1.5 !text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSaveRename(cat.id)}
                            className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 sm:flex-none"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted hover:text-foreground"
                            aria-label="Cancel rename"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex min-w-0 flex-1 items-center justify-between gap-2 sm:justify-start">
                        <p className="min-w-0 break-words text-sm font-bold leading-snug text-foreground">
                          {cat.name}
                        </p>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="whitespace-nowrap rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-muted tabular-nums">
                            {cat.itemCount} {dishNoun}
                          </span>
                          {!cat.isActive && (
                            <span className="whitespace-nowrap rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-bold text-foreground">
                              Hidden on QR
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Row 2 on mobile (inline right on desktop): Reorder + Visible + Rename + Delete */}
                  {!isEditing && (
                    <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy || idx === 0}
                          aria-label={`Move ${cat.name} up`}
                          onClick={() => handleMove(idx, -1)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:text-foreground disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busy || idx === categories.length - 1}
                          aria-label={`Move ${cat.name} down`}
                          onClick={() => handleMove(idx, 1)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:text-foreground disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(() => toggleMenuCategoryActiveAction(cat.id, !cat.isActive))
                          }
                          className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                            cat.isActive
                              ? "border-success/25 bg-success/10 text-success hover:bg-success/20"
                              : "border-border bg-surface text-muted hover:text-foreground"
                          }`}
                        >
                          {cat.isActive ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                          <span>{cat.isActive ? "Visible" : "Hidden"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`Rename ${cat.name}`}
                          onClick={() => {
                            setEditingId(cat.id);
                            setEditName(cat.name);
                            setFeedback(null);
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-50"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Rename</span>
                        </button>

                        <button
                          type="button"
                          disabled={busy || cat.itemCount > 0}
                          title={
                            cat.itemCount > 0
                              ? "Move or delete dishes inside this category before deleting"
                              : "Delete empty category"
                          }
                          aria-label={`Delete ${cat.name}`}
                          onClick={() => runAction(() => deleteMenuCategoryAction(cat.id))}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:border-danger/35 hover:text-danger disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
