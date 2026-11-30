import { useMemo, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { ChevronLeft, ChevronRight, Trash2, Plus, ArrowRight } from "lucide-react"

import type { UserProfile, Expense } from "@/types/profile"
import { saveProfile, clearProfile } from "@/lib/storage"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export function CalendarView({
  profile,
  setProfile,
  onReset,
  onLogExpenseForDate,
}: {
  profile: UserProfile
  setProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>
  onReset: () => void
  onLogExpenseForDate: (date: string) => void
}) {
  const [viewDate, setViewDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()

  const firstDayOfMonth = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const monthYear = viewDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  })

  const expensesByDate = useMemo(() => {
    const map: Record<string, Expense[]> = {}
    profile.expenses.forEach((e) => {
      if (!map[e.date]) map[e.date] = []
      map[e.date].push(e)
    })
    return map
  }, [profile.expenses])

  const totalForDate = (date: string) =>
    (expensesByDate[date] || []).reduce((sum, e) => sum + e.total, 0)

  const monthTotal = useMemo(
    () =>
      profile.expenses.reduce(
        (sum, e) =>
          sum +
          (e.date.slice(0, 7) ===
            `${year}-${String(month + 1).padStart(2, "0")}`
            ? e.total
            : 0),
        0
      ),
    [profile.expenses, year, month]
  )

  const categoryBreakdown = useMemo(() => {
    const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`
    const map: Record<string, number> = {}
    profile.expenses
      .filter((e) => e.date.slice(0, 7) === monthKey)
      .forEach((e) => {
        map[e.category] = (map[e.category] || 0) + e.total
      })
    return Object.entries(map).map(([category, total]) => ({
      category,
      total,
      percent: monthTotal > 0 ? (total / monthTotal) * 100 : 0,
    }))
  }, [profile.expenses, year, month, monthTotal])

  const prevMonth = () =>
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
  const nextMonth = () =>
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))

  const save = (next: UserProfile) => {
    saveProfile(next)
    setProfile(next)
  }

  const deleteExpense = (id: string) => {
    setProfile((prev) => {
      if (!prev) return prev
      const next = {
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }
      save(next)
      return next
    })
  }

  return (
    <div className="bg-page text-ink min-h-screen p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display font-black text-3xl md:text-5xl tracking-tighter text-ink mb-1">
              Calendar & Insights
            </h1>
            <p className="text-lg text-ink/60 font-sans">
              Monthly spending overview for {profile.name}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              if (window.confirm("Switch / Reset user?")) {
                clearProfile()
                onReset()
              }
            }}
            className="text-xs px-3 py-1.5 font-display border-border-muted hover:border-accent hover:text-accent"
          >
            <ArrowRight className="ml-2 h-3 w-3" /> Switch User
          </Button>
        </div>

        {/* Month Navigation */}
        <Card className="p-6 mb-8 card-hover">
          <div className="section-header">
            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={prevMonth}
                className="h-10 px-4 text-xs font-display border-border-muted hover:border-accent hover:text-accent"
              >
                <ChevronLeft className="h-3 w-3 mr-1" /> Prev Month
              </Button>
              <div className="text-center">
                <span className="font-display font-black text-xl text-ink tracking-tight">
                  {monthYear}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={nextMonth}
                className="h-10 px-4 text-xs font-display border-border-muted hover:border-accent hover:text-accent"
              >
                Next Month <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="mt-6">
            <div className="grid grid-cols-7 gap-1 mb-3">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="text-center text-[0.7rem] font-display font-semibold text-ink/50 tracking-wider uppercase"
                >
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="aspect-square" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                const total = totalForDate(date)
                const hasExpenses = total > 0
                const isSelected = selectedDate === date
                const isToday =
                  date === new Date().toISOString().slice(0, 10)

                return (
                  <Button
                    key={date}
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedDate(date)}
                    className={cn(
                      "aspect-square rounded-lg border justify-center p-0 text-center font-mono text-sm transition-all duration-200",
                      isSelected
                        ? "ring-2 ring-accent ring-offset-1 ring-offset-page"
                        : "",
                      isToday && "border-accent text-accent",
                      hasExpenses
                        ? cn(
                            "bg-gradient-to-b from-accent/5 to-transparent border-accent/30",
                            total > 500 ? "text-accent font-medium" : "text-ink/60"
                          )
                        : "border-border-muted bg-surface text-ink/40 hover:bg-surface/80 hover:border-accent/50"
                    )}
                  >
                    <span className={cn("block leading-none", hasExpenses && "text-accent font-medium")}>
                      {day}
                    </span>
                    {hasExpenses && (
                      <span className="block mt-1 text-[0.65rem] font-mono text-accent font-medium">
                        ₹{total}
                      </span>
                    )}
                  </Button>
                )
              })}
            </div>
          </div>
        </Card>

        {/* Category Breakdown */}
        {categoryBreakdown.length > 0 && (
          <Card className="p-6 card-hover">
            <div className="section-header">
              <h2 className="section-title">Category Breakdown</h2>
              <span className="font-mono text-sm text-ink/60">
                Total: ₹{monthTotal}
              </span>
            </div>
            <div className="space-y-3">
              {categoryBreakdown.map(({ category, total, percent }) => (
                <div key={category} className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between">
                    <span className="font-display font-medium text-ink text-sm">
                      {category}
                    </span>
                    <span className="font-mono text-sm font-medium text-ink">
                      ₹{total} ({percent.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full border border-border-muted bg-surface overflow-hidden">
                    <div
                      className="h-full bg-accent"
                      style={{ width: `${Math.min(percent, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Empty state if no categories */}
        {categoryBreakdown.length === 0 && (
          <div className="empty-state">
            <p className="text-ink/50 font-sans">No spending this month.</p>
          </div>
        )}

        {/* Date Breakdown Panel */}
        {selectedDate && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedDate(null)
            }}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-ink/50 backdrop-blur-sm"
            />
            <Card className="w-full max-w-md p-6 mx-4 shadow-2xl card-hover">
              <div className="section-header">
                <div>
                  <h2 className="font-display font-black text-xl text-ink tracking-tight">
                    {selectedDate}
                  </h2>
                  <p className="font-mono text-lg font-medium text-accent">
                    Total Spent: ₹{totalForDate(selectedDate)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedDate(null)}
                  className="p-1 text-ink/40 hover:text-accent"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>

              <AnimatePresence>
                {expensesByDate[selectedDate] && expensesByDate[selectedDate].length > 0 ? (
                  <div className="space-y-3">
                    {expensesByDate[selectedDate].map((expense) => (
                      <div
                        key={expense.id}
                        className="flex items-start justify-between gap-3 py-3 border-b border-border-muted last:border-0"
                      >
                        <div className="flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className="font-sans text-sm text-ink font-medium">
                              {expense.item}
                            </span>
                            <span className="badge badge-category">
                              {expense.category}
                            </span>
                          </div>
                          <div className="flex items-baseline gap-1 mt-1">
                            <span className="font-mono text-xs text-ink/50">
                              ×{expense.quantity}
                            </span>
                            <span className="font-mono text-sm font-medium text-ink">
                              ₹{expense.total}
                            </span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => deleteExpense(expense.id)}
                          className="p-1 text-ink/40 hover:text-accent"
                          aria-label={`Delete ${expense.item}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <p className="text-ink/50 font-sans mb-3">
                      No expenses logged for this date.
                    </p>
                    <Button
                      type="button"
                      variant="accent"
                      onClick={() => {
                        onLogExpenseForDate(selectedDate!)
                        setSelectedDate(null)
                      }}
                      className="w-full font-display py-2.5"
                    >
                      <Plus className="mr-2 h-4 w-4" /> Log Expense for this Date
                    </Button>
                  </div>
                )}
              </AnimatePresence>
            </Card>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
