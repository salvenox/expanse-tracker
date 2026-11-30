import { useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { Trash2, Plus, ArrowRight, X } from "lucide-react"

import type { UserProfile, StudentLevel } from "@/types/profile"
import { saveProfile, clearProfile } from "@/lib/storage"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function SettingsModal({
  profile,
  setProfile,
  isOpen,
  onClose,
  onResetUser,
}: {
  profile: UserProfile
  setProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>
  isOpen: boolean
  onClose: () => void
  onResetUser: () => void
}) {
  const [editing, setEditing] = useState({
    name: profile.name,
    studentLevel: profile.studentLevel,
    sourceOfMoney: profile.sourceOfMoney,
    monthlyBudget: String(profile.monthlyBudget),
  })
  const [categories, setCategories] = useState<string[]>(profile.spendingCategories || [])
  const [newCategory, setNewCategory] = useState("")
  const [confirmMode, setConfirmMode] = useState<"none" | "newMonth" | "resetUser">("none")
  const [errors, setErrors] = useState<Record<string, string>>({})

  const saveProfileChanges = () => {
    const next: Record<string, string> = {}
    if (!editing.name.trim()) next.name = "Full name is required"
    if (!editing.studentLevel) next.studentLevel = "Select student type"
    if (!editing.sourceOfMoney) next.sourceOfMoney = "Select source of money"
    const budget = Number(editing.monthlyBudget)
    if (!budget || budget <= 0) next.monthlyBudget = "Enter a valid budget"
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const nextProfile: UserProfile = {
      ...profile,
      name: editing.name.trim(),
      studentLevel: editing.studentLevel as StudentLevel,
      sourceOfMoney: editing.sourceOfMoney,
      monthlyBudget: budget,
      spendingCategories: categories,
      createdAt: profile.createdAt,
    }
    saveProfile(nextProfile)
    setProfile(nextProfile)
    onClose()
  }

  const startNewMonth = () => {
    const next: UserProfile = {
      ...profile,
      expenses: [],
      createdAt: new Date().toISOString(),
    }
    saveProfile(next)
    setProfile(next)
    setConfirmMode("none")
    onClose()
  }

  const resetUser = () => {
    clearProfile()
    onResetUser()
    onClose()
  }

  const addCategory = () => {
    const trimmed = newCategory.trim()
    if (!trimmed || categories.includes(trimmed)) return
    setCategories([...categories, trimmed])
    setNewCategory("")
  }

  const removeCategory = (cat: string) => {
    setCategories(categories.filter((c) => c !== cat))
  }

  const handleConfirm = (mode: "newMonth" | "resetUser") => {
    setConfirmMode(mode)
  }

  const cancelConfirm = () => setConfirmMode("none")

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose()
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-ink/50 backdrop-blur-sm"
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="w-full max-w-md bg-surface text-ink rounded-xl border border-border-muted p-8 shadow-2xl"
          >
            <div className="flex items-baseline justify-between mb-6">
              <div>
                <h2 className="font-display font-black text-xl text-ink tracking-tight">
                  Settings
                </h2>
                <p className="text-sm text-ink/60 font-sans mt-1">
                  Manage your profile & ledger
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  onClose()
                }}
                className="p-1 text-ink/40 hover:text-accent"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Confirmation overlays */}
            {confirmMode === "newMonth" && (
              <Card className="p-6 mb-6 card-hover border-accent bg-accent/5">
                <h3 className="font-display font-black text-lg text-accent mb-2">
                  Start New Month
                </h3>
                <p className="text-sm text-ink/70 mb-4">
                  This will clear all logged expenses but keep your profile,
                  budget, and categories. This cannot be undone.
                </p>
                <div className="flex gap-3">
                  <Button
                    variant="accent"
                    onClick={startNewMonth}
                    className="flex-1"
                  >
                    Clear Expenses
                  </Button>
                  <Button
                    variant="outline"
                    onClick={cancelConfirm}
                    className="flex-1 text-ink"
                  >
                    Cancel
                  </Button>
                </div>
              </Card>
            )}

            {confirmMode === "resetUser" && (
              <Card className="p-6 mb-6 card-hover border-accent bg-accent/5">
                <h3 className="font-display font-black text-lg text-accent mb-2">
                  Switch / Reset User
                </h3>
                <p className="text-sm text-ink/70 mb-4">
                  This will completely clear your profile and return to setup
                  for a brand-new user. This cannot be undone.
                </p>
                <div className="flex gap-3">
                  <Button
                    variant="accent"
                    onClick={resetUser}
                    className="flex-1"
                  >
                    Reset User
                  </Button>
                  <Button
                    variant="outline"
                    onClick={cancelConfirm}
                    className="flex-1 text-ink"
                  >
                    Cancel
                  </Button>
                </div>
              </Card>
            )}

            {!confirmMode && (
              <>
                {/* Profile Fields */}
                <Card className="p-6 mb-6 card-hover">
                  <h3 className="font-display font-black text-sm text-ink tracking-wider uppercase mb-4">
                    Profile
                  </h3>
                  <div className="space-y-4">
                    <div className="form-group">
                      <Label>Full Name</Label>
                      <Input
                        placeholder="Enter your full name"
                        value={editing.name}
                        onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                        error={Boolean(errors.name)}
                        className="error:border-accent form-input-focus"
                      />
                      {errors.name && (
                        <p className="mt-1 text-xs text-accent font-mono">{errors.name}</p>
                      )}
                    </div>
                    <div className="form-group">
                      <Label>Student Type</Label>
                      <div className="mt-2 flex gap-2">
                        {(["school", "college"] as const).map((level) => {
                          const active = editing.studentLevel === level
                          return (
                            <Button
                              key={level}
                              type="button"
                              variant="outline"
                              onClick={() =>
                                setEditing({ ...editing, studentLevel: level })
                              }
                              className={cn(
                                "flex-1 px-4 py-3 text-sm font-medium",
                                active
                                  ? "bg-accent text-page border-transparent"
                                  : "",
                                !active && "hover:bg-accent hover:text-page"
                              )}
                            >
                              {level === "school" ? "School Student" : "College Student"}
                            </Button>
                          )
                        })}
                        {errors.studentLevel && (
                          <p className="mt-2 text-xs text-accent font-mono">{errors.studentLevel}</p>
                        )}
                      </div>
                    </div>
                    <div className="form-group">
                      <Label>Source of Money</Label>
                      <Input
                        placeholder="e.g. Parents, Part-Time"
                        value={editing.sourceOfMoney}
                        onChange={(e) => setEditing({ ...editing, sourceOfMoney: e.target.value })}
                        error={Boolean(errors.sourceOfMoney)}
                        className="error:border-accent form-input-focus"
                      />
                      {errors.sourceOfMoney && (
                        <p className="mt-1 text-xs text-accent font-mono">{errors.sourceOfMoney}</p>
                      )}
                    </div>
                    <div className="flex items-baseline gap-2 form-group">
                      <Label>Monthly Budget</Label>
                      <span className="font-mono text-base">₹</span>
                    </div>
                    <div className="relative mt-2">
                      <Input
                        type="number"
                        placeholder="0"
                        value={editing.monthlyBudget}
                        onChange={(e) =>
                          setEditing({ ...editing, monthlyBudget: e.target.value })
                        }
                        error={Boolean(errors.monthlyBudget)}
                        className="font-mono text-2xl font-medium pl-8 error:border-accent form-input-focus"
                      />
                      {errors.monthlyBudget && (
                        <p className="mt-1 text-xs text-accent font-mono">{errors.monthlyBudget}</p>
                      )}
                    </div>
                  </div>
                  <div className="mt-4">
                    <Button
                      type="button"
                      variant="default"
                      onClick={saveProfileChanges}
                      className="w-full font-display py-2.5"
                    >
                      Save Changes
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </Card>

                {/* Categories */}
                <Card className="p-6 mb-6 card-hover">
                  <div className="flex items-baseline justify-between mb-4">
                    <h3 className="font-display font-black text-sm text-ink tracking-wider uppercase">
                      Saved Categories
                    </h3>
                    <span className="text-[0.7rem] font-sans text-ink/50">
                      Add or remove categories
                    </span>
                  </div>
                  <div className="space-y-2">
                    {categories.map((cat) => (
                      <div
                        key={cat}
                        className="flex items-center justify-between gap-2 rounded-sm border border-border-muted bg-transparent px-3 py-2 text-sm font-sans text-ink hover:bg-surface/50 transition-colors"
                      >
                        <span>{cat}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => removeCategory(cat)}
                          className="p-1 text-ink/40 hover:text-accent"
                          aria-label={`Remove ${cat}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                    <div className="flex items-end gap-2">
                      <Input
                        placeholder="Add category…"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && addCategory()}
                        className="flex-1 form-input-focus"
                      />
                      <Button
                        type="button"
                        variant="accent"
                        onClick={addCategory}
                        className="px-4 py-2 text-xs"
                        disabled={!newCategory.trim() || categories.includes(newCategory.trim())}
                      >
                        <Plus className="mr-1 h-3 w-3" /> Add
                      </Button>
                    </div>
                  </div>
                </Card>

                {/* Reset Controls */}
                <Card className="p-6 card-hover">
                  <h3 className="font-display font-black text-sm text-ink tracking-wider uppercase mb-4">
                    Reset Controls
                  </h3>
                  <div className="space-y-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleConfirm("newMonth")}
                      className="w-full text-left px-4 py-3 text-sm font-sans text-ink border-border-muted hover:bg-accent hover:text-page hover:border-accent"
                    >
                      Start New Month (Clear Expenses)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleConfirm("resetUser")}
                      className="w-full text-left px-4 py-3 text-sm font-sans text-ink border-border-muted hover:bg-accent hover:text-page hover:border-accent"
                    >
                      Switch / Reset User
                    </Button>
                  </div>
                </Card>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
