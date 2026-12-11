import { useId, useState } from 'react'
import VectorMap from '../components/VectorMap.jsx'
import { DIMS, PRESETS, SENTENCES, embed, mainMeaning, search } from '../lib/vectors.js'

const TOP = 3
const SHOW = 5

const link = (href, text) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {text}
  </a>
)

const fmt = (v) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2))

// The parts of a vector that are not 0, largest first, for example "pets 2.6, sports 0.4".
const vectorText = (vec) =>
  DIMS.filter((d) => vec[d.key] > 0)
    .sort((a, b) => vec[b.key] - vec[a.key])
    .map((d) => `${d.name} ${vec[d.key].toFixed(1)}`)
    .join(', ')

export default function VectorsPage() {
  const inputId = useId()
  const [query, setQuery] = useState(PRESETS[0])

  const q = embed(query)
  const results = search(query)
  const hasQuery = q.known.length > 0
  const ranked = [...results].sort((a, b) => b.score - a.score)
  const top = hasQuery ? ranked.slice(0, TOP) : []
  const topIds = new Set(top.map((r) => r.id))
  const keyword = results
    .filter((r) => r.shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length)
  const maxQ = Math.max(1, ...DIMS.map((d) => q.vec[d.key]))

  const prompt = hasQuery
    ? `Answer the question using these notes.\n${top
        .map((r, i) => `Note ${i + 1}: ${r.text}`)
        .join('\n')}\n\nQuestion: ${query}`
    : ''

  return (
    <article>
      <h1>{link('https://en.wikipedia.org/wiki/Vector_database', 'Embeddings and Vector Search')}</h1>
      <p className="intro">
        A network turns its input into lists of numbers as it goes. A list of numbers that
        describes an input is called an{' '}
        {link('https://en.wikipedia.org/wiki/Word_embedding', 'embedding')}, or a vector. You
        have seen two already. In lesson 8 the two hidden neurons turned each XOR input into
        two numbers. In the GPT-2 model, every token is described by 768 numbers. A network
        trained for the purpose gives inputs with similar meanings similar vectors, even when
        they share no words.
      </p>
      <p className="intro">
        A <strong>vector database</strong> stores a large number of these vectors, each with
        the text it came from. Given a new vector, it quickly finds the stored vectors that
        point the most nearly the same way. That makes it possible to search by meaning
        instead of by matching words.
      </p>
      <p className="intro">
        This page searches {SENTENCES.length} short sentences, which are all listed further
        down the page. It uses very simple vectors with 8 numbers, one for each meaning around
        the map: accounts, devices, pets, eating, cooking, weather, travel and sports. <strong>The vectors were set by hand for this lesson</strong>, the way you set
        weights by hand in lesson 3. Each word has a few numbers, so "password" is all
        accounts with a little devices, and "mouse" is part devices and part pets. A sentence's
        vector is the sum of its words' vectors. Words the page does not know are ignored. A
        real embedding model learns its vectors by training.
      </p>

      <div className="neuron-layout">
        <section aria-label="Map of the sentences" className="panel">
          <VectorMap results={results} queryVec={q.vec} topIds={top.map((r) => r.id)} />
          <p className="caption">
            Each dot is one sentence, colored by its strongest meaning. Each meaning pulls a
            dot toward its own direction, so a sentence about one meaning sits at the edge
            and a mixed one sits between. The star is your query, and the dashed lines go to
            its three closest sentences. Hover over a dot to read its sentence. The map squeezes
            8 numbers into 2, so it is only approximate. The search itself uses all 8.
          </p>
        </section>

        <section aria-label="Search" className="panel controls">
          <fieldset>
            <legend>Search</legend>
            <label htmlFor={inputId} className="visually-hidden">
              Query
            </label>
            <input
              id={inputId}
              type="text"
              className="query-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type a question"
            />
            <div className="button-row">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={p === query ? 'pressed' : undefined}
                  aria-pressed={p === query}
                  onClick={() => setQuery(p)}
                >
                  {p}
                </button>
              ))}
            </div>
            <p className="caption">
              Words used: <strong>{q.known.length ? q.known.join(', ') : 'none'}</strong>.
              {q.unknown.length > 0 && ` Not known, so ignored: ${q.unknown.join(', ')}.`}
            </p>
          </fieldset>

          <fieldset>
            <legend>The query's vector</legend>
            {DIMS.map((d) => (
              <div key={d.key} className="bar-row">
                <span className="bar-name">{d.name}</span>
                <div className="bar-track" aria-hidden="true">
                  <div
                    className="bar-fill"
                    style={{ width: `${(q.vec[d.key] / maxQ) * 100}%`, background: d.color }}
                  />
                </div>
                <span className="bar-value">{fmt(q.vec[d.key])}</span>
              </div>
            ))}
          </fieldset>
        </section>
      </div>

      <section className="panel test-panel" aria-labelledby="results-heading">
        <h2 id="results-heading" className="panel-title">
          Results
        </h2>
        <div className="progress-grid">
          <div>
            <table className="readout">
              <caption>Search by meaning (closest {SHOW})</caption>
              <thead>
                <tr>
                  <th scope="col">Similarity</th>
                  <th scope="col">Sentence</th>
                </tr>
              </thead>
              <tbody>
                {hasQuery ? (
                  ranked.slice(0, SHOW).map((r, i) => (
                    <tr key={r.id} className={i < TOP ? 'next-row' : undefined}>
                      <td>{fmt(r.score)}</td>
                      <td>{r.text}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2}>No known words, so the query has no vector to compare.</td>
                  </tr>
                )}
              </tbody>
            </table>
            <p className="caption">
              Similarity is the{' '}
              {link('https://en.wikipedia.org/wiki/Cosine_similarity', 'cosine similarity')}{' '}
              of the two vectors: 1 means they point exactly the same way, and 0 means they
              share no meaning. Only the direction counts, not how long a vector is. The top
              three rows are highlighted.
            </p>
          </div>
          <div>
            <table className="readout">
              <caption>Search by keywords</caption>
              <thead>
                <tr>
                  <th scope="col">Shared words</th>
                  <th scope="col">Sentence</th>
                </tr>
              </thead>
              <tbody>
                {keyword.length ? (
                  keyword.map((r) => (
                    <tr key={r.id}>
                      <td>{r.shared.join(', ')}</td>
                      <td>{r.text}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2}>No sentence shares a word with the query.</td>
                  </tr>
                )}
              </tbody>
            </table>
            <p className="caption">
              Keyword search only finds sentences that contain the same words. Common words
              such as “the”, “my” and “to” are skipped.
            </p>
          </div>
        </div>

        <h3>Retrieval-augmented generation</h3>
        <p>
          The most common use of a vector database is{' '}
          {link(
            'https://en.wikipedia.org/wiki/Retrieval-augmented_generation',
            'retrieval-augmented generation',
          )}{' '}
          (RAG). Before a language model answers a question, the question is turned into a
          vector, the closest pieces of text are found, and they are pasted into the prompt.
          The model's weights do not change. This is the prompt this page would build:
        </p>
        <pre className="prompt-box">{prompt || 'No known words, so there is nothing to retrieve.'}</pre>
      </section>

      <section className="panel test-panel" aria-labelledby="sentences-heading">
        <h2 id="sentences-heading" className="panel-title">
          The {SENTENCES.length} sentences
        </h2>
        <p className="caption">
          These are all the sentences the search looks through, grouped by their strongest
          meaning, in the same colors as their dots on the map. A tie goes to the meaning that
          comes first around the map. Under each sentence are the parts of its vector that are
          not 0.
          {hasQuery && (
            <>
              {' '}The three in <strong>bold</strong> are the closest to your query.
            </>
          )}
        </p>
        <div className="sentence-groups">
          {DIMS.map((d) => {
            const items = results.filter((r) => mainMeaning(r.vec) === d.key)
            return (
              <div key={d.key} className="sentence-group">
                <h3>
                  <span className="swatch" style={{ background: d.color }} aria-hidden="true" />
                  {d.name} ({items.length})
                </h3>
                <ul>
                  {items.map((r) => (
                    <li key={r.id} className={topIds.has(r.id) ? 'closest' : undefined}>
                      {r.text}
                      <span className="sentence-vec">{vectorText(r.vec)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            Start with “I forgot my login”. Searching by meaning finds the three sentences about
            accounts, but keyword search finds nothing, because none of them contains “forgot”
            or “login”.
          </li>
          <li>
            Try “Is it going to be wet outside?”. The word “wet” is enough to find the rain and
            storm sentences. “Outside” is not in this page's word list, so it is ignored.
          </li>
          <li>
            Try “My mouse stopped working”. Here “mouse” means a computer mouse, but its vector
            is part devices and part pets, so the closest sentence is the cat sleeping on a
            laptop. Adding up word vectors cannot tell which meaning was intended. Real
            embedding models look at the whole sentence, using a method called attention, so the
            same word gets a different vector in a different sentence.
          </li>
          <li>
            Notice the ties. Several sentences score exactly 1.00, because with only 8 numbers
            all sentences about one meaning get the same direction. A real model's hundreds of
            numbers capture much finer differences.
          </li>
          <li>
            Type a word the page does not know, such as “banana”. With no known words the query
            has no vector, and there is nothing to compare. A real model handles almost any
            word, because it splits unfamiliar words into smaller pieces that it does know.
          </li>
        </ul>

        <h2>From this page to a real vector database</h2>
        <ul>
          <li>
            <strong>Learned vectors.</strong> An embedding model is a neural network trained so
            that texts with similar meanings get nearby vectors. It is usually a separate model
            from the one that writes answers.
          </li>
          <li>
            <strong>Many more numbers.</strong> Real embeddings typically have several hundred to
            a few thousand numbers each, and the numbers do not have names like “weather”. Each
            one is something the training found useful.
          </li>
          <li>
            <strong>Many more vectors.</strong> A database may hold millions of them. Comparing a
            query with every one would be too slow, so vector databases use indexes that check
            only a small part of the collection and still almost always find the closest ones.
          </li>
          <li>
            <strong>Memory without retraining.</strong> The network's weights hold what it learned
            in training and stay fixed afterwards. A vector database can be updated at any time,
            just by adding or removing entries, and the answer can show which stored text it
            came from.
          </li>
        </ul>
      </section>
    </article>
  )
}
