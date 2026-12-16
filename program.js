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
        if (text) {
          const part = { line, start, text, index: tasks.length };
          tasks.push(part);
          parts.push(part);
        }
        start += end;
        while (raw[start] === ' ') start++;
      }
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
