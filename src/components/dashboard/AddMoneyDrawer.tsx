import { useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { X, ArrowRight } from "lucide-react"

import type { UserProfile, Inflow } from "@/types/profile"
import { saveProfile } from "@/lib/storage"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function AddMoneyDrawer({
  profile,
  setProfile,
  onClose,
  onInflowAdded,
}: {
  profile: UserProfile
  setProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>
  onClose: () => void
  onInflowAdded: () => void
}) {
  const [open, setOpen] = useState(true)
  const [form, setForm] = useState({
    source: "",
    amount: 0,
    date: new Date().toISOString().slice(0, 10),
  })
  const [error, setError] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    const source = form.source.trim()
    const amount = Number(form.amount) || 0
    const date = form.date || new Date().toISOString().slice(0, 10)

    if (!source) {
      setError("Please enter a source (e.g. Gift, Freelance)")
      return
    }
    if (amount <= 0) {
      setError("Amount must be greater than 0")
      return
    }

    const inflow: Inflow = {
      id: crypto.randomUUID?.() ?? `inf_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      date,
      source,
      amount,
      createdAt: new Date().toISOString(),
    }

    try {
      saveProfile({
        ...profile,
        inflows: [inflow, ...(profile.inflows || [])],
      })
      setProfile((prev) => ({
        ...prev!,
        inflows: [inflow, ...(prev!.inflows || [])],
      }))
      onInflowAdded()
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
          className="relative z-50 my-auto max-h-[90vh] overflow-y-auto w-full max-w-md bg-[var(--ea-surface)] text-[var(--ea-ink)] border-[var(--ea-border)] rounded-[32px] shadow-2xl p-6 mb-4 filter-none backdrop-filter-none"
        >
          <div className="flex items-baseline justify-between mb-6">
            <div>
              <h2 className="font-display font-black text-2xl text-ink tracking-tight">
                Add Money
              </h2>
              <p className="text-sm text-ink-muted font-sans mt-1">
                Record extra income received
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

            {/* Source */}
            <div className="flex flex-col gap-1.5">
              <Label>Source / Note</Label>
              <Input
                placeholder="e.g. Gift, Freelance, Refund"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className="form-input-fernly"
                error={Boolean(!form.source.trim() && form.source.length > 0)}
              />
            </div>

            {/* Amount */}
            <div className="flex flex-col gap-1.5">
              <Label>Amount (₹)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-lg text-ink-muted">
                  ₹
                </span>
                <Input
                  type="number"
                  placeholder="0"
                  value={String(form.amount)}
                  onChange={(e) =>
                    setForm({ ...form, amount: Number(e.target.value) || 0 })
                  }
                  className="form-input-fernly pl-10 tabular-nums font-mono text-lg font-medium"
                  error={Boolean(Number(form.amount) <= 0)}
                />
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
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="form-input-fernly font-sans text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setForm({ ...form, date: new Date().toISOString().slice(0, 10) })}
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
                    setForm({ ...form, date: d.toISOString().slice(0, 10) })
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
                variant="accent"
                className="w-full font-display py-3.5"
              >
                Add Money →
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
