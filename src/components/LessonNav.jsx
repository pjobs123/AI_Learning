import { Link, useLocation } from 'react-router-dom'
import { lessons } from '../lessons.js'

// The pages in reading order: the home page, then the lessons in the order of lessons.js.
const PAGES = [{ path: '/', title: 'Home' }, ...lessons]

// Previous and next links at the bottom of every page. Pages that are not in the list,
// such as the "page not found" page, show nothing.
export default function LessonNav() {
  const { pathname } = useLocation()
  const path = pathname.replace(/\/+$/, '') || '/'
  const i = PAGES.findIndex((p) => p.path === path)
  if (i < 0) return null

  const prev = PAGES[i - 1]
  const next = PAGES[i + 1]

  return (
    <nav className="lesson-nav" aria-label="Previous and next page">
      {prev && (
        <Link to={prev.path} rel="prev" className="lesson-nav-link prev">
          <span className="lesson-nav-label">
            <span aria-hidden="true">← </span>Previous
          </span>
          <span className="lesson-nav-title">{prev.title}</span>
        </Link>
      )}
      {next && (
        <Link to={next.path} rel="next" className="lesson-nav-link next">
          <span className="lesson-nav-label">
            Next<span aria-hidden="true"> →</span>
          </span>
          <span className="lesson-nav-title">{next.title}</span>
        </Link>
      )}
    </nav>
  )
}
