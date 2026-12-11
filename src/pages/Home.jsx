import { Link } from 'react-router-dom'
import { lessons } from '../lessons.js'

export default function Home() {
  return (
    <article>
      <h1>AI Learning</h1>

      <section aria-label="Introduction">
        <p className="intro">
          What is likely the most transformative technology of the twenty-first century is
          Artificial Intelligence (AI). It is already used across many industries, and there are early
          signs that it is reducing jobs for entry-level office workers. More than a billion
          people now use AI to look up information and to help with everyday tasks. Some people
          have even “fallen in love” with an AI chatbot. Yet most people have no idea how
          today's AI apps work.
        </p>
        <p className="intro">
          My goal is to show how the AI inside these apps works, in terms as simple as possible.
          A disclaimer is that I am not an AI expert, and some of the illustrations here are
          more complex than I would have liked.
        </p>
        <p className="intro">
          Please contact me about any mistakes or suggestions for this material at{' '}
          <a href="mailto:paul.joselow@gmail.com">paul.joselow@gmail.com</a>. I would like this
          site to be useful and helpful to all who are interested.
        </p>
        <p className="intro">
          With caring and great regard,
          <br />
          Paul Joselow, with help from AI in Kiro
        </p>
      </section>

      <h2>Lessons</h2>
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
