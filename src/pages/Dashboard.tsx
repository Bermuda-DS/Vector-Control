import { useState } from 'react'
import StatCards from '../components/dashboard/StatCards'
import CaseList from '../components/dashboard/CaseList'
import ParishChart from '../components/dashboard/ParishChart'
import ActivityFeed from '../components/dashboard/ActivityFeed'
import { useCases } from '../hooks/useCases'

export default function Dashboard() {
  const { cases, loading } = useCases()
  const [dismissed, setDismissed] = useState(false)

  const month = new Date().getMonth() + 1 // 1-12
  const showBanner = !dismissed && month >= 5 && month <= 10

  return (
    <div className="space-y-6">
      {showBanner && (
        <div
          className="card p-4 flex items-start justify-between gap-3"
          style={{ background: '#FFF8E5', borderLeft: '4px solid #E8A020' }}
        >
          <div>
            <p className="font-heading text-navy text-sm">
              ⚠️ Summer Peak Season Active
            </p>
            <p className="text-xs text-brand-muted">
              Increased mosquito breeding risk — remove standing water weekly.
            </p>
          </div>
          <button
            className="text-xs text-brand-muted hover:text-brand-text"
            onClick={() => setDismissed(true)}
          >
            Dismiss
          </button>
        </div>
      )}

      <StatCards cases={cases} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <CaseList cases={cases} />
          {loading && (
            <p className="text-xs text-brand-muted mt-2 text-center">
              Loading cases…
            </p>
          )}
        </div>
        <div className="space-y-6">
          <ParishChart cases={cases} />
          <ActivityFeed />
        </div>
      </div>
    </div>
  )
}
