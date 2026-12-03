import { NavLink, Outlet } from 'react-router-dom'
import { lessons } from '../lessons.js'

export default function Layout() {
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
      </main>
    </div>
  )
}
