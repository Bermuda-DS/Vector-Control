import { Link } from 'react-router-dom'
import PublicReportForm from '../components/report/PublicReportForm'

export default function PublicReport() {
  return (
    <div className="min-h-screen bg-brand-bg">
      <PublicHeader />
      <div className="px-4 md:px-8 py-8">
        <div className="max-w-2xl mx-auto mb-6 text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-teal font-semibold">
            Government of Bermuda
          </p>
          <h1 className="font-heading text-navy text-3xl mt-1">Report a Pest</h1>
          <p className="text-sm text-brand-muted mt-2">
            Tell us what you've seen and where. An inspector will be in touch
            within 48 hours.
          </p>
        </div>
        <PublicReportForm />
      </div>
      <PublicFooter />
    </div>
  )
}

export function PublicHeader() {
  return (
    <header className="bg-navy text-white">
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between">
        <Link to="/report" className="font-heading text-sm">
          Vector Control · Bermuda
        </Link>
        <nav className="flex gap-4 text-xs">
          <Link to="/report" className="hover:text-teal-light">Report</Link>
          <Link to="/track" className="hover:text-teal-light">Track</Link>
          <Link to="/prevention" className="hover:text-teal-light">Prevention</Link>
        </nav>
      </div>
    </header>
  )
}

export function PublicFooter() {
  return (
    <footer className="border-t border-brand-border mt-8 py-6 text-center text-xs text-brand-muted">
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
