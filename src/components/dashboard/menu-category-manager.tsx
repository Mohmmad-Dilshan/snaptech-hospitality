"use client";

import { useState, useTransition } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { AppModal, ConfirmDeleteModal } from "@/components/shared/app-modal";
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

function CategoryRow({
  cat,
  idx,
  total,
  busy,
  onMove,
  onToggleActive,
  onEdit,
  onDelete,
}: Readonly<{
  cat: MenuCategorySummary;
  idx: number;
  total: number;
  busy: boolean;
  onMove: (delta: -1 | 1) => void;
  onToggleActive: () => void;
  onEdit: () => void;
  onDelete: () => void;
}>) {
  const dishNoun = cat.itemCount === 1 ? "dish" : "dishes";

  return (
    <div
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
      </div>

      {/* Row 2 on mobile (inline right on desktop): Reorder + Visible + Rename + Delete */}
      <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={busy || idx === 0}
            aria-label={`Move ${cat.name} up`}
            onClick={() => onMove(-1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:text-foreground disabled:opacity-35"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={busy || idx === total - 1}
            aria-label={`Move ${cat.name} down`}
            onClick={() => onMove(1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:text-foreground disabled:opacity-35"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={onToggleActive}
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
            onClick={onEdit}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-50"
          >
            <Pencil className="h-3 w-3" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            disabled={busy}
            aria-label={`Delete ${cat.name}`}
            onClick={onDelete}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface transition-colors disabled:opacity-40 ${
              cat.itemCount > 0
                ? "text-muted/50 hover:text-muted"
                : "text-muted hover:border-danger/35 hover:text-danger"
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function MenuCategoryManager({ categories }: MenuCategoryManagerProps) {
  const [busy, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<ActionResult | null>(null);

  // Modal states
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const [editingCat, setEditingCat] = useState<MenuCategorySummary | null>(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<MenuCategorySummary | null>(null);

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

  const openAddModal = () => {
    setNewName("");
    setAddError(null);
    setAddOpen(true);
  };

  const handleAddSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newName.trim();
    if (trimmed.length < 2) {
      setAddError("Enter at least 2 characters for the category name.");
      return;
    }
    setAddError(null);
    startTransition(async () => {
      const res = await createMenuCategoryAction(trimmed);
      if (!res.ok) {
        setAddError(res.message);
        return;
      }
      setFeedback(res);
      setNewName("");
      setAddOpen(false);
    });
  };

  const openEditModal = (cat: MenuCategorySummary) => {
    setEditName(cat.name);
    setEditError(null);
    setEditingCat(cat);
  };

  const handleRenameSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingCat) return;
    const trimmed = editName.trim();
    if (trimmed.length < 2) {
      setEditError("Category name must be at least 2 characters.");
      return;
    }
    setEditError(null);
    startTransition(async () => {
      const res = await renameMenuCategoryAction(editingCat.id, trimmed);
      if (!res.ok) {
        setEditError(res.message);
        return;
      }
      setFeedback(res);
      setEditingCat(null);
      setEditName("");
    });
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

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    runAction(
      () => deleteMenuCategoryAction(deleteTarget.id),
      () => setDeleteTarget(null),
    );
  };

  return (
    <div className="space-y-4">
      {/* Compact Header Card with + Add Category Popup Trigger */}
      <div className="surface-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Layers className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground">
              Categories{" "}
              <span className="text-xs font-semibold text-muted tabular-nums">
                ({categories.length})
              </span>
            </h2>
            <p className="text-xs text-muted">
              Top category shows first on your customer QR menu.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="btn-primary !h-9 w-full !px-4 !text-xs sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Add Category</span>
        </button>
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
        {categories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 px-4 text-center space-y-2.5">
            <Layers className="mx-auto h-7 w-7 text-muted/60" />
            <div>
              <p className="text-sm font-semibold text-foreground">No categories yet</p>
              <p className="mt-1 text-xs text-muted">
                Tap Add Category to organize Starters, Drinks, Combos &amp; Desserts.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="btn-primary !h-9 !px-4 !text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add First Category</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {categories.map((cat, idx) => (
              <CategoryRow
                key={cat.id}
                cat={cat}
                idx={idx}
                total={categories.length}
                busy={busy}
                onMove={(delta) => handleMove(idx, delta)}
                onToggleActive={() =>
                  runAction(() => toggleMenuCategoryActiveAction(cat.id, !cat.isActive))
                }
                onEdit={() => openEditModal(cat)}
                onDelete={() => setDeleteTarget(cat)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add Category Modal */}
      <AppModal
        open={addOpen}
        title="Add Menu Category"
        subtitle="Create a section like Starters, Mocktails, Main Course or Combos."
        onClose={() => setAddOpen(false)}
        maxWidth="sm"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          {addError && (
            <p
              role="alert"
              className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2 text-xs font-semibold text-danger"
            >
              {addError}
            </p>
          )}
          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Category Name</span>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={60}
              placeholder="e.g. Wood-Fired Pizza"
              className="input-field w-full"
            />
          </label>
          <div className="flex items-center justify-end gap-2 border-t border-border pt-3.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => setAddOpen(false)}
              className="btn-secondary !h-9 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-primary !h-9 !px-4 !text-xs disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              <span>Add Category</span>
            </button>
          </div>
        </form>
      </AppModal>

      {/* Edit / Rename Category Modal */}
      <AppModal
        open={Boolean(editingCat)}
        title="Edit Category"
        subtitle={editingCat ? `Renaming "${editingCat.name}" updates all dishes inside.` : undefined}
        onClose={() => setEditingCat(null)}
        maxWidth="sm"
      >
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          {editError && (
            <p
              role="alert"
              className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2 text-xs font-semibold text-danger"
            >
              {editError}
            </p>
          )}
          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>New Category Name</span>
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              maxLength={60}
              className="input-field w-full"
            />
          </label>
          <div className="flex items-center justify-end gap-2 border-t border-border pt-3.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditingCat(null)}
              className="btn-secondary !h-9 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-primary !h-9 !px-4 !text-xs disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </AppModal>

      {/* Delete Category Modal (or Cannot Delete notice on mobile) */}
      {deleteTarget && deleteTarget.itemCount > 0 ? (
        <AppModal
          open
          title="Cannot Delete Category"
          onClose={() => setDeleteTarget(null)}
          maxWidth="sm"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <AlertCircle className="h-5 w-5" />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">{deleteTarget.name}</p>
                <p className="text-xs leading-relaxed text-muted">
                  This category currently contains{" "}
                  <strong>
                    {deleteTarget.itemCount} {deleteTarget.itemCount === 1 ? "dish" : "dishes"}
                  </strong>
                  . Move or delete those dishes first, or tap <strong>Visible / Hidden</strong> to
                  hide this section from your QR menu.
                </p>
              </div>
            </div>
            <div className="flex justify-end border-t border-border pt-3.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn-primary !h-9 !px-4 !text-xs"
              >
                Got it
              </button>
            </div>
          </div>
        </AppModal>
      ) : (
        <ConfirmDeleteModal
          open={Boolean(deleteTarget)}
          title="Delete Category"
          itemName={deleteTarget?.name ?? ""}
          description="This empty category will be permanently removed from your menu builder."
          confirmLabel="Delete Category"
          busy={busy}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
