export type StudentLevel = "school" | "college"

export interface Expense {
  id: string
  date: string
  item: string
  category: string
  quantity: number
  unitPrice: number
  total: number
  createdAt: string
}

export interface Inflow {
  id: string
  date: string
  source: string
  amount: number
  createdAt: string
}

export interface UserProfile {
  id: string
  name: string
  studentLevel: StudentLevel
  sourceOfMoney: string
  monthlyBudget: number
  spendingCategories: string[]
  expenses: Expense[]
  inflows: Inflow[]
  createdAt: string
}

export const DEFAULT_SPENDING_CATEGORIES = [
  "Dairy Products",
  "Food & Snacks",
  "Outings & Travel",
  "Stationery",
]

export const CATEGORY_SUGGESTIONS = [
  "Dairy Products",
  "Food & Snacks",
  "Outings & Travel",
  "Stationery",
]

export const SOURCE_OF_MONEY_OPTIONS = [
  "Parents",
  "Part-Time / Internship",
  "Scholarship",
  "Freelancing",
  "Other",
]

export const STORAGE_KEY = "pocket_ink_user"

export function newExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
    date: new Date().toISOString().slice(0, 10),
    item: "",
    category: "",
    quantity: 1,
    unitPrice: 0,
    total: 0,
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

export function newInflow(overrides: Partial<Inflow> = {}): Inflow {
  return {
    id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
    date: new Date().toISOString().slice(0, 10),
    source: "",
    amount: 0,
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

export function newProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
    name: "",
    studentLevel: "school",
    sourceOfMoney: "",
    monthlyBudget: 0,
    spendingCategories: [],
    expenses: [],
    inflows: [],
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

export function loadProfile(): UserProfile | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as UserProfile
    // Handle legacy profiles missing expenses / inflows fields
    if (!parsed.expenses) {
      parsed.expenses = []
    }
    if (!parsed.inflows) {
      parsed.inflows = []
    }
    if (!parsed.spendingCategories) {
      parsed.spendingCategories = []
    }
    return parsed
  } catch {
    return null
  }
}

export function saveProfile(profile: UserProfile): void {
  if (typeof window === "undefined") return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
}

export function clearProfile(): void {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(STORAGE_KEY)
}
