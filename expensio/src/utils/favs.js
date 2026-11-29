// An item must appear at least this many times in a year to be a "fav"
export const MIN_TIMES = 5;

// Any expense whose name contains one of these words is counted under that word.
// "Chicken Biryani", "Veg biryani" and "Biryani" all become one item: Biryani.
// Write words in singular form. Add your own whenever you like.
export const FAV_KEYWORDS = [
  // meals & snacks
  'biryani', 'momo', 'pizza', 'burger', 'roll', 'sandwich', 'maggi', 'noodle',
  'dosa', 'paratha', 'samosa', 'chaat', 'pav bhaji', 'thali', 'pasta', 'fries',
  'chip', 'oreo',
  // drinks
  'coffee', 'chai', 'tea', 'shake', 'lassi', 'juice', 'coke',
  // subscriptions & regulars
  'spotify', 'netflix', 'hotstar', 'prime', 'youtube',
];

const KEYWORD_SET = new Set(
  FAV_KEYWORDS.filter(k => !k.includes(' ')).map(k => k.toLowerCase())
);
const PHRASES = FAV_KEYWORDS.filter(k => k.includes(' ')).map(k => k.toLowerCase());

export function normalizeName(name = '') {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\/\\]/g, ' ')
    .replace(/\s+/g, ' ');
}

function capitalize(s = '') {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function topKey(counts) {
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
}

// "momos" -> ["momos", "momo"], "sandwiches" -> ["sandwiches", "sandwiche", "sandwich"]
function singularForms(word) {
  const forms = [word];
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) {
    forms.push(word.slice(0, -1));
  }
  if (word.length > 4 && word.endsWith('es')) {
    forms.push(word.slice(0, -2));
  }
  return forms;
}

// Decide which "fav item" an expense name belongs to.
// If several keywords appear, the last one wins ("egg roll" -> roll).
export function groupFor(name = '') {
  const normalized = normalizeName(name);
  const lettersOnly = normalized
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const padded = ` ${lettersOnly} `;

  // multi-word keywords, e.g. "pav bhaji"
  for (const phrase of PHRASES) {
    if (padded.includes(` ${phrase} `)) return { key: phrase, word: phrase };
  }

  const words = lettersOnly.split(' ').filter(Boolean);
  for (let i = words.length - 1; i >= 0; i--) {
    const hit = singularForms(words[i]).find(f => KEYWORD_SET.has(f));
    if (hit) return { key: hit, word: words[i] };
  }

  // no keyword found -> match by the exact name
  return { key: normalized, word: null };
}

// The different names inside one group, most frequent first
export function groupVariants(exps) {
  const map = {};
  exps.forEach(e => {
    const nk = normalizeName(e.name);
    if (!map[nk]) map[nk] = { name: e.name.trim(), count: 0 };
    map[nk].count += 1;
  });
  return Object.values(map).sort((a, b) => b.count - a.count);
}

// Display name for a group
export function groupLabel(exps) {
  const words = {};
  exps.forEach(e => {
    const { word } = groupFor(e.name);
    if (word) words[word] = (words[word] || 0) + 1;
  });
  if (Object.keys(words).length) return capitalize(topKey(words));
  return groupVariants(exps)[0]?.name || '';
}

export function buildFavs(expenses) {
  const groups = {};

  expenses.forEach(exp => {
    const { key } = groupFor(exp.name);
    if (!key) return;
    if (!groups[key]) groups[key] = { key, exps: [], total: 0 };
    groups[key].exps.push(exp);
    groups[key].total += exp.amount;
  });

  return Object.values(groups)
    .filter(g => g.exps.length >= MIN_TIMES)
    .map(g => ({
      key: g.key,
      name: groupLabel(g.exps),
      count: g.exps.length,
      total: g.total,
      avg: Math.round(g.total / g.exps.length),
      variants: groupVariants(g.exps)
    }))
    .sort((a, b) => b.count - a.count || b.total - a.total);
}