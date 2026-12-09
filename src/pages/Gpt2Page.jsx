import { useState } from 'react'
import { Link } from 'react-router-dom'
import Slider from '../components/Slider.jsx'

const ext = (href, text) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {text}
  </a>
)

// Results of the full GPT-2 run, read from its checkpoint files.
const EPOCHS = [
  { train: 4.5835, val: 3.7992 },
  { train: 3.7553, val: 3.568 },
  { train: 3.5901, val: 3.4796 },
  { train: 3.5156, val: 3.4359 },
  { train: 3.4727, val: 3.4076 },
]
const RANDOM_LOSS = Math.log(50257)

function EpochChart() {
  const W = 560
  const H = 260
  const M = { left: 48, right: 90, top: 16, bottom: 40 }
  const lo = 3.2
  const hi = 4.8
  const px = (i) => M.left + (i / (EPOCHS.length - 1)) * (W - M.left - M.right)
  const py = (v) => H - M.bottom - ((v - lo) / (hi - lo)) * (H - M.top - M.bottom)
  const line = (key) => EPOCHS.map((e, i) => `${i === 0 ? 'M' : 'L'}${px(i)},${py(e[key])}`).join(' ')
  const series = [
    { key: 'train', name: 'training', color: '#2563eb' },
    { key: 'val', name: 'validation', color: '#ea580c' },
  ]
  return (
    <svg
      className="diagram epoch-chart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Loss after each of the 5 epochs. Training loss fell from 4.58 to 3.47 and validation loss fell from 3.80 to 3.41."
    >
      {[3.2, 3.6, 4.0, 4.4, 4.8].map((t) => (
        <g key={t}>
          <line x1={M.left} y1={py(t)} x2={W - M.right} y2={py(t)} className="grid" />
          <text x={M.left - 8} y={py(t) + 4} textAnchor="end" className="tick">
            {t.toFixed(1)}
          </text>
        </g>
      ))}
      {EPOCHS.map((_, i) => (
        <text key={i} x={px(i)} y={H - M.bottom + 18} textAnchor="middle" className="tick">
          {i + 1}
        </text>
      ))}
      <text x={(M.left + W - M.right) / 2} y={H - 6} textAnchor="middle" className="axis-title">
        epoch
      </text>
      <text x={8} y={M.top + 10} className="axis-title">
        loss
      </text>
      {series.map((s) => (
        <g key={s.key}>
          <path d={line(s.key)} fill="none" stroke={s.color} strokeWidth="3" />
          {EPOCHS.map((e, i) => (
            <circle key={i} cx={px(i)} cy={py(e[s.key])} r="4.5" fill={s.color} />
          ))}
          <text
            x={px(EPOCHS.length - 1) + 10}
            y={py(EPOCHS[EPOCHS.length - 1][s.key]) + (s.key === 'train' ? -4 : 12)}
            className="axis-title"
            style={{ fill: s.color, fontWeight: 700 }}
          >
            {s.name}
          </text>
        </g>
      ))}
    </svg>
  )
}

