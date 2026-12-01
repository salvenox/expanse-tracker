import { useState, useMemo, useCallback, useEffect } from "react"
import { motion } from "motion/react"
import {
  Trash2,
  Plus,
  X,
  Calendar,
  List,
  Download,
  Settings,
  RotateCcw,
  Sun,
  Moon,
  BarChart3,
  Clock,
  Wallet,
  ChevronRight,
  ChevronLeft,
} from "lucide-react"

import type { UserProfile, Expense, Inflow } from "@/types/profile"
import { saveProfile, clearProfile } from "@/lib/storage"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { AddExpenseDrawer } from "./AddExpenseDrawer"
import { AddMoneyDrawer } from "./AddMoneyDrawer"
import { CalendarView } from "./CalendarView"
import { SettingsModal } from "./SettingsModal"

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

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
  const [inflows, setInflows] = useState<Inflow[]>(profile.inflows || [])
  const [activeView, setActiveView] = useState<"ledger" | "calendar">("ledger")
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [theme, setTheme] = useState("light")
  const [showAddExpense, setShowAddExpense] = useState(false)
  const [showAddMoney, setShowAddMoney] = useState(false)
  const [addExpenseInitialDate, setAddExpenseInitialDate] = useState<string | null>(null)
  const [editingDateId, setEditingDateId] = useState<string | null>(null)
  const [activeDate, setActiveDate] = useState(new Date().toISOString().slice(0, 10))
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  // Sync local state when profile prop changes
  useEffect(() => {
    setExpenses(profile.expenses || [])
    setInflows(profile.inflows || [])
  }, [profile])

  // Theme toggle
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"))
  }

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
  const budgetUsedPercent =
    totalAvailableFunds > 0 ? (totalSpent / totalAvailableFunds) * 100 : 0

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

  // Weekly data for bar chart
  const weeklySpending = useMemo(() => {
    const now = new Date()
    const todayIndex = now.getDay() // 0 = Sun
    const data = DAYS.map((_, i) => {
      const dayOffset = i - todayIndex
      const d = new Date()
      d.setDate(now.getDate() + dayOffset)
      const dateStr = d.toISOString().slice(0, 10)
      const dayTotal = expenses.reduce(
        (sum, e) => (e.date === dateStr ? sum + e.total : sum),
        0
      )
      return { day: DAYS[i], total: dayTotal }
    })
    return data
  }, [expenses])

  const maxWeeklySpend = Math.max(...weeklySpending.map((d) => d.total), 1)

  // Recent activity (combined expenses + inflows)
  const recentActivity = useMemo(() => {
    const combined = [
      ...expenses.map((e) => ({
        ...e,
        type: "expense" as const,
      })),
      ...inflows.map((i) => ({
        ...i,
        type: "inflow" as const,
      })),
    ]
    return combined.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
  }, [expenses, inflows])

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

  const deleteExpense = useCallback((id: string) => {
    const newExpenses = expenses.filter((e) => e.id !== id)
    setExpenses(newExpenses)
    save({
      ...profile,
      expenses: newExpenses,
    })
  }, [profile, save, expenses])

  const deleteInflow = useCallback((id: string) => {
    const newInflows = inflows.filter((i) => i.id !== id)
    setInflows(newInflows)
    save({
      ...profile,
      inflows: newInflows,
    })
  }, [profile, save, inflows])

  const changeEntryDate = useCallback(
    (id: string, type: "expense" | "inflow", newDate: string) => {
      if (type === "expense") {
        const newExpenses = expenses.map((e) =>
          e.id === id ? { ...e, date: newDate } : e
        )
        setExpenses(newExpenses)
        save({
          ...profile,
          expenses: newExpenses,
        })
      } else {
        const newInflows = inflows.map((i) =>
          i.id === id ? { ...i, date: newDate } : i
        )
        setInflows(newInflows)
        save({
          ...profile,
          inflows: newInflows,
        })
      }
      setEditingDateId(null)
    },
    [profile, save, expenses, inflows]
  )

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

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const getCategoryColor = (category: string) => {
    const colors = [
      "bg-blue-100 text-blue-700 border-blue-200",
      "bg-teal-100 text-teal-700 border-teal-200",
      "bg-orange-100 text-orange-700 border-orange-200",
      "bg-purple-100 text-purple-700 border-purple-200",
      "bg-rose-100 text-rose-700 border-rose-200",
      "bg-amber-100 text-amber-700 border-amber-200",
      "bg-indigo-100 text-indigo-700 border-indigo-200",
      "bg-cyan-100 text-cyan-700 border-cyan-200",
    ]
    let hash = 0
    for (let i = 0; i < category.length; i++) {
      hash = category.charCodeAt(i) + ((hash << 5) - hash)
    }
    return colors[Math.abs(hash) % colors.length]
  }

  return (
    <div className="bg-page text-ink min-h-screen selection:bg-accent/30">
      {/* Top Navigation Bar */}
      <motion.nav
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-4 z-40 mb-6"
      >
        <div className="mx-auto max-w-2xl px-6">
          <div className="rounded-[22px] border border-border bg-surface/95 backdrop-blur-md shadow-fernly p-1">
            <div className="flex items-center justify-between px-4 py-3">
              {/* Left: Logo + Search */}
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-page font-display font-bold text-sm shadow-sm">
                  <Plus className="h-4 w-4" />
                </div>
                <div className="flex-1 max-w-xs">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search expenses & inflows…"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full rounded-full bg-surface-muted border border-border px-4 py-1.5 text-[0.75rem] font-sans text-ink placeholder:text-ink/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
                    />
                    {showSearch && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setSearchQuery("")
                          setShowSearch(false)
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink/40 hover:text-accent"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Icon Buttons */}
              <div className="flex items-center gap-2">
                {/* Theme */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                  title={theme === "light" ? "Theme: switch to dark" : "Theme: switch to light"}
                  className='w-10 h-10 flex-none inline-flex items-center justify-center rounded-full border border-[#E3E7E4] bg-[#FDFDFC] text-[#131A15] [data-theme="dark"]:text-[#E7EEE9] shrink-0 px-0 py-0 transition-all duration-200 hover:bg-[#E3E7E4]/50'
                >
                  {theme === "light" ? (
                    <Moon className='w-4 h-4 shrink-0 text-[#131A15] [data-theme="dark"]:text-[#E7EEE9]' />
                  ) : (
                    <Sun className='w-4 h-4 shrink-0 text-[#1D7347] [data-theme="dark"]:text-[#E7EEE9]' />
                  )}
                </Button>

                {/* CSV Export */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={exportCSV}
                  aria-label="Export CSV"
                  title="CSV"
                  className='w-10 h-10 flex-none inline-flex items-center justify-center rounded-full border border-[#E3E7E4] bg-[#FDFDFC] text-[#131A15] [data-theme="dark"]:text-[#E7EEE9] shrink-0 px-0 py-0 transition-all duration-200 hover:bg-[#E3E7E4]/50'
                >
                  <Download className='w-4 h-4 shrink-0 text-[#131A15] [data-theme="dark"]:text-[#E7EEE9]' />
                </Button>

                {/* Switch User */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSwitchUser}
                  aria-label="Switch user"
                  title="Switch"
                  className='w-10 h-10 flex-none inline-flex items-center justify-center rounded-full border border-[#1D7347] bg-[#FDFDFC] text-[#1D7347] [data-theme="dark"]:text-[#E7EEE9] shrink-0 px-0 py-0 transition-all duration-200 hover:bg-[#E3E7E4]/50'
                >
                  <RotateCcw className='w-4 h-4 shrink-0 text-[#1D7347] [data-theme="dark"]:text-[#E7EEE9]' />
                </Button>

                {/* Settings */}
                <div className="relative">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSettingsOpen(true)}
                    aria-label="Settings"
                    title="Settings"
                    className='w-10 h-10 flex-none inline-flex items-center justify-center rounded-full border border-[#E3E7E4] bg-[#FDFDFC] text-[#131A15] [data-theme="dark"]:text-[#E7EEE9] shrink-0 px-0 py-0 transition-all duration-200 hover:bg-[#E3E7E4]/50'
                  >
                    <Settings className='w-4 h-4 shrink-0 text-[#131A15] [data-theme="dark"]:text-[#E7EEE9]' />
                  </Button>
                  <div className="absolute -right-1 -bottom-1 w-5 h-5 rounded-full border-2 border-surface bg-[#fbbf24] flex items-center justify-center text-[0.6rem] font-black text-ink shadow-sm">
                    {getInitials(profile.name)}
                  </div>
                {/* Active Date Selector */}
                <div className='flex items-center gap-2 rounded-full border border-[#E3E7E4] bg-[#FDFDFC] px-2 py-1 [data-theme="dark"]:border-[#243029] [data-theme="dark"]:bg-[#172019]'>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      const d = new Date(activeDate)
                      d.setDate(d.getDate() - 1)
                      setActiveDate(d.toISOString().slice(0, 10))
                    }}
                    className="p-1 text-ink/60 hover:text-accent shrink-0"
                    aria-label="Previous day"
                  >
                    <ChevronLeft className='h-3 w-3 shrink-0 text-ink [data-theme="dark"]:text-[#E7EEE9]' />
                  </Button>
                  <span className='text-xs font-display font-medium text-ink whitespace-nowrap shrink-0 [data-theme="dark"]:text-[#E7EEE9]'>
                    {activeDate}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      const d = new Date(activeDate)
                      d.setDate(d.getDate() + 1)
                      setActiveDate(d.toISOString().slice(0, 10))
                    }}
                    className="p-1 text-ink/60 hover:text-accent shrink-0"
                    aria-label="Next day"
                  >
                    <ChevronRight className='h-3 w-3 shrink-0 text-ink [data-theme="dark"]:text-[#E7EEE9]' />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setActiveDate(new Date().toISOString().slice(0, 10))}
                    className="p-1 text-accent shrink-0"
                    aria-label="Today"
                  >
                    Today
                  </Button>
                </div>
              </div>
              </div>
            </div>
          </div>
        </div>
      </motion.nav>

      <main className="mx-auto max-w-2xl px-6 py-4 mb-24">
        {/* Page Title Row & Dual Pill CTAs */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-8">
          <div className="flex-1">
            <h1 className="font-display font-black text-[34px] md:text-[40px] tracking-[-0.035em] text-ink mb-1.5 leading-tight">
              Dashboard
            </h1>
            <p className="text-sm text-ink-muted font-sans leading-relaxed">
              Track your pocket money, extra inflows, and daily spend in one calm place.
            </p>
          </div>
          <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
            <Button
              type="button"
              variant="accent"
              onClick={() => setShowAddExpense(true)}
              className="w-full md:w-auto rounded-full bg-gradient-to-b from-[#1d7347] to-[#0d3521] text-page font-display font-semibold text-sm px-6 py-2.5 shadow-sm hover:shadow-md"
            >
              <Plus className="h-4 w-4 mr-2" /> Add Expense
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddMoney(true)}
              className="w-full md:w-auto rounded-full border-2 border-[0D3521] bg-surface text-ink font-display font-semibold text-sm px-6 py-2.5 hover:bg-[0D3521] hover:text-page transition-all"
            >
              <Plus className="h-4 w-4 mr-2" /> Add Money
            </Button>
          </div>
        </div>

        {/* Row 1 — 4 Bento KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {/* Card 1: Hero Deep Forest - Remaining Balance */}
          <Card className="p-5 kpi-card-hero relative overflow-hidden">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-display font-medium text-page/80 tracking-wider uppercase">
                Remaining Balance
              </span>
              <div className="w-9 h-9 rounded-full bg-page/10 flex items-center justify-center backdrop-blur-sm">
                <ChevronRight className="h-5 w-5 text-page" />
              </div>
            </div>
            <div className="flex items-baseline gap-1 mb-1">
              <span className="font-mono text-3xl font-black text-page tabular-nums">
                ₹{remainingBalance.toFixed(0)}
              </span>
            </div>
            <span className={`trend-badge-fernly ${
              isLowBalance
                ? "border-page bg-page/20 text-page"
                : "border-page/20 bg-page/10 text-page"
            }`}>
              {isLowBalance
                ? "Low Balance"
                : `${Math.max(0, 100 - budgetUsedPercent).toFixed(0)}% left`}
            </span>
          </Card>

          {/* Card 2: Total Available */}
          <Card className="p-5 kpi-card-fernly">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-display font-medium text-ink-muted tracking-wider uppercase">
                Total Available
              </span>
              <div className="w-9 h-9 rounded-full bg-surface-muted flex items-center justify-center">
                <Wallet className="h-5 w-5 text-ink/40" />
              </div>
            </div>
            <div className="flex items-baseline gap-1 mb-1">
              <span className="font-mono text-3xl font-black text-ink tabular-nums">
                ₹{totalAvailableFunds.toFixed(0)}
              </span>
            </div>
            <span className={`trend-badge-fernly border-border bg-transparent text-ink-muted`}>
              Budget + ₹{totalExtraIncome.toFixed(0)} extra
            </span>
          </Card>

          {/* Card 3: Total Spent */}
          <Card className="p-5 kpi-card-fernly">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-display font-medium text-ink-muted tracking-wider uppercase">
                Total Spent
              </span>
              <div className="w-9 h-9 rounded-full bg-surface-muted flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-ink/40" />
              </div>
            </div>
            <div className="flex items-baseline gap-1 mb-1">
              <span className="font-mono text-3xl font-black text-ink tabular-nums">
                ₹{totalSpent.toFixed(0)}
              </span>
            </div>
            <span className={`trend-badge-fernly border-border bg-transparent text-ink-muted`}>
              {sortedExpenses.length} expenses logged
            </span>
          </Card>

          {/* Card 4: Safe Daily Pace */}
          <Card className="p-5 kpi-card-fernly">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-display font-medium text-ink-muted tracking-wider uppercase">
                Safe Daily Pace
              </span>
              <div className="w-9 h-9 rounded-full bg-surface-muted flex items-center justify-center">
                <Clock className="h-5 w-5 text-ink/40" />
              </div>
            </div>
            <div className="flex items-baseline gap-1 mb-1">
              <span className="font-mono text-3xl font-black text-ink tabular-nums">
                ₹{safeDailySpend.toFixed(0)}
              </span>
            </div>
            <span className={`trend-badge-fernly border-border bg-transparent text-ink-muted`}>
              {daysRemaining} days left
            </span>
          </Card>
        </div>

        {/* Row 2 — Weekly Analytics, Category Breakdown & Reminders */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
          {/* Spending Analytics Card (7-column pill bar chart) */}
          <Card
            className="p-5 card-fernly-hover lg:col-span-7"
            lg:col-span="7"
          >
            <div className="section-header-fernly mb-5">
              <h2 className="section-title-fernly">Spending Analytics</h2>
              <span className="font-mono text-sm text-ink-muted">
                Last 7 days
              </span>
            </div>
            <div className="flex items-end justify-between h-32 gap-2">
              {weeklySpending.map((day) => {
                const height = Math.max((day.total / maxWeeklySpend) * 100, 4)
                const isHigh = day.total > maxWeeklySpend * 0.6
                const isToday = day.day === DAYS[new Date().getDay()]
                const barColor = isHigh
                  ? isToday
                    ? "bg-[#0d3521]"
                    : "bg-[#1d7347]"
                  : "bg-[#79a98e]"
                const hatch = !isHigh
                  ? "repeating-linear-gradient(-45deg, #8d9a92 0 2.4px, transparent 2.4px 8px)"
                  : "none"
                return (
                  <div
                    key={day.day}
                    className={cn(
                      "flex-1 flex flex-col items-center gap-2 bar-pill-fernly relative group cursor-pointer",
                      barColor,
                      hatch ? `bg-[${hatch}]` : "",
                      isToday && "ring-2 ring-accent/30"
                    )}
                    style={{ height: `${height}%` }}
                  >
                    <div
                      className={cn(
                        "tooltip-pill-fernly",
                        isHigh && day.total > 0 ? "opacity-100" : "opacity-0"
                      )}
                    >
                      ₹{day.total}
                    </div>
                    <span className="text-[0.6rem] font-display font-medium text-ink-muted">
                      {day.day}
                    </span>
                  </div>
                )}
              )}
            </div>
          </Card>

          {/* Smart Budget Reminder Card */}
          <Card className="p-5 card-fernly-hover lg:col-span-5">
            <div className="section-header-fernly mb-4">
              <h2 className="section-title-fernly text-lg">Smart Budget Reminder</h2>
            </div>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display font-medium text-ink">
                    {isLowBalance
                      ? "Your balance is running low this month."
                      : "You're on track with your monthly budget."}
                  </p>
                  <p className="text-sm text-ink-muted">
                    Remaining: ₹{remainingBalance.toFixed(0)} of ₹{totalAvailableFunds.toFixed(0)}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="accent"
                onClick={() => setActiveView("calendar")}
                className="w-full font-display py-2.5 rounded-full"
              >
                View Monthly Calendar
                <ChevronRight className="ml-2 h-3 w-3" />
              </Button>
            </div>
          </Card>
        </div>

        {/* Row 3 — Recent Activity, Gauge & Swirl Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recent Activity Ledger Card */}
          <Card className="p-0 card-fernly-hover lg:col-span-6">
            <div className="p-5">
              <div className="flex items-baseline justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-black text-lg text-ink tracking-tight">
                    Recent Activity
                  </h2>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowAddExpense(true)}
                    className="px-2.5 py-1 text-xs font-display border-border bg-surface text-ink hover:bg-accent hover:text-page"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add
                  </Button>
                </div>
              </div>

              {recentActivity.length === 0 ? (
                <div className="empty-state-fernly">
                  <p className="text-ink-muted font-sans">No activity yet.</p>
                  <p className="text-[0.65rem] font-sans text-ink/40 mt-1">
                    Start logging your first expense or income.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentActivity.map((activity) => {
                    const isInflow = activity.type === "inflow"
                    const colorClass = isInflow
                      ? "status-pill-positive"
                      : "status-pill-negative"
                    const hash = isInflow ? activity.source : activity.item || "X"
                    const avatarColor = getCategoryColor(hash)
                    return (
                      <div
                        key={activity.id}
                        className="table-row-fernly p-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn("avatar-fernly", avatarColor)}>
                            {hash.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-sans text-sm font-medium text-ink truncate">
                              {isInflow ? activity.source : activity.item}
                            </p>
                            {editingDateId === activity.id ? (
                              <div className="flex items-center gap-2">
                                <Input
                                  type="date"
                                  value={activity.date}
                                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                    changeEntryDate(
                                      activity.id,
                                      isInflow ? "inflow" : "expense",
                                      e.target.value
                                    )
                                  }
                                  className="form-input-fernly font-sans text-sm w-32"
                                  onBlur={() => setEditingDateId(null)}
                                  onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                                    if (e.key === "Enter") {
                                      ;(e.target as HTMLInputElement).blur()
                                    }
                                  }}
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={() => setEditingDateId(null)}
                                  className="p-1 text-ink/40 hover:text-accent"
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ) : (
                              <p
                                className="text-[0.65rem] text-ink-muted font-sans cursor-pointer hover:text-accent"
                                onClick={() => setEditingDateId(activity.id)}
                              >
                                {activity.date} · {isInflow ? "Inflow" : activity.category}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-right">
                          <span className={`tabular-nums font-mono text-sm font-medium ${
                            isInflow ? "text-accent" : "text-accent"
                          }`}>
                            {isInflow ? "+₹" : "-₹"}{isInflow ? activity.amount : activity.total}
                          </span>
                          <span className={colorClass}>
                            {isInflow ? "Extra Money" : "Spent"}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={
                              isInflow
                                ? () => deleteInflow(activity.id)
                                : () => deleteExpense(activity.id)
                            }
                            className="p-1 text-ink/30 hover:text-accent"
                            aria-label="Delete"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </Card>

          {/* Budget Utilization Gauge Card */}
          <Card className="p-5 card-fernly-hover lg:col-span-3">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display font-black text-lg text-ink tracking-tight">
                Budget Used
              </h2>
              <span className="font-mono text-lg font-bold text-accent tabular-nums">
                {budgetUsedPercent.toFixed(0)}%
              </span>
            </div>
            <div className="flex items-center justify-center h-32">
              <svg
                width="140"
                height="140"
                viewBox="0 0 140 140"
                className="rotate-90"
              >
                <circle
                  cx="70"
                  cy="70"
                  r="58"
                  stroke="rgb(227 231 228 / 0.2)"
                  strokeWidth="12"
                  fill="none"
                  strokeLinecap="round"
                />
                <circle
                  cx="70"
                  cy="70"
                  r="58"
                  stroke="url(#forest-gradient)"
                  strokeWidth="12"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.min(budgetUsedPercent, 100) * 3.64} 364`}
                  className="transition-all duration-500"
                />
                <defs>
                  <linearGradient id="forest-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#165937" />
                    <stop offset="100%" stopColor="#0d3521" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div className="flex justify-between mt-2">
              <span className="text-[0.65rem] font-sans text-ink-muted">Spent</span>
              <span className="text-[0.65rem] font-sans text-ink-muted">Remaining</span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-xs font-mono text-ink/60">-₹{totalSpent.toFixed(0)}</span>
              <span className="text-xs font-mono text-ink/60">+₹{remainingBalance.toFixed(0)}</span>
            </div>
          </Card>

          {/* Extra Money & Savings Swirl Card */}
          <Card className="p-5 card-fernly-hover lg:col-span-3 swirl-pattern relative overflow-hidden">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display font-black text-lg text-ink tracking-tight">
                Extra Inflows
              </h2>
              <span className="font-mono text-lg font-bold text-accent tabular-nums">
                +₹{totalExtraIncome.toFixed(0)}
              </span>
            </div>
            <div className="flex justify-between items-end">
              <div>
                <p className="text-xs text-ink-muted">
                  Total extra money added this month
                </p>
                <p className="text-sm font-sans text-ink">
                  {inflows.length} inflow{inflows.length !== 1 ? "s" : ""} logged
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-8 h-8 rounded-full p-0 text-ink hover:text-accent hover:bg-surface/50"
                >
                  <Plus className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-8 h-8 rounded-full p-0 text-accent border-accent hover:bg-accent hover:text-page"
                  onClick={() => setShowAddMoney(true)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* View Content */}
        {activeView === "calendar" ? (
          <CalendarView
            profile={profile}
            setProfile={setProfile}
            onReset={onReset}
            onLogExpenseForDate={(date) => {
              setAddExpenseInitialDate(date)
              setShowAddExpense(true)
            }}
          />
        ) : null}

        {/* Modals */}
        {showAddExpense && (
          <AddExpenseDrawer
            profile={profile}
            setProfile={setProfile}
            onClose={() => {
            setShowAddExpense(false)
            setAddExpenseInitialDate(null)
          }}
            onExpenseAdded={() => setShowAddExpense(false)}
            initialDate={addExpenseInitialDate}
          />
        )}
        {showAddMoney && (
          <AddMoneyDrawer
            profile={profile}
            setProfile={setProfile}
            onClose={() => setShowAddMoney(false)}
            onInflowAdded={() => setShowAddMoney(false)}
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

      {/* Floating Bottom Pill Navigation Dock */}
      <div className="bottom-dock-fernly">
        <div className="flex items-center justify-between w-full max-w-md mx-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => setActiveView("ledger")}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-display font-medium flex items-center gap-2 transition-all",
              activeView === "ledger"
                ? "bg-accent text-page shadow-sm"
                : "bg-transparent text-ink/60 hover:bg-surface/50"
            )}
          >
            <List className="h-3.5 w-3.5" /> Dashboard
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {}}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-display font-medium flex items-center gap-2 transition-all",
              "bg-transparent text-ink/60 hover:bg-surface/50 relative"
            )}
          >
            <BarChart3 className="h-3.5 w-3.5" /> Ledger
            {sortedExpenses.length > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-accent" />
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setActiveView("calendar")}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-display font-medium flex items-center gap-2 transition-all",
              activeView === "calendar"
                ? "bg-accent text-page shadow-sm"
                : "bg-transparent text-ink/60 hover:bg-surface/50"
            )}
          >
            <Calendar className="h-3.5 w-3.5" /> Calendar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setSettingsOpen(true)}
            className="rounded-full px-4 py-2 text-xs font-display font-medium flex items-center gap-2 transition-all bg-transparent text-ink/60 hover:bg-surface/50"
          >
            <Settings className="h-3.5 w-3.5" /> Settings
          </Button>
        </div>
      </div>
    </div>
  )
}
