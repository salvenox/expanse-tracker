import { useState, useMemo, useCallback, useEffect } from "react"
import { motion } from "motion/react"
import { Trash2, Plus, ArrowRight, User, Calendar, List, Download, Settings, RotateCcw } from "lucide-react"

import type { UserProfile, Expense, Inflow } from "@/types/profile"
import { saveProfile, clearProfile } from "@/lib/storage"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { CalendarView } from "./CalendarView"
import { SettingsModal } from "./SettingsModal"

export function Dashboard({
  profile,
  setProfile,
  onReset,
}: {
  profile: UserProfile
  setProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>
  onReset: () => void
}) {
  const [expenses, setExpenses] = useState<Expense[]>(profile.expenses)
  const [categories, setCategories] = useState<string[]>(profile.spendingCategories || [])
  const [inflows, setInflows] = useState<Inflow[]>(profile.inflows || [])
  const [activeView, setActiveView] = useState<"ledger" | "calendar">("ledger")
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false)
  const [showInflowForm, setShowInflowForm] = useState(false)
  const [addError, setAddError] = useState("")

  // Form state
  const [form, setForm] = useState({
    category: "",
    item: "",
    quantity: 1,
    unitPrice: 0,
    total: 0,
    date: new Date().toISOString().slice(0, 10),
    entryMode: "unit" as "unit" | "direct",
  })
  const [newCategory, setNewCategory] = useState("")

  // Inflow form state
  const [inflowForm, setInflowForm] = useState({
    source: "",
    amount: 0,
    date: new Date().toISOString().slice(0, 10),
  })

  // Sync local state when profile prop changes
  useEffect(() => {
    setExpenses(profile.expenses || [])
    setCategories(profile.spendingCategories || [])
    setInflows(profile.inflows || [])
  }, [profile])

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.total, 0),
    [expenses]
  )
  const totalExtraIncome = useMemo(
    () => inflows.reduce((sum, i) => sum + i.amount, 0),
    [inflows]
  )
  const totalAvailableFunds = profile.monthlyBudget + totalExtraIncome
  const remainingBalance = totalAvailableFunds - totalSpent
  const isLowBalance =
    remainingBalance < 0 ||
    (totalAvailableFunds > 0 &&
      remainingBalance < totalAvailableFunds * 0.2)

  // Wise Pace / Safe Daily Spend
  const daysInMonth = useMemo(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  }, [])
  const daysRemaining = useMemo(() => {
    const now = new Date()
    const today = now.getDate()
    const total = daysInMonth
    return Math.max(1, total - today + 1)
  }, [daysInMonth])
  const safeDailySpend = remainingBalance / daysRemaining

  const sortedExpenses = useMemo(
    () => [...expenses].sort((a, b) => b.date.localeCompare(a.date)),
    [expenses]
  )

  const save = useCallback(
    (next: UserProfile) => {
      saveProfile(next)
      setProfile(next)
    },
    [setProfile]
  )

  const setField = useCallback((key: string, value: unknown) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }, [])

  const addCategory = useCallback(() => {
    const trimmed = newCategory.trim()
    if (!trimmed || categories.includes(trimmed)) return
    const updatedCategories = [...categories, trimmed]
    setCategories(updatedCategories)
    setNewCategory("")
    setShowNewCategoryInput(false)
    setField("category", trimmed)
    save({
      ...profile,
      spendingCategories: updatedCategories,
    })
  }, [newCategory, categories, profile, save, setField])

  const addExpense = useCallback(() => {
    setAddError("")

    const category = form.category.trim()
    const item = form.item.trim()
    const quantity = Math.max(1, Number(form.quantity) || 1)
    const unitPrice = Number(form.unitPrice) || 0
    const total =
      form.entryMode === "direct"
        ? Number(form.total) || 0
        : unitPrice * quantity

    if (!category) {
      setAddError("Please select a category")
      return
    }
    if (!item) {
      setAddError("Please enter what you spent on")
      return
    }
    if (total <= 0) {
      setAddError("Total amount must be greater than 0")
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

    setExpenses((prev) => [expense, ...prev])

    try {
      save({
        ...profile,
        expenses: [expense, ...(profile.expenses || [])],
      })
    } catch {
      setAddError("Unable to save. Storage may be full.")
      return
    }

    // Reset only item and amount; keep quantity at 1 and date intact for rapid multi-entry
    setForm((prev) => ({
      ...prev,
      item: "",
      unitPrice: 0,
      total: 0,
    }))
    setShowNewCategoryInput(false)
  }, [form, profile, save])

  const deleteExpense = useCallback((id: string) => {
    const newExpenses = expenses.filter((e) => e.id !== id)
    setExpenses(newExpenses)
    save({
      ...profile,
      expenses: newExpenses,
    })
  }, [profile, save, expenses])

  const addInflow = useCallback(() => {
    setAddError("")

    const source = inflowForm.source.trim()
    const amount = Number(inflowForm.amount) || 0
    const date = inflowForm.date || new Date().toISOString().slice(0, 10)

    if (!source) {
      setAddError("Please enter a source (e.g. Gift, Freelance)")
      return
    }
    if (amount <= 0) {
      setAddError("Amount must be greater than 0")
      return
    }

    const inflow: Inflow = {
      id: crypto.randomUUID?.() ?? `inf_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      date,
      source,
      amount,
      createdAt: new Date().toISOString(),
    }

    setInflows((prev) => [inflow, ...prev])

    try {
      save({
        ...profile,
        inflows: [inflow, ...(profile.inflows || [])],
      })
    } catch {
      setAddError("Unable to save. Storage may be full.")
      return
    }

    // Reset only source and amount; keep date intact for rapid multi-entry
    setInflowForm((prev) => ({
      ...prev,
      source: "",
      amount: 0,
    }))
    setShowInflowForm(false)
  }, [inflowForm, profile, save])

  const deleteInflow = useCallback((id: string) => {
    const newInflows = inflows.filter((i) => i.id !== id)
    setInflows(newInflows)
    save({
      ...profile,
      inflows: newInflows,
    })
  }, [profile, save, inflows])

  const handleUnitPriceChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = Number(e.target.value) || 0
      setField("unitPrice", val)
      if (form.entryMode === "unit") {
        setField("total", val * form.quantity)
      }
    },
    [form.entryMode, form.quantity, setField]
  )

  const handleQuantityChange = useCallback(
    (delta: number) => {
      const next = Math.max(1, form.quantity + delta)
      setField("quantity", next)
      if (form.entryMode === "unit") {
        setField("total", form.unitPrice * next)
      }
    },
    [form.quantity, form.unitPrice, form.entryMode, setField]
  )

  const handleTotalChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setField("total", Number(e.target.value) || 0)
    },
    [setField]
  )

  const toggleEntryMode = useCallback(() => {
    setField("entryMode", form.entryMode === "unit" ? "direct" : "unit")
    if (form.entryMode === "unit") {
      setField("total", form.unitPrice * form.quantity)
    }
  }, [form.entryMode, form.unitPrice, form.quantity, setField])

  const handleSwitchUser = useCallback(() => {
    if (window.confirm("Switch / Reset User?")) {
      clearProfile()
      onReset()
    }
  }, [onReset])

  const exportCSV = useCallback(() => {
    const rows = [
      "Date,Type,Item/Source,Category,Quantity,Unit Price,Total Amount (₹)",
    ]
    profile.expenses.forEach((e) => {
      rows.push(
        `${e.date},Expense,"${e.item}","${e.category}",${e.quantity},${e.unitPrice},-${e.total}`
      )
    })
    profile.inflows.forEach((i) => {
      rows.push(
        `${i.date},Inflow,"${i.source}",-,-,-,+${i.amount}`
      )
    })
    const csvContent = rows.join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute("download", `pocket-ink-ledger-${profile.name.toLowerCase().replace(/\s+/g, "-")}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [profile])

  const onLogExpenseForDate = useCallback(
    (date: string) => {
      setActiveView("ledger")
      setField("date", date)
    },
    [setField]
  )

  return (
    <div className="bg-page text-ink min-h-screen">
      {/* Top Navigation */}
      <motion.nav
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-40 border-b border-border-muted bg-page/90 backdrop-blur-md"
      >
        <div className="mx-auto max-w-2xl px-6 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="font-display font-black text-xl md:text-2xl tracking-tighter text-ink">
                {profile.name}
              </span>
              <span className="text-xs font-display font-semibold text-ink/40 tracking-tighter uppercase">· Ledger</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-border-muted px-3 py-1.5 text-[0.65rem] font-display font-semibold text-ink/60">
                <User className="h-3 w-3" />
                {profile.studentLevel === "school" ? "School" : "College"} Student
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-border-muted px-3 py-1.5 text-[0.65rem] font-display font-semibold text-ink/60">
                {profile.sourceOfMoney}
              </span>
              <Button
                variant="outline"
                onClick={() => setSettingsOpen(true)}
                className="text-xs px-3 py-1.5 font-display border-border-muted hover:border-accent hover:text-accent"
              >
                <Settings className="ml-1.5 h-3 w-3" /> Settings
              </Button>
              <Button
                variant="outline"
                onClick={handleSwitchUser}
                className="text-xs px-3 py-1.5 font-display border-accent text-accent hover:bg-accent hover:text-page"
              >
                <RotateCcw className="ml-1.5 h-3 w-3" /> Switch User
              </Button>
            </div>
          </div>
        </div>
      </motion.nav>

      <main className="mx-auto max-w-2xl px-6 py-10">
        {/* View Switcher */}
        <div className="flex items-center gap-2 mb-8">
          <Button
            type="button"
            variant={activeView === "ledger" ? "accent" : "outline"}
            onClick={() => setActiveView("ledger")}
            className={cn(
              "pill-tab flex-1 px-4 py-2.5",
              activeView === "ledger" ? "pill-tab-active" : "pill-tab-inactive"
            )}
          >
            <List className="mr-2 h-3 w-3" /> Daily Ledger
          </Button>
          <Button
            type="button"
            variant={activeView === "calendar" ? "accent" : "outline"}
            onClick={() => setActiveView("calendar")}
            className={cn(
              "pill-tab flex-1 px-4 py-2.5",
              activeView === "calendar" ? "pill-tab-active" : "pill-tab-inactive"
            )}
          >
            <Calendar className="mr-2 h-3 w-3" /> Calendar & Insights
          </Button>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-10">
          <Card className="p-6 metric-primary">
            <p className="text-xs font-display font-semibold text-ink/50 tracking-wider uppercase">
              Total Available Funds
            </p>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="font-mono text-2xl font-medium text-ink">₹</span>
              <span className="font-mono text-3xl font-black text-ink">
                {totalAvailableFunds}
              </span>
            </div>
            <p className="text-[0.65rem] font-sans text-ink/50 mt-2">
              Fixed: ₹{profile.monthlyBudget} · Extra: ₹{totalExtraIncome}
            </p>
          </Card>
          <Card className="p-6 metric-success">
            <p className="text-xs font-display font-semibold text-ink/50 tracking-wider uppercase">
              Total Spent
            </p>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="font-mono text-2xl font-medium text-ink">₹</span>
              <span className="font-mono text-3xl font-black text-ink">
                {totalSpent}
              </span>
            </div>
          </Card>
          <Card
            className={cn(
              "p-6",
              isLowBalance ? "metric-warning" : "metric-primary"
            )}
          >
            <div className="flex items-baseline gap-1 mb-1">
              <span className="text-xs font-display font-semibold text-ink/50 tracking-wider uppercase">
                Remaining Balance
              </span>
              {isLowBalance && (
                <span className="ml-2 badge badge-low-balance">
                  Low Balance
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="font-mono text-2xl font-medium text-ink">₹</span>
              <span className="font-mono text-3xl font-black text-ink">
                {remainingBalance}
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-1">
                <span className="font-mono text-xs text-ink/50">Safe Daily Spend:</span>
                <span className="font-mono text-sm font-medium text-accent">
                  ₹{safeDailySpend.toFixed(0)}
                </span>
                <span className="text-[0.65rem] font-sans text-ink/40 ml-1">
                  /day ({daysRemaining} days left)
                </span>
              </div>
            </div>
          </Card>
          <Card className="p-6 metric-primary">
            <p className="text-xs font-display font-semibold text-ink/50 tracking-wider uppercase">
              Source Breakdown
            </p>
            <div className="space-y-2 mt-2">
              <div className="flex justify-between items-baseline">
                <span className="font-sans text-sm text-ink/70">Fixed Budget</span>
                <span className="font-mono text-sm font-medium text-ink">₹{profile.monthlyBudget}</span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="font-sans text-sm text-ink/70">Extra Money</span>
                <span className="font-mono text-sm font-medium text-accent">₹{totalExtraIncome}</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-border-muted">
                <span className="font-sans text-xs font-semibold text-ink/50 uppercase tracking-wider">Available</span>
                <span className="font-mono text-sm font-bold text-ink">₹{totalAvailableFunds}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* View Content */}
        {activeView === "ledger" ? (
          <>
            {/* Expense Log Form */}
            <Card className="p-8 mb-10 card-hover">
              <form onSubmit={(e) => { e.preventDefault(); addExpense() }} className="space-y-6">
                <div className="section-header">
                  <h2 className="section-title">Log Daily Expense</h2>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowInflowForm((prev) => !prev)}
                      className="px-4 py-2 text-xs font-display tracking-tight border-accent text-accent"
                    >
                      <Plus className="mr-1.5 h-3 w-3" /> Add Money
                    </Button>
                    {sortedExpenses.length > 0 || inflows.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={exportCSV}
                        className="px-4 py-2 text-xs font-display tracking-tight border-border-muted hover:border-accent hover:text-accent"
                      >
                        <Download className="mr-2 h-3 w-3" /> Export CSV
                      </Button>
                    )}
                  </div>
                </div>

                {addError && (
                  <div className="rounded-lg border border-accent bg-accent/10 p-3 text-accent text-sm font-mono">
                    {addError}
                  </div>
                )}

                {showInflowForm && (
                  <div className="rounded-xl border border-border-muted bg-surface p-5">
                    <h3 className="font-display font-black text-sm text-ink tracking-wider uppercase mb-3">
                      + Add Money
                    </h3>
                    <div
                      onSubmit={(e) => e.preventDefault()}
                      className="grid grid-cols-1 md:grid-cols-3 gap-4"
                    >
                      <div className="form-group">
                        <Label>Source / Note</Label>
                        <Input
                          placeholder="e.g. Gift, Freelance, Refund"
                          value={inflowForm.source}
                          onChange={(e) =>
                            setInflowForm({ ...inflowForm, source: e.target.value })
                          }
                          className="error:border-accent form-input-focus"
                          error={Boolean(!inflowForm.source.trim() && inflowForm.source.length > 0)}
                        />
                      </div>
                      <div className="form-group">
                        <Label>Amount (₹)</Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-lg text-ink/60">
                            ₹
                          </span>
                          <Input
                            type="number"
                            placeholder="0"
                            value={String(inflowForm.amount)}
                            onChange={(e) =>
                              setInflowForm({ ...inflowForm, amount: Number(e.target.value) || 0 })
                            }
                            className="font-mono text-lg font-medium pl-8 error:border-accent form-input-focus"
                            error={Boolean(Number(inflowForm.amount) <= 0)}
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <Label>Date</Label>
                        <Input
                          type="date"
                          value={inflowForm.date}
                          onChange={(e) =>
                            setInflowForm({ ...inflowForm, date: e.target.value })
                          }
                          className="font-sans text-sm form-input-focus"
                        />
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="accent"
                          onClick={addInflow}
                          className="font-display"
                        >
                          Add Money →
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => setShowInflowForm(false)}
                          className="ml-3 font-display text-ink/60 hover:text-accent"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {/* Category Selector */}
                  <div className="form-group">
                    <Label>Category</Label>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((cat) => (
                        <Button
                          key={cat}
                          type="button"
                          variant="outline"
                          onClick={() => setField("category", cat)}
                          className={cn(
                            "text-xs px-3 py-2 font-medium",
                            form.category === cat
                              ? "bg-accent text-page border-transparent"
                              : "border-border-muted bg-surface text-ink hover:bg-accent hover:text-page"
                          )}
                        >
                          {cat}
                        </Button>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowNewCategoryInput(true)}
                        className="text-xs px-3 py-2 font-medium"
                      >
                        <Plus className="h-3 w-3 mr-1" /> New Category
                      </Button>
                    </div>
                    {showNewCategoryInput && (
                      <div className="mt-2 flex items-end gap-2">
                        <Input
                          placeholder="New category name"
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value)}
                          className="flex-1 form-input-focus"
                          onKeyDown={(e) => e.key === "Enter" && addCategory()}
                        />
                        <Button
                          type="button"
                          variant="accent"
                          onClick={addCategory}
                          className="px-3 py-1.5 text-xs"
                          disabled={
                            !newCategory.trim() ||
                            categories.includes(newCategory.trim())
                          }
                        >
                          Add
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Item / Expense Name */}
                  <div className="form-group">
                    <Label>Item</Label>
                    <Input
                      placeholder="What did you spend on?"
                      value={form.item}
                      onChange={(e) => setField("item", e.target.value)}
                      className="error:border-accent form-input-focus"
                      error={Boolean(form.item.trim() === "")}
                    />
                  </div>

                  {/* Quantity Counter */}
                  <div className="form-group">
                    <Label>Quantity</Label>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleQuantityChange(-1)}
                        className="h-10 w-10 p-0 font-mono text-accent border-border-muted hover:border-accent hover:text-accent"
                      >
                        −
                      </Button>
                      <span className="font-mono text-lg font-medium text-ink w-8 text-center">
                        {form.quantity}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleQuantityChange(1)}
                        className="h-10 w-10 p-0 font-mono text-accent border-border-muted hover:border-accent hover:text-accent"
                      >
                        +
                      </Button>
                    </div>
                    <p className="text-[0.7rem] font-sans text-ink/50">
                      units / items
                    </p>
                  </div>

                  {/* Amount / Entry Mode */}
                  <div className="form-group">
                    <Label>Amount</Label>
                    <div className="flex items-center gap-2 mb-2">
                      <Button
                        type="button"
                        variant={form.entryMode === "unit" ? "accent" : "outline"}
                        onClick={toggleEntryMode}
                        className="px-3 py-1.5 text-xs font-display"
                      >
                        {form.entryMode === "unit" ? "Price × Qty" : "Enter Total"}
                      </Button>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-lg text-ink/60">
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
                            ? handleUnitPriceChange
                            : handleTotalChange
                        }
                        className={cn(
                          "font-mono text-lg font-medium pl-8 form-input-focus",
                          form.entryMode === "unit"
                            ? "error:border-accent"
                            : ""
                        )}
                        error={
                          form.entryMode === "unit"
                            ? Boolean(form.unitPrice <= 0)
                            : Boolean(form.total <= 0)
                        }
                      />
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="font-mono text-xs text-ink/50">Total:</span>
                      <span className="font-mono text-sm font-medium text-accent">
                        ₹{form.total}
                      </span>
                    </div>
                  </div>

                  {/* Date Selector */}
                  <div className="form-group">
                    <Label>Date</Label>
                    <Input
                      type="date"
                      value={form.date}
                      onChange={(e) => setField("date", e.target.value)}
                      className="font-sans text-sm form-input-focus"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <Button
                    type="submit"
                    variant="default"
                    className="w-full font-display py-3"
                  >
                    Add Expense →
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
                </form>
            </Card>

            {/* Recent Transactions Ledger */}
            <Card className="p-8 mb-10 card-hover">
              <div className="section-header">
                <h2 className="section-title">Recent Transactions</h2>
              </div>

              {sortedExpenses.length === 0 && inflows.length === 0 ? (
                <div className="empty-state">
                  <p className="text-ink/50 font-sans">No transactions yet.</p>
                  <p className="text-[0.7rem] font-sans text-ink/40 mt-1">
                    Log your first expense or add money above.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border-muted">
                        <th className="pb-3 text-[0.7rem] font-display font-semibold text-ink/50 tracking-wider uppercase">
                          Date
                        </th>
                        <th className="pb-3 text-[0.7rem] font-display font-semibold text-ink/50 tracking-wider uppercase">
                          Item / Source
                        </th>
                        <th className="pb-3 text-[0.7rem] font-display font-semibold text-ink/50 tracking-wider uppercase">
                          Type
                        </th>
                        <th className="pb-3 text-[0.7rem] font-display font-semibold text-ink/50 tracking-wider uppercase text-right">
                          Qty
                        </th>
                        <th className="pb-3 text-[0.7rem] font-display font-semibold text-ink/50 tracking-wider uppercase text-right">
                          Amount
                        </th>
                        <th className="pb-3 text-[0.7rem] font-display font-semibold text-ink/50 tracking-wider uppercase text-right">
                          &nbsp;
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* Combined activities sorted by date */}
                      {[
                        ...expenses.map((e) => ({
                          ...e,
                          type: "expense" as const,
                          sortKey: e.date,
                        })),
                        ...inflows.map((i) => ({
                          ...i,
                          type: "inflow" as const,
                          sortKey: i.date,
                        })),
                      ]
                        .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
                        .map((activity) => {
                          if (activity.type === "expense") {
                            return (
                              <tr
                                key={activity.id}
                                className="table-row"
                              >
                                <td className="py-4 font-sans text-sm text-ink/70">
                                  {activity.date}
                                </td>
                                <td className="py-4 font-sans text-sm text-ink">
                                  {activity.item}
                                </td>
                                <td className="py-4">
                                  <span className="badge badge-category">
                                    {activity.category}
                                  </span>
                                </td>
                                <td className="py-4 text-right">
                                  <span className="font-mono text-sm font-medium text-ink">
                                    ×{activity.quantity}
                                  </span>
                                </td>
                                <td className="py-4 text-right">
                                  <span className="font-mono text-sm font-medium text-accent">
                                    -₹{activity.total}
                                  </span>
                                </td>
                                <td className="py-4 text-right">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => deleteExpense(activity.id)}
                                    className="p-1 text-ink/40 hover:text-accent"
                                    aria-label={`Delete ${activity.item}`}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </td>
                              </tr>
                            )
                          }
                          return (
                            <tr
                              key={activity.id}
                              className="table-row"
                            >
                              <td className="py-4 font-sans text-sm text-ink/70">
                                {activity.date}
                              </td>
                              <td className="py-4 font-sans text-sm text-ink">
                                {activity.source}
                              </td>
                              <td className="py-4">
                                <span className="badge badge-inflow">
                                  Inflow
                                </span>
                              </td>
                              <td className="py-4 text-right">
                                <span className="font-mono text-sm font-medium text-ink/40">
                                  –
                                </span>
                              </td>
                              <td className="py-4 text-right">
                                <span className="font-mono text-sm font-medium text-accent">
                                  +₹{activity.amount}
                                </span>
                              </td>
                              <td className="py-4 text-right">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={() => deleteInflow(activity.id)}
                                  className="p-1 text-ink/40 hover:text-accent"
                                  aria-label={`Delete ${activity.source}`}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </td>
                            </tr>
                          )
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        ) : (
          <CalendarView
            profile={profile}
            setProfile={setProfile}
            onReset={onReset}
            onLogExpenseForDate={onLogExpenseForDate}
          />
        )}
        <SettingsModal
          profile={profile}
          setProfile={setProfile}
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          onResetUser={onReset}
        />
      </main>
    </div>
  )
}
