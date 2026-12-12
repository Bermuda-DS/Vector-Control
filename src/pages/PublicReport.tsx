import { Link } from 'react-router-dom'
import PublicReportForm from '../components/report/PublicReportForm'

export default function PublicReport() {
  return (
    <div className="min-h-screen bg-brand-bg">
      <PublicHeader />
      <main className="px-4 md:px-8 py-6">
        <div className="max-w-6xl mx-auto mb-5">
          <p className="text-xs uppercase tracking-[0.2em] text-teal font-semibold">
            Department of Health · Environmental Health Unit
          </p>
          <h1 className="font-heading text-navy text-3xl mt-1">Report a Pest</h1>
          <p className="text-sm text-brand-muted mt-2">
            Tell us about the pest and where you have seen it. An inspector will
            be in touch within 48 hours.
          </p>
        </div>
        <PublicReportForm />
      </main>
      <PublicFooter />
    </div>
  )
}

export function PublicHeader() {
  return (
    <header className="bg-brand-chrome text-white">
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <Link to="/report" aria-label="Government of Bermuda Vector Control">
          <img
            src="/design-system/assets/images/gov-logo.png"
            alt="Government of Bermuda"
            className="w-48 h-auto"
          />
        </Link>
        <nav aria-label="Public navigation" className="flex flex-wrap gap-4 text-sm font-semibold">
          <Link to="/report" className="text-white hover:text-white/80">Report</Link>
          <Link to="/track" className="text-white hover:text-white/80">Track</Link>
          <Link to="/prevention" className="text-white hover:text-white/80">Prevention</Link>
        </nav>
      </div>
    </header>
  )
}

export function PublicFooter() {
  return (
    <footer className="bg-brand-chrome mt-8 px-4 py-6 text-center text-xs text-white/80">
      <p>
        Environmental Health Unit · Department of Health · 6 Hermitage Road,
        Devonshire FL 01
      </p>
      <p className="mt-1">
        (441) 246-7745 · vectorcontrol@gov.bm · Mon–Fri 7:00am – 3:00pm
      </p>
    </footer>
  )
}
