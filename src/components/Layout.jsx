import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { lessons } from '../lessons.js'
import LessonNav from './LessonNav.jsx'

export default function Layout() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()

  // A link to another page opens it at the top. Without this, clicking "Next" at the
  // bottom of one lesson would open the next lesson scrolled to the bottom. The browser's
  // Back and Forward buttons are left alone.
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navigationType])

  return (
    <div className="app">
      <header className="site-header">
        <NavLink to="/" className="brand">
          AI Learning
        </NavLink>
        <nav aria-label="Lessons">
          {lessons.map((lesson) => (
            <NavLink key={lesson.path} to={lesson.path}>
              {lesson.title}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="content">
        <Outlet />
        <LessonNav />
      </main>
    </div>
  )
}
