const word = /[\w$]/;
function isWordBreak(text, i) {
  return i > 0 && i < text.length && word.test(text[i - 1]) && word.test(text[i]);
}

// Each piece owns its spaces, so typing all tiles exactly reconstructs the
// original text. Keep punctuation with a word and prefer whitespace breaks.
export function mosaicPieces(text) {
  const words = [...text.matchAll(/[\w$]+/g)];
  if (words.length <= 1) return [text];
  const cuts = [];
  for (let i = 1; i < words.length; i++) {
    const end = words[i - 1].index + words[i - 1][0].length;
    const next = words[i].index;
    const between = text.slice(end, next);
    const offset = between.lastIndexOf(' ');
    cuts.push({ at: offset >= 0 ? end + offset + 1 : next, penalty: offset >= 0 ? 0 : 2 });
  }
  let best = Infinity,
    position;
  for (const cut of cuts) {
    const options = words.length > 2 ? cuts.filter((other) => other.at > cut.at) : [null];
    for (const b of options) {
      const bounds = b ? [0, cut.at, b.at, text.length] : [0, cut.at, text.length];
      const cost =
        cut.penalty + (b?.penalty || 0) + Math.max(...bounds.slice(1).map((v, i) => v - bounds[i]));
      if (cost < best) {
        best = cost;
        position = bounds;
      }
    }
  }
  return position.slice(1).map((end, i) => text.slice(position[i], end));
}
// Start with the existing number of prompts per line. Snap their cuts to
// the closest token boundaries and leave at least one token for every prompt.
function alignWords(raw, parts) {
  const offsets = [...raw.matchAll(/[\w$]+|[^\s\w$]/g)].map((m) => m.index);
  parts.length = Math.min(parts.length, offsets.length);
  let previous = 0;
  for (let i = 1; i < parts.length; i++) {
    const wanted = parts[i].start;
    const limit = offsets.length - (parts.length - i);
    let best = Infinity,
      cut = previous + 1;
    for (let j = previous + 1; j <= limit; j++) {
      const pos = offsets[j],
        left = raw.slice(offsets[previous], pos).trimEnd();
      const tail = raw.slice(pos);
      // Prefer a useful word on each side over a stray bracket or quote.
      const cost =
        Math.abs(pos - wanted) +
        Math.max(0, left.length - 30) * 2 +
        (word.test(left) ? 0 : 35) +
        (word.test(tail) ? 0 : 35);
      if (cost < best) {
        best = cost;
        cut = j;
      }
    }
    parts[i].start = offsets[cut];
    previous = cut;
  }
  for (let i = 0; i < parts.length; i++) {
    parts[i].text = raw.slice(parts[i].start, parts[i + 1]?.start).trimEnd();
  }
}

// Split on natural breaks where possible. Record source offsets so whitespace,
// punctuation and repeated statements always reassemble in their original positions.
export function compileProgram(source) {
  const tasks = [];
  const lines = source.split('\n').map((raw, line) => {
    const parts = [];
    if (!/^(?:[{});]+|class Solution[: {]*|public:|private:)$/.test(raw.trim())) {
      let start = raw.search(/\S/);
      while (start >= 0 && start < raw.length) {
        const rest = raw.slice(start);
        let end = Math.min(rest.length, 26);
        if (rest.length > 26) {
          const cut = rest.slice(0, 27).lastIndexOf(' ');
          if (cut >= 10) end = cut;
          else {
            const split = Math.max(
              ...[',', '(', '[', '.', '+', '-'].map((c) => rest.slice(0, 26).lastIndexOf(c)),
            );
            if (split >= 11) end = split + 1;
          }
        }
        const text = rest.slice(0, end).trimEnd();
        if (text) parts.push({ line, start, text });
        start += end;
        while (raw[start] === ' ') start++;
      }
    }
    // Adjust only broken boundaries, preserving position numbers for saved
    // stars, review cards and old file reports.
    if (parts.some((part) => isWordBreak(raw, part.start))) alignWords(raw, parts);
    for (const part of parts) {
      part.index = tasks.length;
      tasks.push(part);
    }
    return { raw, parts };
  });
  return { lines, tasks };
}
export const templates = [
  {
    id: 'starter',
    name: 'First steps',
    summary: 'Build confidence with short loops, strings and arrays.',
    slugs:
      'running-sum-of-1d-array single-number contains-duplicate two-sum valid-anagram reverse-string valid-palindrome move-zeroes binary-search climbing-stairs',
  },
  {
    id: 'interview',
    name: 'Interview essentials',
    summary: 'Practice common patterns from hashing through dynamic programming.',
    slugs:
      'two-sum best-time-to-buy-and-sell-stock valid-parentheses merge-two-sorted-lists reverse-linked-list maximum-subarray longest-substring-without-repeating-characters product-of-array-except-self 3sum merge-intervals number-of-islands course-schedule coin-change longest-increasing-subsequence',
  },
  {
    id: 'speed',
    name: 'Search & windows',
    summary: 'Narrow a search range, then maintain a moving window.',
    slugs:
      'binary-search search-insert-position sqrtx find-minimum-in-rotated-sorted-array find-peak-element maximum-average-subarray-i contains-duplicate-ii minimum-size-subarray-sum longest-repeating-character-replacement minimum-window-substring',
  },
  {
    id: 'traversal',
    name: 'Trees & graphs',
    summary: 'From depth-first walks to shortest paths and bridges.',
    slugs:
      'same-tree maximum-depth-of-binary-tree invert-binary-tree binary-tree-inorder-traversal validate-binary-search-tree flood-fill find-if-path-exists-in-graph number-of-islands rotting-oranges course-schedule network-delay-time critical-connections-in-a-network',
  },
  {
    id: 'dp',
    name: 'Dynamic programming',
    summary: 'Start with recurrences and work toward two-dimensional tables.',
    slugs:
      'fibonacci-number climbing-stairs house-robber maximum-subarray coin-change longest-increasing-subsequence edit-distance',
  },
  {
    id: 'expert',
    name: 'Expert circuit',
    summary: 'Tackle advanced structures, optimization and graph problems.',
    slugs:
      'largest-rectangle-in-histogram merge-k-sorted-lists reverse-nodes-in-k-group binary-tree-maximum-path-sum n-queens split-array-largest-sum swim-in-rising-water word-ladder critical-connections-in-a-network',
  },
].map((t) => ({ ...t, slugs: t.slugs.split(' ') }));
export const template = (id) => templates.find((t) => t.id === id);
export const timerPresets = [
  ['Quick warm-up', 30],
  ['One minute', 60],
  ['Sprint', 120],
  ['Practice', 300],
  ['Focus', 600],
  ['Deep practice', 1500],
  ['Interview', 2700],
  ['Marathon', 3600],
];
export const validDuration = (n) => Number.isInteger(n) && n >= 10 && n <= 3600;
