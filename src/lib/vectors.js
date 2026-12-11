// Embeddings and vector search, with word vectors set by hand for teaching.
// Each word gets a few numbers, one per "meaning" below. A sentence's vector is the
// sum of its words' vectors. Real embedding models learn their vectors by training,
// and use hundreds of numbers instead of 8.

// Listed in the order they sit around the circle on the map, so related meanings
// are next to each other.
export const DIMS = [
  { key: 'accounts', name: 'accounts', color: '#7c3aed' },
  { key: 'devices', name: 'devices', color: '#2563eb' },
  { key: 'pets', name: 'pets', color: '#0891b2' },
  { key: 'eating', name: 'eating', color: '#16a34a' },
  { key: 'cooking', name: 'cooking', color: '#65a30d' },
  { key: 'weather', name: 'weather', color: '#ca8a04' },
  { key: 'travel', name: 'travel', color: '#ea580c' },
  { key: 'sports', name: 'sports', color: '#dc2626' },
]

const one = (key, extra = {}) => ({ [key]: 1, ...extra })
const acc = () => one('accounts', { devices: 0.3 })
const dev = () => one('devices', { accounts: 0.3 })
const eat = () => one('eating', { cooking: 0.3 })
const cook = () => one('cooking', { eating: 0.3 })

const group = (words, make) => Object.fromEntries(words.map((w) => [w, make()]))

export const WORDS = {
  ...group(['password', 'passwords', 'login', 'log', 'sign', 'account', 'email', 'reset', 'forgot', 'username'], acc),
  ...group(['laptop', 'computer', 'screen', 'software', 'update', 'app', 'crash', 'wifi', 'internet', 'keyboard', 'connect'], dev),
  ...group(['dog', 'dogs', 'puppy', 'cat', 'cats', 'kitten', 'pet', 'pets', 'vet', 'bark', 'barks', 'bird', 'birds', 'leash'], () => one('pets')),
  ...group(['eat', 'eating', 'dinner', 'lunch', 'breakfast', 'meal', 'pizza', 'hungry', 'snack', 'food'], eat),
  ...group(['recipe', 'cook', 'cooking', 'bake', 'baking', 'bread', 'pasta', 'oven', 'cake'], cook),
  ...group(['rain', 'raining', 'rainy', 'wet', 'sunny', 'snow', 'storm', 'forecast', 'umbrella', 'cold', 'wind', 'weather', 'cloudy'], () => one('weather')),
  ...group(['football', 'soccer', 'goal', 'team', 'match', 'scored', 'tennis', 'basketball', 'player', 'training', 'won', 'running'], () => one('sports')),
  ...group(['flight', 'flights', 'airport', 'hotel', 'trip', 'holiday', 'vacation', 'passport', 'luggage', 'tickets', 'delayed'], () => one('travel')),
  // Words that belong to two meanings.
  walk: { pets: 0.6, sports: 0.4 },
  soup: { eating: 1, cooking: 0.3, weather: 0.2 },
  hot: { weather: 0.7, cooking: 0.3 },
  apple: { eating: 0.6, devices: 0.4 },
  mouse: { devices: 0.6, pets: 0.4 },
  beach: { travel: 0.7, weather: 0.3 },
  sea: { travel: 0.7, weather: 0.3 },
  train: { travel: 0.8, sports: 0.2 },
}

// Common words that carry little meaning. Keyword search skips them.
export const STOPWORDS = new Set(
  `a an the i my me you your we our us is are was were be been it its to of in on at for
  and or but do does did how what who when where why will would can cannot not no this
  that these those with by every all his her their from after before keeps going says
  said made make get got some something should often long simple day week late near
  cheap again starts six morning work just very too so if then there here out about`.split(/\s+/),
)

export const SENTENCES = [
  'How do I reset my password?',
  'Sign in to your email account.',
  'Check your email to change your username.',
  'My laptop screen keeps going black.',
  'The software update made the app crash.',
  'I cannot connect to the wifi.',
  'My dog barks at every bird.',
  'How often should I feed a kitten?',
  'The vet said the puppy is healthy.',
  'Take the dog for a walk on a leash.',
  'Our cat sleeps on the warm laptop.',
  'Pizza for dinner tonight.',
  'What can I eat for a quick lunch?',
  'Soup is a good meal on a cold day.',
  'A simple recipe for bread.',
  'How long should pasta cook?',
  'Bake the cake in a hot oven.',
  'Will it rain tomorrow?',
  'The forecast says a storm is coming.',
  'Bring an umbrella, it is raining.',
  'Snow and cold wind all week.',
  'A sunny day at the beach.',
  'Our team scored a late goal.',
  'Who won the football match?',
  'Tennis training starts at six.',
  'The basketball player hurt his knee.',
  'Running every morning before work.',
  'Our flight was delayed at the airport.',
  'Book a hotel near the beach.',
  'Remember to pack your passport.',
  'Lost luggage after a long trip.',
  'Cheap train tickets for the holiday.',
]

export const PRESETS = [
  'I forgot my login',
  'Is it going to be wet outside?',
  'Something to eat tonight',
  'My mouse stopped working',
  'A holiday by the sea',
]

export function tokens(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
}

// The meaning that contributes most to a vector. A tie goes to the meaning that comes
// first in DIMS, which is also the order around the map.
export function mainMeaning(vec) {
  let best = DIMS[0]
  for (const d of DIMS) if (vec[d.key] > vec[best.key]) best = d
  return best.key
}

// Returns the sentence's vector, plus which words were used and which were not known.
export function embed(text) {
  const vec = Object.fromEntries(DIMS.map((d) => [d.key, 0]))
  const known = []
  const unknown = []
  for (const t of tokens(text)) {
    const w = WORDS[t]
    if (w) {
      known.push(t)
      for (const [k, v] of Object.entries(w)) vec[k] += v
    } else if (!STOPWORDS.has(t)) {
      unknown.push(t)
    }
  }
  return { vec, known, unknown }
}

const asArray = (vec) => DIMS.map((d) => vec[d.key])
const length = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0))

// Cosine similarity: 1 means pointing the same way, 0 means unrelated. Only the
// direction of the vectors matters, not how long they are.
export function cosine(a, b) {
  const x = asArray(a)
  const y = asArray(b)
  const la = length(x)
  const lb = length(y)
  if (la === 0 || lb === 0) return 0
  return x.reduce((s, v, i) => s + v * y[i], 0) / (la * lb)
}

// Keyword search: how many meaningful words the two texts share exactly.
export function sharedWords(a, b) {
  const words = (t) => new Set(tokens(t).filter((w) => !STOPWORDS.has(w)))
  const B = words(b)
  return [...words(a)].filter((w) => B.has(w))
}

// Draw a vector on the map: each meaning pulls the point toward its own direction
// around the circle, in proportion to its share of the vector. A sentence about one
// meaning sits at that meaning's spot on the edge, and a mixed one sits between.
export function project(vec) {
  const values = asArray(vec)
  const total = values.reduce((s, v) => s + v, 0)
  if (total === 0) return { x: 0, y: 0 }
  let x = 0
  let y = 0
  values.forEach((v, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / DIMS.length
    x += (v / total) * Math.cos(angle)
    y += (v / total) * Math.sin(angle)
  })
  return { x, y }
}

export function search(query) {
  const q = embed(query)
  return SENTENCES.map((text, id) => {
    const e = embed(text)
    return { id, text, vec: e.vec, score: cosine(q.vec, e.vec), shared: sharedWords(query, text) }
  })
}
