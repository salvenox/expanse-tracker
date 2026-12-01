import { useState } from "react"
import { motion } from "motion/react"
import { X, ArrowRight, User, GraduationCap, Building2, CreditCard, ShoppingBag } from "lucide-react"

import { newProfile, type UserProfile } from "@/types/profile"
import { SOURCE_OF_MONEY_OPTIONS, CATEGORY_SUGGESTIONS } from "@/types/profile"
import { clearProfile } from "@/lib/storage"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

const SOURCE_ICONS: Record<string, React.ElementType> = {
  Parents: Building2,
  "Part-Time / Internship": CreditCard,
  Scholarship: GraduationCap,
  Freelancing: Building2,
  Other: ShoppingBag,
}

export function Onboarding({ onComplete }: { onComplete: (profile: UserProfile) => void }) {
  const [form, setForm] = useState<UserProfile>(newProfile())
  const [customCategory, setCustomCategory] = useState("")
  const [customSource, setCustomSource] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const setField = (updates: Partial<UserProfile>) =>
    setForm((prev) => ({ ...prev, ...updates }))

  const toggleCategory = (category: string) =>
    setForm((prev) => ({
      ...prev,
      spendingCategories: prev.spendingCategories.includes(category)
        ? prev.spendingCategories.filter((c) => c !== category)
        : [...prev.spendingCategories, category],
    }))

  const removeCategory = (category: string) =>
    setForm((prev) => ({
      ...prev,
      spendingCategories: prev.spendingCategories.filter((c) => c !== category),
    }))

  const addCustomCategory = () => {
    const trimmed = customCategory.trim()
    if (!trimmed || form.spendingCategories.includes(trimmed)) return
    setForm((prev) => ({ ...prev, spendingCategories: [...prev.spendingCategories, trimmed] }))
    setCustomCategory("")
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = "Full name is required"
    if (!form.studentLevel) next.studentLevel = "Select your student level"
    if (!form.sourceOfMoney) next.sourceOfMoney = "Select your source of money"
    if (!form.monthlyBudget || !(form.monthlyBudget > 0))
      next.monthlyBudget = "Enter a valid monthly budget"
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    const profile: UserProfile = {
      ...form,
      name: form.name.trim(),
      monthlyBudget: Number(form.monthlyBudget),
      createdAt: new Date().toISOString(),
    }
    onComplete(profile)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen w-full overflow-x-hidden flex items-center justify-center p-4 sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10"
      >
        <span className="inline-block px-3 py-1 rounded-full border border-border text-[0.65rem] font-display font-semibold tracking-wider text-ink/60 mb-4">
          Set up your ledger
        </span>
        <h1 className="font-display font-black text-[34px] md:text-[48px] tracking-[-0.035em] text-ink mb-3 leading-tight">
          Welcome to Pocket Ink
        </h1>
        <p className="text-sm text-ink-muted font-sans max-w-md mx-auto leading-relaxed">
          Build your student budget with warm ink on paper.
        </p>
      </motion.div>

      <Card className="w-full max-w-xl mx-auto rounded-[24px] overflow-hidden p-8 card-fernly-hover">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <div className="form-group-fernly">
            <Label>Full Name</Label>
            <div className="relative mt-1">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink/40" />
              <Input
                placeholder="Enter your full name"
                value={form.name}
                onChange={(e) => setField({ name: e.target.value })}
                className="w-full min-w-0 pl-10 error:border-accent form-input-fernly"
                error={Boolean(errors.name)}
              />
            </div>
            {errors.name && (
              <p className="mt-1 text-xs text-accent font-mono">{errors.name}</p>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <div className="form-group-fernly">
            <Label>Student Level</Label>
            <div className="mt-1 flex flex-col sm:flex-row gap-3 w-full">
              <Button
                type="button"
                variant="outline"
                onClick={() => setField({ studentLevel: "school" })}
                className={cn(
                  "flex-1 min-w-0 whitespace-nowrap px-4 py-3 text-sm font-medium rounded-full",
                  form.studentLevel === "school"
                    ? "bg-accent text-page border-transparent"
                    : "",
                  form.studentLevel !== "school" &&
                    "hover:bg-surface-muted hover:border-accent/50"
                )}
              >
                School Student
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setField({ studentLevel: "college" })}
                className={cn(
                  "flex-1 min-w-0 whitespace-nowrap px-4 py-3 text-sm font-medium rounded-full",
                  form.studentLevel === "college"
                    ? "bg-accent text-page border-transparent"
                    : "",
                  form.studentLevel !== "college" &&
                    "hover:bg-surface-muted hover:border-accent/50"
                )}
              >
                College Student
              </Button>
            </div>
            {errors.studentLevel && (
              <p className="mt-1 text-xs text-accent font-mono">{errors.studentLevel}</p>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-6"
        >
          <div className="form-group-fernly">
            <Label>Source of Money</Label>
            <div className="mt-1 grid grid-cols-2 md:grid-cols-3 gap-2">
              {SOURCE_OF_MONEY_OPTIONS.map((source) => {
                const active = form.sourceOfMoney === source
                const Icon = SOURCE_ICONS[source]
                return (
                  <Button
                    key={source}
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setCustomSource("")
                      setField({ sourceOfMoney: source })
                    }}
                    className={cn(
                      "flex flex-col items-center gap-1.5 px-3 py-3 text-[0.65rem] font-medium rounded-full",
                      active ? "bg-accent text-page border-transparent" : "",
                      !active && "hover:bg-surface-muted hover:border-accent/50"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {source}
                  </Button>
                )
              })}
            </div>
            {form.sourceOfMoney === "Other" && (
              <div className="mt-3 form-group-fernly">
                <Label>Please specify</Label>
                <Input
                  placeholder="e.g. Freelance design"
                  value={customSource}
                  onChange={(e) => {
                    setCustomSource(e.target.value)
                    setField({ sourceOfMoney: e.target.value })
                  }}
                  className="error:border-accent form-input-fernly"
                  error={Boolean(errors.sourceOfMoney)}
                />
              </div>
            )}
            {errors.sourceOfMoney && (
              <p className="mt-1 text-xs text-accent font-mono">{errors.sourceOfMoney}</p>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-6"
        >
          <div className="flex items-baseline gap-1 mb-1">
            <Label>Monthly Pocket Money</Label>
            <span className="font-mono text-base">₹</span>
          </div>
          <div className="relative mt-1">
            <Input
              type="number"
              placeholder="0"
              value={String(form.monthlyBudget)}
              onChange={(e) => setField({ monthlyBudget: Number(e.target.value) || 0 })}
              className="pl-10 form-input-fernly font-mono text-2xl font-medium tabular-nums"
              error={Boolean(errors.monthlyBudget)}
            />
            {errors.monthlyBudget && (
              <p className="mt-1 text-xs text-accent font-mono">{errors.monthlyBudget}</p>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="flex items-baseline gap-1 mb-2">
            <Label>Where You Spend</Label>
            <span className="text-[0.65rem] font-mono text-ink-muted">Categories</span>
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            {form.spendingCategories.map((category) => (
              <div
                key={category}
                onClick={() => toggleCategory(category)}
                className={cn(
                  "relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.65rem] font-medium transition-colors cursor-pointer",
                  form.spendingCategories.includes(category)
                    ? "border-accent bg-accent text-page"
                    : "border-border bg-surface text-ink hover:bg-surface/80 hover:border-accent/50"
                )}
              >
                {category}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    removeCategory(category)
                  }}
                  className="ml-1 p-0 text-ink/40 hover:text-accent"
                  aria-label={`Remove ${category}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <Input
              placeholder="Add a category…"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCustomCategory()}
              className="flex-1 form-input-fernly"
            />
            <Button
              type="button"
              variant="accent"
              onClick={addCustomCategory}
              className="px-4 py-2 text-xs rounded-full"
              disabled={submitting}
            >
              + Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="text-[0.65rem] font-medium text-ink-muted">Quick add:</span>
            {CATEGORY_SUGGESTIONS.map((suggestion) => (
              <Button
                key={suggestion}
                type="button"
                variant="outline"
                onClick={() => toggleCategory(suggestion)}
                className={cn(
                  "text-xs px-3 py-2 rounded-full",
                  form.spendingCategories.includes(suggestion)
                    ? "bg-accent text-page border-transparent"
                    : "border-border bg-surface text-ink hover:bg-surface/80 hover:border-accent/50"
                )}
              >
                {suggestion}
              </Button>
            ))}
          </div>
          <p className="mt-3 text-[0.65rem] font-sans text-ink-muted">
            You can add more categories anytime later.
          </p>
        </motion.div>
      </Card>

      <div className="flex flex-col sm:flex-row sm:items-end gap-3 justify-between mt-2">
        <Button type="submit" className="w-full sm:w-auto font-display py-2.5 rounded-full" disabled={submitting}>
          {submitting ? "Starting…" : "Start Tracking →"}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            if (window.confirm("Reset your profile?")) {
              clearProfile()
              setForm(newProfile())
              setCustomCategory("")
              setCustomSource("")
              setErrors({})
            }
          }}
          className="w-full sm:w-auto font-display py-2.5 rounded-full"
          disabled={submitting}
        >
          Reset Profile
        </Button>
      </div>
    </form>
  )
}
