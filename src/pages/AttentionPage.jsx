import { useState } from 'react'
import AttentionArcs from '../components/AttentionArcs.jsx'
import {
  KEY_FEATURES,
  SENTENCES,
  VALUE_FEATURES,
  attend,
  dot,
  key,
  query,
  value,
  words,
} from '../lib/attention.js'

const link = (href, text) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {text}
  </a>
)

const vec = (v) => `[${v.join(', ')}]`
const pct = (w) => `${Math.round(w * 100)}%`

export default function AttentionPage() {
  const [sentence, setSentence] = useState(0)
  const ws = words(SENTENCES[sentence])
  const [selected, setSelected] = useState(ws.length - 1)
  const sel = Math.min(selected, ws.length - 1)
  const result = attend(ws, sel)
  const all = ws.map((_, i) => attend(ws, i).weights)
  const q = query(ws[sel])

  function chooseSentence(i) {
    setSentence(i)
    setSelected(words(SENTENCES[i]).length - 1)
  }

  return (
    <article>
      <h1>{link('https://en.wikipedia.org/wiki/Attention_(machine_learning)', 'Attention')}</h1>
      <p className="intro">
        In lesson 12, the counting model could only use the last few characters, and longer
        contexts failed because they were too rare to count. A transformer uses{' '}
        <strong>attention</strong> instead. Every token can look at all the tokens before it
        and decide which of them matter. In “the dog chased the ball because it was fast”, the
        word fast is about the dog. If the sentence ended with round, it would be about the
        ball. Attention lets the last word find the right one.
      </p>
      <p className="intro">Each word gets three lists of numbers:</p>
      <ul className="intro">
        <li>
          a <strong>query</strong>: what this word is looking for
        </li>
        <li>
          a <strong>key</strong>: what this word offers to words that look at it
        </li>
        <li>
          a <strong>value</strong>: what this word passes on to words that pick it
        </li>
      </ul>
      <p className="intro">
        A word compares its query with the key of itself and of every earlier word. The score
        is the dot product: multiply the matching numbers and add them up. It is large when
        the two lists point the same way, like the similarity in lesson 10. The scores are
        divided by √3, the square root of how many numbers each list has, which real models
        also do to keep the scores from getting too large. Softmax (lesson 2) then turns the
        scores into weights that add up to 100%. The word's output is its share of every
        value, added up.
      </p>
      <p className="intro">
        <strong>The numbers on this page were set by hand</strong>, as in lessons 3 and 10. A
        noun's key says it is a noun, and whether it is an animal or a thing. Here only dog and
        ball have keys and values, and only some words have queries. In a real model, every
        token's query, key and value are made from its vector by three tables of weights, and
        training finds those weights.
      </p>

      <div className="neuron-layout">
        <section aria-label="Attention of the selected word" className="panel">
          <div className="button-row word-buttons" role="group" aria-label="Choose a word">
            {ws.map((w, i) => (
              <button
                key={i}
                type="button"
                className={i === sel ? 'pressed' : undefined}
                aria-pressed={i === sel}
                onClick={() => setSelected(i)}
              >
                {w}
              </button>
            ))}
          </div>
          <AttentionArcs ws={ws} selected={sel} weights={result.weights} />

          <div className="status" role="status" aria-live="polite">
            “{ws[sel]}” looks for {vec(q)}.{' '}
            {q.every((v) => v === 0)
              ? 'It looks for nothing in particular, so it spreads its attention evenly.'
              : `It puts ${pct(Math.max(...result.weights))} of its attention on “${
                  ws[result.weights.indexOf(Math.max(...result.weights))]
                }”.`}
          </div>

          <table className="readout">
            <caption>The calculation for “{ws[sel]}”</caption>
            <thead>
              <tr>
                <th scope="col">Word it can see</th>
                <th scope="col">Key</th>
                <th scope="col">Score = query · key ÷ √3</th>
                <th scope="col">Weight</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {ws.slice(0, sel + 1).map((w, j) => (
                <tr key={j}>
                  <th scope="row">{w}</th>
                  <td>{vec(key(w))}</td>
                  <td>
                    {dot(q, key(w))} ÷ √3 = {result.scores[j].toFixed(2)}
                  </td>
                  <td>{pct(result.weights[j])}</td>
                  <td>{vec(value(w))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="caption">
            Key numbers are {KEY_FEATURES.join(', ')}. Value numbers are{' '}
            {VALUE_FEATURES.join(', ')}.
          </p>

          <h2 className="panel-title">Output of “{ws[sel]}”: weights × values, added up</h2>
          {VALUE_FEATURES.map((f, i) => (
            <div key={f} className="bar-row">
              <span className="bar-name">{f}</span>
              <div className="bar-track" aria-hidden="true">
                <div
                  className="bar-fill"
                  style={{
                    width: `${result.output[i] * 100}%`,
                    background: i === 0 ? '#16a34a' : '#2563eb',
                  }}
                />
              </div>
              <span className="bar-value">{result.output[i].toFixed(2)}</span>
            </div>
          ))}
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>Sentence</legend>
            {SENTENCES.map((s, i) => (
              <label key={s} className="radio">
                <input
                  type="radio"
                  name="attention-sentence"
                  checked={sentence === i}
                  onChange={() => chooseSentence(i)}
                />
                {s}
              </label>
            ))}
          </fieldset>
          <p className="caption">Click any word above the diagram to see where it looks.</p>
        </section>
      </div>

      <section className="panel test-panel" aria-labelledby="grid-heading">
        <h2 id="grid-heading" className="panel-title">
          Every word at once
        </h2>
        <p className="caption">
          Each row is one word, and the cells show how much of its attention goes to each word
          it can see. The gray cells are later words, which it is not allowed to see. Click a
          row to select that word.
        </p>
        <div className="grid-scroll">
          <table className="attention-grid">
            <thead>
              <tr>
                <th scope="col">
                  <span className="visually-hidden">Looking word</span>
                </th>
                {ws.map((w, j) => (
                  <th key={j} scope="col">
                    {w}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {all.map((row, i) => (
                <tr
                  key={i}
                  className={i === sel ? 'grid-selected' : undefined}
                  onClick={() => setSelected(i)}
                >
                  <th scope="row">{ws[i]}</th>
                  {ws.map((_, j) =>
                    j <= i ? (
                      <td
                        key={j}
                        style={{ background: `rgba(124, 58, 237, ${0.08 + 0.85 * row[j]})`, color: row[j] > 0.5 ? '#fff' : undefined }}
                      >
                        {pct(row[j])}
                      </td>
                    ) : (
                      <td key={j} className="masked" aria-label="not visible" />
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            The first sentence opens with fast selected. It puts 76% of its attention on dog,
            so its output is mostly animal. Switch to the second sentence: round puts 76% on
            ball, and its output is mostly thing.
          </li>
          <li>
            Select it. Its attention is split 40% and 40% between dog and ball, because at that
            point the sentence has not said which one it means. The word after it settles the
            question.
          </li>
          <li>
            In the third sentence, the dog comes later. barked still finds it, with 78% of its
            attention. Attention picks words by what they are, not where they are.
          </li>
          <li>
            Select the or was. They look for nothing, so their attention is spread evenly over
            every word they can see. The very first word can only see itself, so it puts 100% on
            itself.
          </li>
          <li>
            Look at the grid. The gray triangle is the rule that a word may only look back.
            GPT-2 writes text one token at a time, so when it predicts a token, the later ones
            do not exist yet.
          </li>
        </ul>

        <h2>Many heads at once</h2>
        <p>
          This page has one set of queries, keys and values, called one{' '}
          <strong>attention head</strong>. GPT-2's <code>n_head=12</code> means each layer has 12
          heads working side by side, each with its own three tables of weights. One head might
          learn to find the noun a word describes, while another finds the word just before.
          Each head works with 64 of the 768 numbers in a token's vector, because 768 ÷ 12 = 64,
          and their outputs are joined back together.
        </p>

        <h2>What attention does not do</h2>
        <p>
          The scores here depend only on what the words are, not on their order. In “the dog
          chased the ball”, attention alone cannot tell who chased whom. Lesson 14 shows how
          position is added, and what happens to each word's output after attention.
        </p>
      </section>
    </article>
  )
}
