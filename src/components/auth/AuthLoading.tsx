import { useEffect, useState } from 'react'

export default function AuthLoading() {
  const [delayed, setDelayed] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setDelayed(true), 10000)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-bg px-4 text-brand-muted text-sm">
      {delayed ? (
        <div className="card p-6 max-w-md text-center" role="alert">
          <p>Signing in is taking longer than expected. Check your connection and try again.</p>
          <button type="button" className="btn-primary mt-4" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      ) : (
        <p role="status">Loading…</p>
      )}
    </div>
  )
}
