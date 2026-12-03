import { Link } from 'react-router-dom'
import { lessons } from '../lessons.js'

export default function Home() {
  return (
    <article>
      <h1>AI Learning</h1>
      <p className="intro">
        Short, hands-on lessons on the basics of AI. Each page lets you experiment with one
        idea, starting with the simplest neural network building block.
      </p>
      <ul className="lesson-list">
        {lessons.map((lesson) => (
          <li key={lesson.path}>
            <Link to={lesson.path}>{lesson.title}</Link>
            <p>{lesson.summary}</p>
          </li>
        ))}
      </ul>
    </article>
  )
}
