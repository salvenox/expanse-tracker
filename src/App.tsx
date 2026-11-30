import { useState } from "react"
import { AnimatePresence } from "motion/react"

import type { UserProfile } from "@/types/profile"
import { loadProfile, saveProfile, clearProfile } from "@/lib/storage"
import { Onboarding } from "@/components/onboarding/Onboarding"
import { Dashboard } from "@/components/dashboard/Dashboard"

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(() => loadProfile())

  return (
    <div className="bg-page text-ink min-h-screen">
      <AnimatePresence mode="wait">
        {profile ? (
          <Dashboard
            key="dashboard"
            profile={profile}
            setProfile={setProfile}
            onReset={() => {
              clearProfile()
              setProfile(null)
            }}
          />
        ) : (
          <Onboarding
            key="onboarding"
            onComplete={(next) => {
              saveProfile(next)
              setProfile(next)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