const STEPS = [
  {
    title: 'The data',
    lessons: [[9, '/overfitting']],
    text: 'WikiText-103 is text from Wikipedia articles, already split into a training part with 1,801,350 lines and a validation part with 3,760 lines. The validation text is never trained on. It is the “new text” of lesson 9.',
    code: 'hf_ds = load_dataset("Salesforce/wikitext", "wikitext-103-raw-v1")\ntrain_ds = ray.data.from_huggingface(hf_ds["train"])\nval_ds = ray.data.from_huggingface(hf_ds["validation"])',
  },
  {
    title: 'Text into tokens',
    lessons: [[11, '/tokens']],
    text: 'Every line is turned into GPT-2 token IDs. Before each new article, the script adds the end-of-text token, ID 50256, so the model can tell where one article stops and the next begins.',
    code: 'encoding = tiktoken.get_encoding("gpt2")\nEOT_TOKEN = encoding.eot_token  # <|endoftext|> token ID (50256)\n...\n        if _is_article_title(text):\n            all_tokens.append(EOT_TOKEN)\n        all_tokens.extend(encoding.encode_ordinary(text + "\\n"))',
  },
  {
    title: 'Rows of 256 tokens',
    lessons: [[12, '/next-token'], [14, '/transformer']],
    text: 'The long list of tokens is cut into rows of exactly 256, the longest context the model can see. One pass over the training text, an epoch, was 118,585,856 tokens, which is 463,226 rows.',
    code: 'BLOCK_SIZE = 256\n...\n    tokens_array = np.array(all_tokens, dtype=np.int64).reshape(num_chunks, BLOCK_SIZE)',
  },
  {
    title: 'The model',
    lessons: [[13, '/attention'], [14, '/transformer']],
    text: 'A GPT-2 small transformer with random starting weights: 50,257 tokens, 256 positions, 768 numbers per token, 12 blocks and 12 attention heads. That comes to 123,849,984 weights. The settings not listed keep their GPT-2 defaults, including a dropout of 0.1, the remedy for overfitting mentioned in lesson 9.',
    code: 'model = GPT2LMHeadModel(GPT2Config(\n    vocab_size=VOCAB_SIZE,\n    n_positions=BLOCK_SIZE,\n    n_embd=768,\n    n_layer=12,\n    n_head=12,\n))',
  },
  {
    title: 'One training step',
    lessons: [[12, '/next-token'], [8, '/backprop'], [7, '/steps']],
    text: 'Each step takes 16 rows. The model predicts the next token at every position and returns the cross-entropy loss. loss.backward() finds the slope of every weight, and optimizer.step() moves them with AdamW. In between, clip_grad_norm_ checks the size of all the slopes together, and scales them down if it is over 1, so one unusual batch cannot throw the weights far off.',
    code: 'out = model(input_ids=input_ids, labels=input_ids)\nloss = out.loss\n\noptimizer.zero_grad()\nloss.backward()\ntorch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=max_grad_norm)\noptimizer.step()',
  },
  {
    title: 'The optimizer',
    lessons: [[7, '/steps']],
    text: 'AdamW with a rate of 0.0003 and a weight decay of 0.1. Over the 5 epochs it took 144,760 steps, 28,952 per epoch.',
    code: 'optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=weight_decay)\n...\nLR = 3e-4\nWEIGHT_DECAY = 0.1\nMAX_GRAD_NORM = 1.0',
  },
  {
    title: 'Checking on new text',
    lessons: [[9, '/overfitting']],
    text: 'After each epoch, the model is scored on the validation text. model.eval() switches dropout off, and torch.no_grad() skips the slopes, because nothing is learned here. Then a checkpoint is saved with the weights and AdamW’s running averages.',
    code: 'model.eval()\n...\nwith torch.no_grad():\n    for batch in val_data_shard.iter_torch_batches(...):\n        input_ids = batch["input_ids"]\n\n        out = model(input_ids=input_ids, labels=input_ids)\n        loss = out.loss\n        val_loss_sum += loss.item()',
  },
  {
    title: 'Writing text',
    lessons: [[12, '/next-token']],
    text: 'generate.py loads the saved weights into the same model and adds 100 tokens, one at a time. Each token is picked at random from the probabilities, with a temperature of 0.8, and only the 50 most likely tokens are allowed.',
    code: 'out = model.generate(\n    ids,\n    max_new_tokens=100,\n    do_sample=True,\n    temperature=0.8,\n    top_k=50,\n    pad_token_id=50256,\n)',
  },
]

