import { useState, useMemo, useEffect, useRef } from "react"
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const WEEKDAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]

export function CalendarDatePicker({
  value,
  onChange,
  datesWithTransactions = [],
}: {
  value: string
  onChange: (date: string) => void
  datesWithTransactions?: string[]
}) {
  const [open, setOpen] = useState(false)
  const [viewDate, setViewDate] = useState(() =>
    new Date(value || new Date().toISOString().slice(0, 10))
  )
  const ref = useRef<HTMLDivElement>(null)

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()

  const firstDayOfMonth = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const monthYear = `${MONTHS[month]} ${year}`
  const datesWithTxSet = useMemo(
    () => new Set(datesWithTransactions),
    [datesWithTransactions]
  )
  const todayISO = new Date().toISOString().slice(0, 10)

  const isSelected = (d: number) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` === value

  const isToday = (d: number) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` === todayISO

  const hasTransaction = (d: number) => {
    const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`
    return datesWithTxSet.has(date)
  }

  const selectDate = (d: number) => {
    const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`
    onChange(date)
    setOpen(false)
  }

  const pillLabel = value
    ? new Date(value).toLocaleDateString(undefined, {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : ""

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const prevMonth = () =>
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
  const nextMonth = () =>
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))

  return (
    <div ref={ref} className="relative inline-block">
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink)] font-display px-3 py-1.5 text-sm shrink-0"
      >
        <Calendar className="h-3.5 w-3.5 text-[var(--ea-accent)]" />
        <span className="whitespace-nowrap">{pillLabel}</span>
      </Button>

      {open && (
        <div
          className='absolute z-60 mt-2 w-64 bg-[var(--ea-surface)] border border-[var(--ea-border)] rounded-[20px] shadow-xl p-4 [data-theme="dark"]:bg-[#172019] [data-theme="dark"]:border-[#243029]'
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1 text-[var(--ea-ink)] hover:bg-surface/50 rounded-full transition-colors"
              >
                <ChevronLeft className="h-3 w-3" />
              </button>
              <span className="text-sm font-display font-medium text-[var(--ea-ink)]">
                {monthYear}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1 text-[var(--ea-ink)] hover:bg-surface/50 rounded-full transition-colors"
              >
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setViewDate(new Date())
                setOpen(false)
              }}
              className="text-[0.65rem] font-display text-[var(--ea-accent)] px-2 py-1 rounded-full hover:bg-accent/10"
            >
              Today
            </button>
          </div>

          <div className="flex items-center gap-2 mb-3">
            <button
              type="button"
              onClick={() => {
                const d = new Date()
                d.setDate(d.getDate() - 1)
                onChange(d.toISOString().slice(0, 10))
                setOpen(false)
              }}
              className="text-xs px-2 py-1 font-medium border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink)] rounded-full hover:bg-surface/50"
            >
              Yesterday
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(todayISO)
                setOpen(false)
              }}
              className="text-xs px-2 py-1 font-medium border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink)] rounded-full hover:bg-surface/50"
            >
              Today
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2">
            {WEEKDAYS_SHORT.map((day) => (
              <div
                key={day}
                className="text-center text-[0.6rem] font-display font-semibold text-[var(--ea-ink-muted)] uppercase tracking-wider"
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
              const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
              const sel = isSelected(day)
              const tod = isToday(day)
              const hasTx = hasTransaction(day)
              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => selectDate(day)}
                  className={cn(
                    "relative aspect-square rounded-xl flex items-center justify-center text-xs font-medium transition-colors",
                    sel
                      ? "bg-[#1D7347] text-[#FDFDFC]"
                      : "text-[var(--ea-ink)] hover:bg-surface/50",
                    tod && "ring-1 ring-[#1D7347]/30",
                  )}
                >
                  <span className="leading-none">{day}</span>
                  {hasTx && (
                    <span className="absolute bottom-[2px] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#1D7347]" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
