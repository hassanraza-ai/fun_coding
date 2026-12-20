import { challenges, languages } from './challenges.js';
import { solved } from './game.js';
import { recordTraining } from './training.js';
const lookup = new Map(challenges.map((c) => [c.slug, c]));
export const mapRows = [
  ['Arrays', 'Strings', 'Math & bits'],
  ['Two pointers', 'Binary search', 'Stacks', 'Linked lists'],
  ['Sliding window', 'Intervals', 'Greedy', 'Trees'],
  ['Backtracking', 'Heaps', 'Graphs'],
  ['Dynamic programming', 'Advanced graphs'],
];
export const routes = [
  [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 2],
    [2, 1],
    [2, 3],
  ],
  [
    [0, 0],
    [1, 1],
    [1, 2],
    [2, 2],
    [2, 3],
    [3, 3],
  ],
  [
    [0, 0],
    [1, 1],
    [2, 1],
    [2, 2],
    [3, 0],
    [3, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
];
export const topicsOnMap = mapRows.flat();
export function fresh() {
  return {
    completed: 0,
    games: 0,
    seconds: 0,
    score: 0,
    fastest: 0,
    best: 0,
    clean: 0,
    flawless: 0,
    cleared: 0,
    missed: 0,
    correct: 0,
    errors: 0,
    keys: {},
    topics: {},
    problems: {},
    routes: {},
    languages: {},
    days: {},
    xp: 0,
  };
}
function summary() {
  return {
    games: 0,
    correct: 0,
    errors: 0,
    cleared: 0,
    missed: 0,
    points: 0,
    seconds: 0,
    clean: 0,
  };
}
export function addRound(total, round) {
  const { language, duration } = round.config;
  recordTraining(total, round);
  total.completed = (total.completed || 0) + (round.files?.filter(solved).length || 0);
  if (round.config.route && round.files) {
    const routes = ((total.routes ||= {})[language] ||= {});
    const completed = (routes[round.config.route] ||= []);
    for (const file of round.files)
      if (solved(file) && !completed.includes(file.slug)) completed.push(file.slug);
  }
  const day = new Date(round.date);
  const key = [day.getFullYear(), day.getMonth() + 1, day.getDate()].join('-');
  total.days[key] = (total.days[key] || 0) + duration;
  total.seconds += duration;
  total.games++;
  total.fastest = Math.max(total.fastest, round.wpm);
  total.best = Math.max(total.best, round.best);
  if (round.cleared && !round.errors && !round.missed) total.flawless++;
  for (const field of ['score', 'correct', 'errors', 'cleared', 'missed'])
    total[field] += round[field];
  for (const [key, n] of Object.entries(round.keys)) total.keys[key] = (total.keys[key] || 0) + n;
  const lang = (total.languages[language] ||= summary());
  lang.duration = (lang.duration || 0) + duration;
  const visited = new Set();
  for (const item of round.log) {
    const challenge = lookup.get(item.slug);
    if (!challenge) continue;
    const topic = (total.topics[challenge.topic] ||= summary());
    const problem = (total.problems[item.slug] ||= { ...summary(), lines: {} });
    for (const bucket of [topic, problem, lang]) {
      if (!visited.has(bucket)) {
        bucket.games++;
        visited.add(bucket);
      }
      bucket.correct += item.progress;
      bucket.errors += item.errors;
      bucket.points += item.points;
      if (item.status === 'cleared') {
        bucket.cleared++;
        bucket.seconds += item.end - item.start;
        if (!item.errors) bucket.clean++;
      }
      if (item.status === 'missed') bucket.missed++;
    }
    if (item.status === 'cleared') {
      if (!item.errors) total.clean++;
      const ids = Number.isInteger(item.index)
        ? ((problem.parts ||= {})[language] ||= [])
        : (problem.lines[language] ||= []);
      const index = item.index ?? challenge.legacy?.[language]?.indexOf(item.text) ?? -1;
      if (index >= 0 && !ids.includes(index)) {
        ids.push(index);
        total.xp += 15;
      }
      total.xp += item.errors ? 5 : 10;
    }
  }
  return total;
}
export function stars(total, c) {
  const problem = total.problems[c.slug];
  if (!problem) return 0;
  const rating = (n, size) => (n >= size ? 3 : n >= 3 ? 2 : n ? 1 : 0);
  return Math.max(
    ...languages.map((l) => {
      const legacy = rating(problem.lines?.[l]?.length || 0, c.legacy?.[l]?.length || Infinity);
      const n = problem.parts?.[l]?.length || 0;
      return n ? Math.max(legacy, rating(n, c.program(l).tasks.length)) : legacy;
    }),
  );
}
export function summaryOf(total, list = challenges) {
  const ratings = list.map((c) => stars(total, c));
  return {
    touched: ratings.filter((n) => n > 0).length,
    mastered: ratings.filter((n) => n === 3).length,
    stars: ratings.reduce((s, n) => s + n, 0),
    size: list.length,
  };
}
export function percentOf(n, d) {
  return d ? Math.round((100 * n) / d) + '%' : '—';
}
export const keyAccuracy = (m) => percentOf(m.correct, m.correct + m.errors);
export const completion = (m) => percentOf(m.cleared, m.cleared + m.missed);
export const meanTime = (m) => (m.cleared ? (m.seconds / m.cleared).toFixed(1) + 's' : '—');
export const level = (xp) => 1 + Math.floor(xp / 250);
