import { useMemo, useState } from 'react'
import Slider from '../components/Slider.jsx'
import { visible } from '../components/TokenChips.jsx'
import { SOURCE } from '../lib/corpus.js'
import {
  ALPHABET,
  MAX_CONTEXT,
  TEST,
  TRAIN,
  buildModel,
  crossEntropy,
  generate,
  nextProbs,
  surprises,
} from '../lib/ngram.js'

const SHOW_NEXT = 8
const GENERATE_LENGTH = 200
const RANDOM_GUESS = Math.log(ALPHABET.length)

const link = (href, text) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {text}
  </a>
)

const tidy = (t) => t.toLowerCase().replace(/\s+/g, ' ')

// Green for characters the model expected, through yellow, to red for big surprises.
function surpriseColor(p) {
  const s = Math.min(4, -Math.log(p))
  return `hsl(${120 - 30 * s}, 75%, 82%)`
}

// The models and their scores never change, so they are worked out once, the first time
// the page is opened.
let built = null
function getModels() {
  if (!built) {
    const models = Array.from({ length: MAX_CONTEXT + 1 }, (_, n) => buildModel(TRAIN, n))
    const scores = models.map((m) => ({ train: crossEntropy(m, TRAIN), test: crossEntropy(m, TEST) }))
    built = { models, scores }
  }
  return built
}