export default function Gpt2Page() {
  const [loss, setLoss] = useState(EPOCHS[EPOCHS.length - 1].val)
  const choices = Math.exp(loss)
  const prob = Math.exp(-loss)

  return (
    <article>
      <h1>{ext('https://en.wikipedia.org/wiki/GPT-2', 'GPT-2, End to End')}</h1>
      <p className="intro">
        This lesson adds nothing new. It follows the GPT-2 training script,{' '}
        <code>Dist_Train.py</code>, from raw text to a trained model, and then{' '}
        <code>generate.py</code>, which uses the model to write text. Each step links to the
        lesson that explains it. The script uses a library called Ray to spread training over
        many GPUs. With one GPU, Ray simply runs the training function once, so Ray is left out
        here.
      </p>

      <ol className="pipeline">
        {STEPS.map((s) => (
          <li key={s.title} className="panel pipeline-step">
            <h2 className="panel-title">
              {s.title}{' '}
              <span className="lesson-tags">
                {s.lessons.map(([num, path]) => (
                  <Link key={num} to={path} className="lesson-tag">
                    lesson {num}
                  </Link>
                ))}
              </span>
            </h2>
            <p>{s.text}</p>
            <pre className="code-box">
              <code>{s.code}</code>
            </pre>
          </li>
        ))}
      </ol>

      <section className="panel test-panel" aria-labelledby="results-heading">
        <h2 id="results-heading" className="panel-title">
          The results
        </h2>
        <p>
          The run trained for 5 epochs, about 3 hours 10 minutes each on one RTX 4000 Ada,
          processing about 10,400 tokens per second.
        </p>
        <div className="progress-grid">
          <div>
            <EpochChart />
          </div>
          <table className="readout">
            <thead>
              <tr>
                <th scope="col">Epoch</th>
                <th scope="col">Training loss</th>
                <th scope="col">Validation loss</th>
              </tr>
            </thead>
            <tbody>
              {EPOCHS.map((e, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{e.train.toFixed(2)}</td>
                  <td>{e.val.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul>
          <li>
            The validation loss fell every epoch, so the model was still learning, not
            memorizing. With more than 100 million tokens to learn from, a model this size had
            little chance to overfit in 5 epochs.
          </li>
          <li>
            The training loss is higher than the validation loss in every epoch, the opposite of
            overfitting. There are two reasons. The training loss is an average over the whole
            epoch, including the early steps when the model was worse, while the validation loss
            is measured at the end. And during training, dropout switches off 10% of the numbers
            at random, which makes the task harder. Dropout is off during validation.
          </li>
        </ul>

        <h3>{ext('https://en.wikipedia.org/wiki/Perplexity', 'What does a loss of 3.41 mean?')}</h3>
        <p>
          The loss is the average of −ln(probability of the right token), as in lesson 12. So
          e<sup>loss</sup> tells you how unsure the model is: it is as unsure as if it were
          picking among that many equally likely tokens. This number is called the{' '}
          <strong>perplexity</strong>.
        </p>
        <Slider label="Loss" value={loss} min={0} max={11} step={0.01} color="#ea580c" onChange={setLoss} />
        <div className="button-row">
          <button type="button" onClick={() => setLoss(RANDOM_LOSS)}>
            Random guessing ({RANDOM_LOSS.toFixed(2)})
          </button>
          <button type="button" onClick={() => setLoss(EPOCHS[0].val)}>
            After epoch 1 ({EPOCHS[0].val.toFixed(2)})
          </button>
          <button type="button" onClick={() => setLoss(EPOCHS[EPOCHS.length - 1].val)}>
            After epoch 5 ({EPOCHS[EPOCHS.length - 1].val.toFixed(2)})
          </button>
        </div>
        <div className="status" role="status" aria-live="polite">
          A loss of {loss.toFixed(2)} is as unsure as picking among about{' '}
          <strong>{choices < 100 ? choices.toFixed(1) : Math.round(choices).toLocaleString()}</strong>{' '}
          equally likely tokens. On average the right token gets a probability of about{' '}
          {prob >= 0.01 ? `${(prob * 100).toFixed(1)}%` : `1 in ${Math.round(1 / prob).toLocaleString()}`}.
        </div>
        <p className="caption">
          The average here is a geometric mean, the kind that matches the logarithm in the
          loss. Many tokens are much easier to guess than this, and some are much harder.
        </p>

        <h3>Why the text it writes is still rough</h3>
        <p>
          A loss of 3.41 means the model has learned a lot about English and Wikipedia's style,
          but it still has about 30 tokens in mind for every next token. That is enough for text
          that reads like an article but wanders off the subject and makes up facts. Better
          models are larger, see far more text, read a longer context than 256 tokens, and train
          for much longer. They are built the same way as this one.
        </p>
      </section>

      <section className="try-this">
        <h2>Where each GPT-2 setting is explained</h2>
        <table className="readout">
          <thead>
            <tr>
              <th scope="col">Setting</th>
              <th scope="col">Value</th>
              <th scope="col">Lesson</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['vocab_size', '50,257', 11, '/tokens'],
              ['n_positions', '256', 14, '/transformer'],
              ['n_embd', '768', 14, '/transformer'],
              ['n_layer', '12', 14, '/transformer'],
              ['n_head', '12', 13, '/attention'],
              ['activation', 'GELU', 2, '/activations'],
              ['loss', 'cross-entropy', 12, '/next-token'],
              ['loss.backward()', 'backpropagation', 8, '/backprop'],
              ['optimizer', 'AdamW, rate 0.0003, weight decay 0.1', 7, '/steps'],
              ['validation data', 'WikiText-103 validation', 9, '/overfitting'],
              ['temperature, top_k', '0.8, 50', 12, '/next-token'],
            ].map(([setting, value, num, path]) => (
              <tr key={setting}>
                <th scope="row">
                  <code>{setting}</code>
                </th>
                <td>{value}</td>
                <td>
                  <Link to={path}>lesson {num}</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </article>
  )
}
