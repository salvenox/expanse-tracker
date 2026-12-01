import { useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { X, ArrowRight, Plus } from "lucide-react"

import type { UserProfile, Expense } from "@/types/profile"
import { saveProfile } from "@/lib/storage"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export function AddExpenseDrawer({
  profile,
  setProfile,
  onClose,
  onExpenseAdded,
  initialDate,
}: {
  profile: UserProfile
  setProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>
  onClose: () => void
  onExpenseAdded: () => void
  initialDate?: string | null
}) {
  const [open, setOpen] = useState(true)
  const [form, setForm] = useState({
    category: "",
    item: "",
    quantity: 1,
    unitPrice: 0,
    total: 0,
    date: initialDate || new Date().toISOString().slice(0, 10),
    entryMode: "unit" as "unit" | "direct",
  })
  const [categories, setCategories] = useState<string[]>(profile.spendingCategories || [])
  const [newCategory, setNewCategory] = useState("")
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false)
  const [error, setError] = useState("")

  const setField = (key: string, value: unknown) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const addCategory = () => {
    const trimmed = newCategory.trim()
    if (!trimmed || categories.includes(trimmed)) return
    const updated = [...categories, trimmed]
    setCategories(updated)
    setNewCategory("")
    setShowNewCategoryInput(false)
    setField("category", trimmed)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    const category = form.category.trim()
    const item = form.item.trim()
    const quantity = Math.max(1, Number(form.quantity) || 1)
    const unitPrice = Number(form.unitPrice) || 0
    const total =
      form.entryMode === "direct"
        ? Number(form.total) || 0
        : unitPrice * quantity

    if (!category) {
      setError("Please select a category")
      return
    }
    if (!item) {
      setError("Please enter what you spent on")
      return
    }
    if (total <= 0) {
      setError("Total amount must be greater than 0")
      return
    }

    const expense: Expense = {
      id: crypto.randomUUID?.() ?? `exp_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      date: form.date || new Date().toISOString().slice(0, 10),
      item,
      category,
      quantity,
      unitPrice,
      total,
      createdAt: new Date().toISOString(),
    }

    try {
      saveProfile({
        ...profile,
        expenses: [expense, ...(profile.expenses || [])],
      })
      setProfile((prev) => ({
        ...prev!,
        expenses: [expense, ...(prev!.expenses || [])],
      }))
      onExpenseAdded()
      setOpen(false)
    } catch {
      setError("Unable to save. Storage may be full.")
    }
  }

  if (!open) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-60 overflow-y-auto flex items-center justify-center p-4 sm:p-6"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 bg-black/35 backdrop-blur-xs"
          onClick={() => {
            setOpen(false)
            onClose()
          }}
        />
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          className="relative z-50 my-auto max-h-[90vh] overflow-y-auto w-full max-w-lg bg-[var(--ea-surface)] text-[var(--ea-ink)] border-[var(--ea-border)] rounded-[32px] shadow-2xl p-6 mb-4 filter-none backdrop-filter-none"
        >
          <div className="flex items-baseline justify-between mb-6">
            <div>
              <h2 className="font-display font-black text-2xl text-ink tracking-tight">
                Log Expense
              </h2>
              <p className="text-sm text-ink-muted font-sans mt-1">
                Record your daily spend
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setOpen(false)
                onClose()
              }}
              className="p-1.5 text-ink-muted hover:text-accent"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-lg border border-accent bg-accent/10 p-3 text-accent text-sm font-mono">
                {error}
              </div>
            )}

            {/* Category */}
            <div className="flex flex-col gap-1.5">
              <Label>Category</Label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <Button
                    key={cat}
                    type="button"
                    variant="outline"
                    onClick={() => setField("category", cat)}
                    className={cn(
                      "text-xs px-3 py-2 font-medium border-border",
                      form.category === cat
                        ? "bg-accent text-page border-transparent"
                        : "bg-surface text-ink hover:bg-surface/80 hover:border-accent/50"
                    )}
                  >
                    {cat}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowNewCategoryInput(true)}
                  className="text-xs px-3 py-2 font-medium border-border bg-surface text-ink hover:bg-surface/80 hover:border-accent/50"
                >
                  <Plus className="h-3 w-3 mr-1.5" /> New Category
                </Button>
              </div>
              {showNewCategoryInput && (
                <div className="mt-2 flex items-end gap-2">
                  <Input
                    placeholder="New category name"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="flex-1 form-input-fernly"
                    onKeyDown={(e) => e.key === "Enter" && addCategory()}
                  />
                  <Button
                    type="button"
                    variant="accent"
                    onClick={addCategory}
                    className="px-4 py-2 text-xs"
                    disabled={
                      !newCategory.trim() || categories.includes(newCategory.trim())
                    }
                  >
                    Add
                  </Button>
                </div>
              )}
            </div>

            {/* Item */}
            <div className="flex flex-col gap-1.5">
              <Label>Item</Label>
              <Input
                placeholder="What did you spend on?"
                value={form.item}
                onChange={(e) => setField("item", e.target.value)}
                className="form-input-fernly"
                error={Boolean(form.item.trim() === "")}
              />
            </div>

            {/* Quantity */}
            <div className="flex flex-col gap-1.5">
              <Label>Quantity</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setField("quantity", Math.max(1, form.quantity - 1))}
                  className="w-10 h-10 p-0 font-mono text-accent border-border hover:border-accent hover:text-accent"
                >
                  −
                </Button>
                <span className="font-mono text-lg font-medium text-ink w-10 text-center tabular-nums">
                  {form.quantity}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setField("quantity", form.quantity + 1)}
                  className="w-10 h-10 p-0 font-mono text-accent border-border hover:border-accent hover:text-accent"
                >
                  +
                </Button>
              </div>
              <p className="text-[0.65rem] font-sans text-ink-muted">units / items</p>
            </div>

            {/* Amount */}
            <div className="flex flex-col gap-1.5">
              <Label>Amount</Label>
              <div className="flex items-center gap-1.5 mb-1">
                <Button
                  type="button"
                  variant={form.entryMode === "unit" ? "accent" : "outline"}
                  onClick={() =>
                    setField(
                      "entryMode",
                      form.entryMode === "unit" ? "direct" : "unit"
                    )
                  }
                  className="px-3 py-1.5 text-xs font-display"
                >
                  {form.entryMode === "unit" ? "Price × Qty" : "Enter Total"}
                </Button>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-lg text-ink-muted">
                  ₹
                </span>
                <Input
                  type="number"
                  placeholder={form.entryMode === "unit" ? "Unit Price" : "Total Amount"}
                  value={
                    form.entryMode === "unit"
                      ? String(form.unitPrice)
                      : String(form.total)
                  }
                  onChange={
                    form.entryMode === "unit"
                      ? (e) =>
                          setField(
                            "unitPrice",
                            Number(e.target.value) || 0
                          )
                      : (e) => setField("total", Number(e.target.value) || 0)
                  }
                  className={cn(
                    "form-input-fernly pl-10 tabular-nums",
                    form.entryMode === "unit"
                      ? form.unitPrice <= 0
                        ? "error"
                        : ""
                      : form.total <= 0
                        ? "error"
                        : ""
                  )}
                  error={form.entryMode === "unit" ? form.unitPrice <= 0 : form.total <= 0}
                />
              </div>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="font-mono text-xs text-ink-muted">Total:</span>
                <span className="font-mono text-sm font-medium text-accent tabular-nums">
                  ₹{form.total}
                </span>
              </div>
            </div>

            {/* Date */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline gap-1">
                <Label>Date</Label>
                <span className="text-[0.65rem] font-mono text-ink-muted">YYYY-MM-DD</span>
              </div>
              <div className="relative">
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setField("date", e.target.value)}
                  className="form-input-fernly font-sans text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setField("date", new Date().toISOString().slice(0, 10))}
                  className="text-xs px-3 py-2 font-medium border-border bg-surface text-ink hover:bg-accent hover:text-page rounded-full"
                >
                  Today
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const d = new Date()
                    d.setDate(d.getDate() - 1)
                    setField("date", d.toISOString().slice(0, 10))
                  }}
                  className="text-xs px-3 py-2 font-medium border-border bg-surface text-ink hover:bg-accent hover:text-page rounded-full"
                >
                  Yesterday
                </Button>
              </div>
            </div>

            <div className="mt-8">
              <Button
                type="submit"
                variant="default"
                className="w-full font-display py-3.5"
              >
                Add Expense →
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
