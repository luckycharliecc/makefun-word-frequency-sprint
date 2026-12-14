import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const name = readdirSync('/input')[0];
const buf = readFileSync('/input/' + name);
const n = buf.length;

// Open-addressing table over word bytes: counting allocates no substrings,
// and full byte comparison on a hash hit keeps hash-collision pairs apart.
let cap = 1 << 15;
while (cap < n / 4 && cap < (1 << 19)) cap <<= 1;
const mask = cap - 1;
const hashes = new Int32Array(cap);
const starts = new Int32Array(cap);
const lens = new Int32Array(cap);
const counts = new Int32Array(cap);

let i = 0;
while (i < n) {
  let b = buf[i];
  if (b < 97 || b > 122) { i++; continue; }
  const start = i;
  let h = 2166136261 | 0;
  while (i < n) {
    b = buf[i];
    if (b < 97 || b > 122) break;
    h = Math.imul(h ^ b, 16777619);
    i++;
  }
  const len = i - start;
  h = (h ^ len) | 1;
  let slot = h & mask;
  for (;;) {
    const sh = hashes[slot];
    if (sh === 0) {
      hashes[slot] = h; starts[slot] = start; lens[slot] = len; counts[slot] = 1;
      break;
    }
    if (sh === h && lens[slot] === len) {
      const s2 = starts[slot];
      let same = true;
      for (let k = 0; k < len; k++) {
        if (buf[start + k] !== buf[s2 + k]) { same = false; break; }
      }
      if (same) { counts[slot]++; break; }
    }
    slot = (slot + 1) & mask;
  }
}

// Lexicographic byte order between two table slots.
function lexLess(a, b) {
  const la = lens[a], lb = lens[b];
  const sa = starts[a], sb = starts[b];
  const m = la < lb ? la : lb;
  for (let k = 0; k < m; k++) {
    const d = buf[sa + k] - buf[sb + k];
    if (d !== 0) return d < 0;
  }
  return la < lb;
}

// Keep the best ten: count descending, then word ascending.
const top = [];
for (let slot = 0; slot < cap; slot++) {
  if (hashes[slot] === 0) continue;
  const c = counts[slot];
  if (top.length === 10) {
    const last = top[9];
    if (c < counts[last]) continue;
    if (c === counts[last] && !lexLess(slot, last)) continue;
  }
  let pos = top.length;
  while (pos > 0) {
    const prev = top[pos - 1];
    if (counts[prev] > c) break;
    if (counts[prev] === c && lexLess(prev, slot)) break;
    pos--;
  }
  top.splice(pos, 0, slot);
  if (top.length > 10) top.length = 10;
}

let out = '';
for (const slot of top) {
  out += buf.toString('latin1', starts[slot], starts[slot] + lens[slot]) + ' ' + counts[slot] + '\n';
}
mkdirSync('/output', { recursive: true });
writeFileSync('/output/' + name.replace(/\.in$/, '.out'), out);
