import { useMemo, useState } from 'react'
import TokenChips, { visible } from '../components/TokenChips.jsx'
import { baseSymbols, encode, idMap, learnMerges } from '../lib/bpe.js'
import { CHAPTER, OPENING, SOURCE } from '../lib/corpus.js'

const MAX_MERGES = 400
const SHOW_TOKENS = 1500

const SOURCES = [
  { key: 'opening', label: 'The opening two paragraphs' },
  { key: 'chapter', label: 'All of chapter 1' },
  { key: 'own', label: 'Your own text' },
]

const OWN_DEFAULT = 'the rabbit ran down the rabbit hole, and alice ran after the rabbit.'

// The lesson ignores capital letters, and treats line breaks as spaces.
const tidy = (t) => t.toLowerCase().replace(/\s+/g, ' ').trim()

const link = (href, text) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {text}
  </a>
)

// The first ten tokens of the first training row in the GPT-2 run, checked with tiktoken.
const GPT2_ROW = [
  [198, 'a line break'],
  [50256, '<|endoftext|>'],
  [796, ' ='],
  [569, ' V'],
  [18354, 'alky'],
  [7496, 'ria'],
  [17740, ' Chronicles'],
  [6711, ' III'],
  [796, ' ='],
  [220, ' '],
]

export default function TokensPage() {
  const [sourceKey, setSourceKey] = useState('opening')
  const [own, setOwn] = useState(OWN_DEFAULT)
  const [k, setK] = useState(0)
  const [tryText, setTryText] = useState('the white rabbit ran down the hole')

  const text = sourceKey === 'opening' ? OPENING : sourceKey === 'chapter' ? CHAPTER : tidy(own)
  const merges = useMemo(() => learnMerges(text, MAX_MERGES), [text])
  const base = useMemo(() => baseSymbols(text), [text])
  const idOf = useMemo(() => idMap(base, merges), [base, merges])
  const done = Math.min(k, merges.length)
  const tokens = useMemo(() => encode(text, merges, done), [text, merges, done])
  const tryTokens = encode(tidy(tryText), merges, done)
  const unknownCount = tryTokens.filter((t) => idOf(t) === null).length
  const last = done > 0 ? merges[done - 1] : null
  const next = done < merges.length ? merges[done] : null

  function chooseSource(key) {
    setSourceKey(key)
    setK(0)
  }

  const go = (n) => setK(Math.max(0, Math.min(merges.length, done + n)))

  return (
    <article>
      <h1>{link('https://en.wikipedia.org/wiki/Byte-pair_encoding', 'Tokens')}</h1>
      <p className="intro">
        A neural network only works with numbers, so text has to be turned into numbers
        before a language model can read it. The text is cut into pieces called{' '}
        <strong>tokens</strong>, and every possible token has an ID number. The model sees
        only the list of IDs.
      </p>
      <p className="intro">
        What should a token be? Whole words would need an enormous list, and any word not on
        the list could not be read at all. Single letters avoid that, but make every text very
        long. GPT-2 uses pieces in between, found by a method called{' '}
        {link('https://en.wikipedia.org/wiki/Byte-pair_encoding', 'byte-pair encoding')}:
      </p>
      <ol className="intro">
        <li>Start with every single character as a token.</li>
        <li>Count every pair of neighboring tokens in some training text.</li>
        <li>Join the most common pair into one new token.</li>
        <li>Repeat.</li>
      </ol>
      <p className="intro">
        Common words end up as one token, while rare words stay split into smaller pieces.
        Each word keeps the space in front of it, shown here as ␣, and a token never joins the
        end of one word to the start of the next. The text is from {SOURCE}, which is in the
        public domain. To keep it small, this page ignores capital letters.
      </p>

      <div className="neuron-layout">
        <section aria-label="Tokens of the training text" className="panel">
          <div
            className={done === merges.length && merges.length > 0 ? 'status fired' : 'status'}
            role="status"
            aria-live="polite"
          >
            {done === 0
              ? 'No merges yet: every character is its own token.'
              : `Merge ${done}: ${visible(last.a)} + ${visible(last.b)} → ${visible(last.token)} (this pair appeared ${last.count} times).`}
          </div>

          <table className="readout">
            <tbody>
              <tr>
                <th scope="row">Characters in the text</th>
                <td>{text.length.toLocaleString()}</td>
              </tr>
              <tr>
                <th scope="row">Tokens now</th>
                <td>
                  {tokens.length.toLocaleString()}
                  {tokens.length > 0 && ` (${(text.length / tokens.length).toFixed(2)} characters per token)`}
                </td>
              </tr>
              <tr>
                <th scope="row">Vocabulary</th>
                <td>
                  {base.length} single characters + {done} merged tokens = {base.length + done}
                </td>
              </tr>
            </tbody>
          </table>

          <h2 className="panel-title token-heading">The text, split into tokens</h2>
          <TokenChips tokens={tokens} limit={SHOW_TOKENS} />
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>Training text</legend>
            {SOURCES.map((s) => (
              <label key={s.key} className="radio">
                <input
                  type="radio"
                  name="bpe-source"
                  checked={sourceKey === s.key}
                  onChange={() => chooseSource(s.key)}
                />
                {s.label}
              </label>
            ))}
            {sourceKey === 'own' && (
              <textarea
                className="query-input own-text"
                aria-label="Your own training text"
                rows={4}
                value={own}
                onChange={(e) => {
                  setOwn(e.target.value)
                  setK(0)
                }}
              />
            )}
          </fieldset>

          <fieldset>
            <legend>Merge</legend>
            <div className="button-row">
              <button type="button" disabled={!next} onClick={() => go(1)}>
                Merge 1
              </button>
              <button type="button" disabled={!next} onClick={() => go(10)}>
                Merge 10
              </button>
              <button type="button" disabled={!next} onClick={() => go(merges.length)}>
                Merge all
              </button>
            </div>
            <div className="button-row">
              <button type="button" disabled={done === 0} onClick={() => go(-1)}>
                Undo last merge
              </button>
              <button type="button" disabled={done === 0} onClick={() => setK(0)}>
                Reset
              </button>
            </div>
            <p className="caption">
              {next
                ? `Next: ${visible(next.a)} + ${visible(next.b)} → ${visible(next.token)} (${next.count} times).`
                : merges.length === MAX_MERGES
                  ? `This page stops at ${MAX_MERGES} merges.`
                  : 'Done: no pair of tokens appears more than once.'}
            </p>
          </fieldset>

          <fieldset>
            <legend>Merged tokens so far</legend>
            {done === 0 ? (
              <p className="caption">None yet.</p>
            ) : (
              <ol className="merge-list">
                {merges.slice(0, done).map((m, i) => (
                  <li key={i}>
                    <code>{visible(m.token)}</code>
                  </li>
                ))}
              </ol>
            )}
          </fieldset>
        </section>
      </div>

      <section className="panel test-panel" aria-labelledby="try-heading">
        <h2 id="try-heading" className="panel-title">
          Split your own sentence
        </h2>
        <label className="visually-hidden" htmlFor="bpe-try">
          Sentence to split into tokens
        </label>
        <input
          id="bpe-try"
          type="text"
          className="query-input"
          value={tryText}
          onChange={(e) => setTryText(e.target.value)}
        />
        <p className="caption">
          Split with the {done} merges made so far. The number under each token is its ID,
          which is what a model would actually receive.
          {unknownCount > 0 &&
            ` A ? marks a character that never appeared in the training text, so it has no ID.`}
        </p>
        <TokenChips tokens={tryTokens} idOf={idOf} />
      </section>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            With the opening paragraphs, press “Merge 1” a few times. The first merge joins h
            and e, which appear side by side 18 times. Watch the token count go down as pairs
            are joined.
          </li>
          <li>
            Keep merging. In my test ␣the became a token at merge 10, and “Merge all” stopped
            after 91 merges, when no pair appeared twice. The 592 characters became 251 tokens.
          </li>
          <li>
            Switch to all of chapter 1 and press “Merge all”. Common words such as ␣the, ␣and,
            ␣she and ␣alice become single tokens, and so does ␣rabbit.
          </li>
          <li>
            Then split “the white rabbit ran down the hole”. ␣rabbit, ␣down and ␣the are single
            tokens, while white, ran and hole are split into two pieces each. The first “the”
            has no space in front of it, so it is not the same token as ␣the and gets split into
            t and he. GPT-2 has the same quirk.
          </li>
          <li>
            Split a rare word such as “hippopotamus”. It never appeared in the chapter, so it
            breaks into small pieces. Nothing is lost, because any word can still be spelled
            out from smaller tokens.
          </li>
          <li>
            Type a digit into the sentence. This page started from the characters in the
            training text, which has no digits, so it has no ID for one and shows a ?.
          </li>
        </ul>

        <h2>The GPT-2 tokenizer</h2>
        <p>
          The GPT-2 run used the same method at a much larger scale. Its tokenizer started from
          the 256 possible values of a byte instead of from letters, made 50,000 merges, and
          added one special end-of-text token: 256 + 50,000 + 1 = 50,257 tokens. That is the{' '}
          <code>VOCAB_SIZE = 50257</code> in <code>Dist_Train.py</code>. Starting from bytes
          means any text at all can be encoded, including the Japanese characters in the
          training data, so there is never an unknown character. It also keeps capital letters:
          ␣the is token 262, ␣The is token 383, and “the” with no space is token 1169.
        </p>
        <p>
          These are the first ten tokens of the first training row printed by the GPT-2 run. The
          rare word Valkyria needed three tokens, while ␣Chronicles is common enough to be one.
        </p>
        <table className="readout gpt2-tokens">
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Token</th>
            </tr>
          </thead>
          <tbody>
            {GPT2_ROW.map(([id, tok], i) => (
              <tr key={i}>
                <td>{id}</td>
                <td>
                  <code>{id === 198 || id === 50256 ? tok : visible(tok)}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="caption">
          Token 50256 is the end-of-text token, which the training script put in front of each
          new Wikipedia article.
        </p>
      </section>
    </article>
  )
}
