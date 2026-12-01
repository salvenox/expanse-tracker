import { useMemo, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { ChevronLeft, ChevronRight, Trash2, Plus, RotateCcw } from "lucide-react"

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
            <h1 className="font-display font-black text-3xl md:text-5xl tracking-[-0.035em] text-ink mb-1 leading-tight">
              Calendar & Insights
            </h1>
            <p className="text-lg text-ink-muted font-sans">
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
            className="icon-btn-fernly border-border hover:border-accent hover:text-accent"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>

        {/* Month Navigation */}
        <Card className="p-6 mb-8 card-fernly-hover">
          <div className="flex items-center justify-between mb-4">
            <Button
              type="button"
              variant="outline"
              onClick={prevMonth}
              className="icon-btn-fernly"
            >
              <ChevronLeft className="h-3 w-3" />
            </Button>
            <div className="text-center flex-1">
              <span className="font-display font-black text-xl text-ink tracking-tight">
                {monthYear}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={nextMonth}
              className="icon-btn-fernly"
            >
              <ChevronRight className="h-3 w-3" />
            </Button>
          </div>

          {/* Calendar Grid */}
          <div className="mt-4">
            <div className="grid grid-cols-7 gap-1 mb-3">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="text-center text-[0.65rem] font-display font-semibold text-ink-muted tracking-wider uppercase"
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
                      "aspect-square rounded-xl border justify-center p-0 text-center font-mono text-sm transition-all duration-200",
                      isSelected
                        ? "ring-2 ring-accent ring-offset-1 ring-offset-page"
                        : "",
                      isToday && "border-accent text-accent",
                      hasExpenses
                        ? cn(
                            "bg-gradient-to-b from-accent/5 to-transparent border-accent/20",
                            total > 500 ? "text-accent font-medium" : "text-ink/60"
                          )
                        : "border-border bg-surface text-ink/40 hover:bg-surface/80 hover:border-accent/50"
                    )}
                  >
                    <span className={cn("block leading-none", hasExpenses && "text-accent font-medium")}>
                      {day}
                    </span>
                    {hasExpenses && (
                      <span className="block mt-1 text-[0.6rem] font-mono text-accent font-medium tabular-nums">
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
          <Card className="p-6 card-fernly-hover">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display font-black text-xl text-ink tracking-tight">
                Category Breakdown
              </h2>
              <span className="font-mono text-sm text-ink-muted tabular-nums">
                Total: ₹{monthTotal.toFixed(0)}
              </span>
            </div>
            <div className="space-y-3">
              {categoryBreakdown.map(({ category, total, percent }) => (
                <div key={category} className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between">
                    <span className="font-display font-medium text-ink text-sm">
                      {category}
                    </span>
                    <span className="font-mono text-sm font-medium text-ink tabular-nums">
                      ₹{total.toFixed(0)} ({percent.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full border border-border bg-surface-muted overflow-hidden">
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
          <div className="empty-state-fernly">
            <p className="text-ink-muted font-sans">No spending this month.</p>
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
            <Card className="w-full max-w-md p-6 mx-4 shadow-2xl card-fernly-hover">
              <div className="flex items-baseline justify-between mb-4">
                <div>
                  <h2 className="font-display font-black text-xl text-ink tracking-tight">
                    {selectedDate}
                  </h2>
                  <p className="font-mono text-lg font-medium text-accent tabular-nums">
                    Total Spent: ₹{totalForDate(selectedDate).toFixed(0)}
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
                        className="flex items-start justify-between gap-3 py-3 border-b border-border last:border-0"
                      >
                        <div className="flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className="font-sans text-sm font-medium text-ink truncate">
                              {expense.item}
                            </span>
                            <span className={cn(
                              "inline-flex items-center gap-1 rounded border border-border bg-surface/50 px-2 py-0.5 text-[0.6rem] font-display font-medium text-ink-muted"
                            )}>
                              {expense.category}
                            </span>
                          </div>
                          <div className="flex items-baseline gap-1 mt-1">
                            <span className="font-mono text-xs text-ink-muted tabular-nums">
                              ×{expense.quantity}
                            </span>
                            <span className="font-mono text-sm font-medium text-ink tabular-nums">
                              ₹{expense.total.toFixed(0)}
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
                    <p className="text-ink-muted font-sans mb-3">
                      No expenses logged for this date.
                    </p>
                    <Button
                      type="button"
                      variant="accent"
                      onClick={() => {
                        onLogExpenseForDate(selectedDate!)
                        setSelectedDate(null)
                      }}
                      className="w-full font-display py-2.5 rounded-full"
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
