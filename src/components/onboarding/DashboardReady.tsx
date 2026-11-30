import { motion } from "motion/react"
import { CheckCircle2, RefreshCw } from "lucide-react"

import type { UserProfile } from "@/types/profile"
import { Button } from "@/components/ui/button"

export function DashboardReady({
  profile,
  onReset,
}: {
  profile: UserProfile
  onReset: () => void
}) {
  return (
    <div className="max-w-2xl mx-auto px-6 py-12 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", damping: 20, stiffness: 100 }}
        className="inline-flex items-center gap-2 rounded-full border border-accent bg-accent text-page px-4 py-1 text-xs font-display font-semibold mb-6 animate-pulse"
      >
        <CheckCircle2 className="h-4 w-4" />
        Profile saved
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mb-10"
      >
        <h1 className="font-display font-black text-3xl md:text-5xl tracking-tighter text-ink mb-3 leading-tight">
          Dashboard Ready
        </h1>
        <p className="font-mono text-2xl text-ink">
          Welcome <span className="text-accent">{profile.name}</span>{" "}
          (Budget: ₹{profile.monthlyBudget})
        </p>
        <p className="mt-3 text-lg text-ink/60 font-sans">
          Your ledger is set up. The full dashboard comes next.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="flex flex-col sm:flex-row gap-3 justify-center"
      >
        <Button variant="ghost" onClick={onReset} className="w-full sm:w-auto font-display">
          <RefreshCw className="ml-2 h-4 w-4" /> Reset Profile
        </Button>
      </motion.div>
    </div>
  )
}