export default function NextTokenPage() {
  const { models: MODELS, scores: SCORES } = getModels()
  const [n, setN] = useState(1)
  const [typed, setTyped] = useState('alice was beginning to get very tired of sitting by th')
  const [temp, setTemp] = useState(1)
  const [sample, setSample] = useState(null)

  const model = MODELS[n]
  const text = tidy(typed)
  const { ctx, seen, probs } = nextProbs(model, text)
  const ranked = probs
    .map((p, i) => ({ c: ALPHABET[i], p }))
    .sort((a, b) => b.p - a.p)
    .slice(0, SHOW_NEXT)
  const marks = useMemo(() => surprises(model), [model])

  function chooseN(v) {
    setN(v)
    setSample(null)
  }

  return (
    <article>
      <h1>{link('https://en.wikipedia.org/wiki/Language_model', 'Predicting the Next Token')}</h1>
      <p className="intro">
        A language model has one job. Given the text so far, it gives a probability to every
        token that could come next. To write text, it picks one of those tokens, adds it to the
        text, and repeats. GPT-2 does this with a transformer. This page does it the simplest
        possible way, by counting.
      </p>
      <p className="intro">
        To keep the counts small, the tokens here are single characters: the 26 letters, the
        space and 11 punctuation marks, 38 in all. The model looks at the last few characters
        and counts what came next after them in the training text, which is the first 90% of{' '}
        {SOURCE}. The last 10% is kept back as new text for testing, as in lesson 9. Every
        character also gets a tiny extra count, so nothing is ever given a probability of
        exactly 0.
      </p>

      <div className="neuron-layout">
        <section aria-label="Next character" className="panel">
          <label className="panel-title block-label" htmlFor="next-typed">
            Text so far
          </label>
          <textarea
            id="next-typed"
            className="query-input"
            rows={2}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
          <p className="caption">
            {n === 0
              ? 'With 0 characters of context, the model ignores the text and uses how often each character appears.'
              : `The model looks at the last ${n} character${n > 1 ? 's' : ''}: “${visible(ctx)}”. ${
                  seen > 0
                    ? `That appeared ${seen} time${seen > 1 ? 's' : ''} in the training text.`
                    : 'That never appeared in the training text, so every character is equally likely.'
                }`}
          </p>

          <h2 className="panel-title">Most likely next characters</h2>
          {ranked.map(({ c, p }) => (
            <div key={c} className="bar-row">
              <span className="bar-name">
                <code>{visible(c)}</code>
              </span>
              <div className="bar-track" aria-hidden="true">
                <div className="bar-fill" style={{ width: `${p * 100}%`, background: '#2563eb' }} />
              </div>
              <span className="bar-value">{(p * 100).toFixed(1)}%</span>
            </div>
          ))}

          <h2 className="panel-title generate-heading">Write text</h2>
          <div className="button-row">
            <button
              type="button"
              onClick={() => setSample(generate(model, text, GENERATE_LENGTH, temp))}
            >
              Generate {GENERATE_LENGTH} characters
            </button>
          </div>
          <div className="prompt-box generated" aria-live="polite">
            {sample === null ? (
              <span className="muted">Press Generate to continue the text so far.</span>
            ) : (
              <>
                <span className="muted">{text.slice(-40)}</span>
                {sample}
              </>
            )}
          </div>
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>Characters of context</legend>
            {MODELS.map((m) => (
              <label key={m.n} className="radio">
                <input
                  type="radio"
                  name="context-length"
                  checked={n === m.n}
                  onChange={() => chooseN(m.n)}
                />
                {m.n === 0 ? '0 (no context)' : `${m.n}`}
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend>Temperature</legend>
            <Slider
              label="Temperature"
              value={temp}
              min={0}
              max={2}
              step={0.1}
              digits={1}
              color="#a16207"
              onChange={(v) => {
                setTemp(v)
                setSample(null)
              }}
            />
            <p className="caption">
              Below 1, likely characters become even more likely. Above 1, the choice gets more
              even. At 0, the single most likely character is always picked.
            </p>
          </fieldset>
        </section>
      </div>

      <section className="panel test-panel" aria-labelledby="loss-heading">
        <h2 id="loss-heading" className="panel-title">
          How good is it? {link('https://en.wikipedia.org/wiki/Cross-entropy', 'Cross-entropy')}
        </h2>
        <p>
          For every character of a text, take the probability the model gave to the character
          that really came next, and work out <code>−ln(probability)</code>. The loss is the
          average of those numbers over the whole text. It is called the{' '}
          <strong>cross-entropy</strong>, and lower is better.
        </p>
        <div className="progress-grid">
          <table className="readout">
            <caption>−ln(probability) for a few probabilities</caption>
            <thead>
              <tr>
                <th scope="col">Probability given to the right character</th>
                <th scope="col">−ln</th>
              </tr>
            </thead>
            <tbody>
              {[1, 0.5, 0.1, 1 / ALPHABET.length, 0.01].map((p) => (
                <tr key={p}>
                  <td>
                    {p === 1 / ALPHABET.length
                      ? `1/${ALPHABET.length} (a random guess)`
                      : p}
                  </td>
                  <td>{(-Math.log(p)).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="readout">
            <caption>Loss for each amount of context</caption>
            <thead>
              <tr>
                <th scope="col">Context</th>
                <th scope="col">Training text</th>
                <th scope="col">New text</th>
              </tr>
            </thead>
            <tbody>
              {SCORES.map((s, i) => (
                <tr key={i} className={i === n ? 'next-row' : undefined}>
                  <th scope="row">{i === 0 ? '0 (none)' : `${i} characters`}</th>
                  <td>{s.train.toFixed(2)}</td>
                  <td>{s.test.toFixed(2)}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Random guessing</th>
                <td>{RANDOM_GUESS.toFixed(2)}</td>
                <td>{RANDOM_GUESS.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="caption">
          A perfect guess scores 0. Guessing at random among {ALPHABET.length} characters scores
          ln({ALPHABET.length}) = {RANDOM_GUESS.toFixed(2)}. The highlighted row is the context
          length chosen above.
        </p>

        <h3>The new text, colored by surprise</h3>
        <p className="caption">
          Each character of the new text is colored by the probability the model gave it, using
          the context length chosen above. Green means expected and red means a surprise. Hover
          over a character to see its numbers.
        </p>
        <p className="surprise-text">
          {marks.map((m, i) => (
            <span
              key={i}
              style={{ background: surpriseColor(m.p) }}
              title={`“${visible(m.char)}”: probability ${(m.p * 100).toFixed(1)}%, −ln = ${(-Math.log(m.p)).toFixed(2)}`}
            >
              {m.char}
            </span>
          ))}
        </p>
      </section>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            With 1 character of context, type a q. The model gives u a probability of about
            92%, because in this chapter a q is nearly always followed by u.
          </li>
          <li>
            Set the temperature to 0 and press Generate. Always taking the most likely character
            gets stuck in a loop. With 1 character of context, the text that follows “alice ”
            is “the the the …”. This is why language models pick at random from the
            probabilities instead.
          </li>
          <li>
            Set the temperature back to 1 and try each context length. With 0 characters the
            text is random letters. With 1 or 2 it starts to look like words, although most of
            them are not real.
          </li>
          <li>
            Look at the loss table. The training-text loss falls with every extra character of
            context, from 2.93 to 0.68. The new-text loss is lowest at 2 characters, 2.17, then
            rises again to 2.49 at 4. That is overfitting, as in lesson 9: the model is
            memorizing the training text.
          </li>
          <li>
            Choose 4 characters of context and generate a few times. Some stretches are copied
            from the chapter, and some are junk full of odd punctuation. Once the model writes 4
            characters it never saw together, the counts give no help and every character is
            equally likely. That happens often: about a quarter of the 4-character contexts in
            the new text never appeared in the training text.
          </li>
        </ul>

        <h2>Why counting runs out</h2>
        <p>
          Each extra character of context multiplies the number of possible contexts by 38, so
          the counts get thinner and thinner. A model that has to learn from long contexts
          cannot simply count them. It needs to learn which earlier tokens matter for the next
          one, and how. That is what attention does, in the next lesson.
        </p>

        <h2>In the GPT-2 run</h2>
        <ul>
          <li>
            The <code>train_loss</code> and <code>val_loss</code> printed by{' '}
            <code>Dist_Train.py</code> are this same cross-entropy, averaged over tokens instead
            of characters. Guessing at random among 50,257 tokens would score ln(50,257) =
            10.82. The final validation loss was 3.41.
          </li>
          <li>
            GPT-2 predicted each token from up to 256 earlier tokens, the{' '}
            <code>n_positions=256</code> setting. A table of counts for contexts that long is
            impossible, so it learned weights instead.
          </li>
          <li>
            <code>generate.py</code> writes text the same way as this page, one token at a time,
            with <code>temperature=0.8</code>. It also sets <code>top_k=50</code>, which means
            only the 50 most likely tokens can be picked.
          </li>
        </ul>
      </section>
    </article>
  )
}
