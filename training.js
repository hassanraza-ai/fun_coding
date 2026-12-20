import { bySlug, challenges, languages, catalog } from './challenges.js';

// Use local calendar days, including across daylight saving changes.
export function dayNumber(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}
export function daily(day = dayNumber()) {
  const pool = challenges.filter(
    (c) =>
      c.available.length === languages.length &&
      c.tier !== 'Advanced' &&
      c.program('Python').tasks.length <= 20,
  );
  return pool[(day * 1009) % pool.length];
}
export function activity(profile, today = dayNumber()) {
  const days = profile.practiceDays || {};
  let run = 0,
    best = 0,
    last = -Infinity;
  for (const date of Object.keys(days)
    .map(Number)
    .sort((a, b) => a - b)) {
    run = date === last + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    last = date;
  }
  return { streak: last >= today - 1 ? run : 0, best, seconds: days[today] || 0, days };
}
export function card(slug, index, language) {
  const text = bySlug.get(slug)?.program(language)?.tasks[index]?.text;
  return text && { slug, index, text, language, id: [language, slug, index].join('/') };
}
export function mistakes(round) {
  const list = new Map();
  for (const item of round.log) {
    if (!item.errors && item.status !== 'missed') continue;
    const c = card(item.slug, item.index, round.config.language);
    if (c && c.text === item.text) list.set(c.id, c);
  }
  return [...list.values()];
}
export function recordTraining(profile, round) {
  const { language, dailyDay } = round.config;
  const today = dayNumber(new Date(round.date));
  const days = (profile.practiceDays ||= {});
  if (round.correct) days[today] = (days[today] || 0) + round.config.duration;
  if (
    dailyDay === today &&
    round.files?.some((f) => f.slug === daily(today).slug && f.complete && !f.missed)
  ) {
    (profile.dailyWins ||= {})[today] = true;
  }
  profile.victories = (profile.victories || 0) + (round.victories || 0);
  const correct = ((profile.hits ||= {})[language] ||= {});
  const keys = ((profile.wrong ||= {})[language] ||= {});
  for (const [key, n] of Object.entries(round.keys)) keys[key] = (keys[key] || 0) + n;
  // Older rounds only have a prefix length. New rounds count individual keys, even for Mosaic.
  if (round.hits) {
    for (const [key, n] of Object.entries(round.hits)) correct[key] = (correct[key] || 0) + n;
  } else
    for (const item of round.log)
      for (const ch of item.text.slice(0, item.progress)) correct[ch] = (correct[ch] || 0) + 1;
  const deck = (profile.deck ||= {});
  for (const c of mistakes(round)) deck[c.id] = { due: today, step: 0 };
}
export function reviews(profile, language) {
  return Object.entries(profile.deck || {})
    .filter(([id]) => id.startsWith(language + '/'))
    .map(([id, entry]) => {
      const [, slug, index] = id.split('/');
      const c = card(slug, +index, language);
      return c && { ...c, ...entry };
    })
    .filter(Boolean)
    .sort((a, b) => a.due - b.due);
}
export function grade(profile, c, clean, today = dayNumber()) {
  const deck = (profile.deck ||= {});
  const entry = deck[c.id];
  if (!clean) {
    deck[c.id] = { step: 0, due: today };
    return;
  }
  if (!entry || entry.due > today) return;
  const days = [1, 3, 7][entry.step];
  if (!days) {
    delete deck[c.id];
    return;
  }
  deck[c.id] = { due: today + days, step: entry.step + 1 };
}
export function accuracyKeys(profile, lang) {
  const correct = profile.hits?.[lang] || {},
    wrong = profile.wrong?.[lang] || {};
  return [...new Set([...Object.keys(correct), ...Object.keys(wrong)])]
    .map((key) => {
      const good = correct[key] || 0,
        bad = wrong[key] || 0;
      return { key, good, bad, accuracy: Math.round((100 * good) / (good + bad)) };
    })
    .sort((a, b) => b.bad - a.bad || a.accuracy - b.accuracy);
}
export function keyLesson(lang, keys) {
  const list = [],
    seen = new Set();
  for (let i = 0; i < catalog[lang].length && list.length < 12; i++) {
    const c = catalog[lang][i],
      target = keys[list.length % keys.length];
    const item = c.program(lang).tasks.find((t) => t.text.includes(target) && !seen.has(t.text));
    if (item) {
      list.push(card(c.slug, item.index, lang));
      seen.add(item.text);
    }
  }
  return list;
}
export function trophies(profile) {
  const { best } = activity(profile);
  return [
    ['First clear', 'Type a full block', profile.cleared, 1, 'zap'],
    ['All yours', 'Finish a file without auto-fill', profile.completed || 0, 1, 'code-xml'],
    [
      'Precision',
      'Finish a round with a clear, no errors and no misses',
      profile.flawless,
      1,
      'target',
    ],
    ['On a roll', 'Chain 10 clears', profile.best, 10, 'flame'],
    [
      'Daily double',
      'Solve two daily problems',
      Object.keys(profile.dailyWins || {}).length,
      2,
      'calendar-days',
    ],
    [
      'Polyglot',
      'Clear code in three languages',
      Object.values(profile.languages).filter((x) => x.cleared).length,
      3,
      'layers',
    ],
    ['Guardian down', 'Defeat a boss', profile.victories || 0, 1, 'crown'],
    ['Regular', 'Play on 7 consecutive days', best, 7, 'award'],
    [
      'Explorer',
      'Clear blocks in every topic',
      Object.values(profile.topics).filter((x) => x.cleared).length,
      16,
      'map',
    ],
  ];
}
