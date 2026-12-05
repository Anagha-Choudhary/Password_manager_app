/**
 * passwordGenerator.js
 * Core password generation logic for Privacy Guard.
 *
 * Supports:
 *  - Configurable length (8–64)
 *  - Toggleable character sets: uppercase, lowercase, numbers, symbols
 *  - "Easy to read" mode (removes ambiguous chars: 0, O, l, 1, I)
 *  - Passphrase mode (word-based, easier to remember)
 *  - Guaranteed inclusion of at least one char from each enabled set
 */

// ─── Character sets ───────────────────────────────────────────────────────────
const SETS = {
  upper:   'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower:   'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}|;:,.<>?',
};

const AMBIGUOUS = /[0Ol1I]/g;

// Simple wordlist for passphrase generation
const WORDS = [
  'apple','brave','cloud','dance','eagle','flame','grace','house','ivory','joker',
  'kneel','lunar','maple','north','ocean','piano','quiet','river','solar','tiger',
  'ultra','vivid','witty','xenon','yacht','zebra','amber','blaze','cedar','delta',
  'ember','frost','globe','haven','inlet','jewel','karma','laser','manga','noble',
  'orbit','prism','quilt','radar','storm','thorn','umbra','vapor','wheat','xylem',
  'yearn','zonal','abyss','birch','coral','dwell','ether','forge','glyph','hyper',
  'irony','jarth','knack','lemon','mercy','nerve','optic','pixel','quark','relay',
];

// ─── Core generator ───────────────────────────────────────────────────────────

/**
 * Generate a random password.
 * @param {object} options
 * @param {number}  options.length      - Total length (8–64)
 * @param {boolean} options.upper       - Include uppercase
 * @param {boolean} options.lower       - Include lowercase
 * @param {boolean} options.numbers     - Include numbers
 * @param {boolean} options.symbols     - Include symbols
 * @param {boolean} options.easyRead    - Exclude ambiguous characters
 * @returns {string}
 */
export function generatePassword({
  length   = 16,
  upper    = true,
  lower    = true,
  numbers  = true,
  symbols  = true,
  easyRead = false,
} = {}) {
  // Build the full alphabet from enabled sets
  let alphabet = '';
  const required = [];

  const process = (key, enabled) => {
    if (!enabled) return;
    let chars = SETS[key];
    if (easyRead) chars = chars.replace(AMBIGUOUS, '');
    if (!chars.length) return;
    alphabet += chars;
    required.push(chars); // must include at least one from each enabled set
  };

  process('upper',   upper);
  process('lower',   lower);
  process('numbers', numbers);
  process('symbols', symbols);

  if (!alphabet.length) alphabet = SETS.lower; // fallback

  const clampedLen = Math.max(required.length, Math.min(64, length));

  // Fill with random chars
  const result = Array.from({ length: clampedLen }, () => randomChar(alphabet));

  // Guarantee at least one from each required set
  required.forEach((chars, i) => {
    result[i] = randomChar(chars);
  });

  // Shuffle to avoid predictable positions
  return shuffle(result).join('');
}

/**
 * Generate a passphrase of N words joined by a separator.
 * @param {number} wordCount  - Number of words (3–8)
 * @param {string} separator  - Separator character
 * @param {boolean} capitalize
 * @param {boolean} includeNumber - Append a random 2-digit number
 */
export function generatePassphrase({
  wordCount     = 4,
  separator     = '-',
  capitalize    = true,
  includeNumber = true,
} = {}) {
  const count = Math.max(3, Math.min(8, wordCount));
  const words = Array.from({ length: count }, () => {
    const w = WORDS[Math.floor(Math.random() * WORDS.length)];
    return capitalize ? w[0].toUpperCase() + w.slice(1) : w;
  });
  if (includeNumber) words.push(String(10 + Math.floor(Math.random() * 90)));
  return words.join(separator);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function randomChar(str) {
  return str[Math.floor(Math.random() * str.length)];
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
