import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan, Round, accuracy, speed, pool, clock } from '../game.js';
import { templates, timerPresets, validDuration, mosaicPieces } from '../program.js';
import { bySlug, challenges, topics, languages, catalog } from '../challenges.js';

const config = { language: 'Python', duration: 30, level: 'Normal', topic: '', slug: '' };
function round() {
  const game = new Round({ ...config, slug: 'two-sum' });
  game.advance(0);
  return game;
}

test('ten languages cover all topics and roadmaps with distinct, playable programs', () => {
  assert.equal(topics.length, 16);
  assert.deepEqual(languages, [
    'Python',
    'JavaScript',
    'C++',
    'TypeScript',
    'Java',
    'C#',
    'C',
    'Rust',
    'PHP',
    'Go',
  ]);
  assert.deepEqual(
    languages.map((l) => catalog[l].length),
    [1000, 1000, 1000, 1000, 1000, 541, 487, 888, 162, 985],
  );
  assert.equal(bySlug.size, 1000);
  assert.equal(new Set(challenges.map((c) => c.id)).size, 1000);
  for (const language of languages) {
    const distinct = new Set();
    const list = catalog[language];
    assert.deepEqual(new Set(list.map((c) => c.topic)), new Set(topics));
    for (const { id, slugs } of templates) {
      assert.deepEqual(plan({ language, route: id }), slugs);
      for (const slug of slugs) assert.ok(bySlug.get(slug).program(language));
    }
    assert.equal(plan({ language }).length, list.length);
    for (const c of list) {
      const { lines, tasks } = c.program(language);
      distinct.add(lines.map((l) => l.raw).join('\n'));
      assert.ok(tasks.length >= 2, c.slug);
      assert.deepEqual(
        tasks,
        lines.flatMap((l) => l.parts),
      );
      assert.equal(pool({ ...config, slug: c.slug, language }).length, tasks.length);
      tasks.forEach(({ text, line, start, index }, i) => {
        assert.equal(i, index);
        assert.match(text, /^[ -~]+$/);
        if (text.length > 48) assert.match(text, /^[\w$]+$/);
        const tiles = mosaicPieces(text);
        assert.equal(tiles.join(''), text);
        assert.ok(tiles.length >= 1 && tiles.length <= 3);
        const raw = lines[line].raw;
        let boundary = start;
        for (const part of tiles) {
          assert.ok(part.length);
          assert.ok(!(/[\w$]/.test(raw[boundary - 1] || '') && /[\w$]/.test(raw[boundary])), text);
          boundary += part.length;
        }
        assert.equal(text.trim(), text);
        assert.equal(lines[line].raw.slice(start, start + text.length), text);
      });
      for (const { raw, parts } of lines) {
        if (!parts.length) continue;
        let offset = 0;
        for (const part of parts) {
          assert.equal(raw.slice(offset, part.start).trim(), '');
          offset = part.start + part.text.length;
        }
        assert.equal(raw.slice(offset).trim(), '');
      }
    }
    assert.equal(distinct.size, list.length);
  }
});

test('wrong keys count once and do not advance, streak bonuses reset', () => {
  const game = round();
  const first = game.live[0];
  game.type(first.text[0]);
  game.type('~');
  assert.equal(first.progress, 1);
  assert.equal(game.errors, 1);
  assert.equal(game.keys[first.text[1]], 1);
  assert.equal(accuracy(game), 50);
  for (const key of first.text.slice(1)) game.type(key);
  assert.equal(game.score, first.text.length * 10);
  game.advance(3);
  const second = game.live[0];
  for (const key of second.text) game.type(key);
  assert.equal(game.best, 2);
  assert.equal(second.points, second.text.length * 10 + 5);
  game.advance(4);
  game.type('~');
  assert.equal(game.streak, 0);
  assert.equal(game.cleared, 2);
  assert.equal(game.intervals[0].errors, 2);
});

test('switching preserves progress and stationary positions do not collide', () => {
  const game = round();
  game.advance(4);
  game.advance(8);
  const [a, b, c] = game.live;
  game.type(a.text[0]);
  game.switch();
  assert.equal(game.target, b);
  for (const key of b.text) game.type(key);
  game.advance(11);
  assert.equal(game.missed, 1);
  assert.equal(a.progress, 1);
  assert.equal(c.status, 'remaining');
  assert.equal(game.intervals[2].missed, 1);
  assert.equal(game.streak, 0);
});

test('elapsed time determines drops and the buzzer leaves live items neutral', () => {
  const game = round();
  game.advance(11);
  assert.equal(game.missed, 1);
  game.advance(22);
  assert.equal(game.missed, 2);
  game.advance(30);
  assert.ok(game.finished);
  assert.equal(game.result().accuracy, null);
  assert.equal(game.missed, 2);
  assert.equal(game.log[2].status, 'remaining');
  game.type('a');
  assert.equal(game.correct, 0);
  assert.equal(clock(120), '02:00');
  assert.equal(speed(125, 30), 50);
});

test('a full mixed game reconciles all counters across intervals and logs', () => {
  for (const language of languages)
    for (const level of ['Easy', 'Normal', 'Hard']) {
      const game = new Round({ ...config, language, level, duration: 120 });
      for (let t = 0; t <= 1200; t++) {
        game.advance(t / 10);
        assert.equal(new Set(game.live.map((x) => x.slot)).size, game.live.length);
        if (t % 8 === 0) game.switch();
        if (!game.finished && t % 3 === 0) {
          const item = game.target || game.live[0];
          game.type(t % 7 ? item.text[item.progress] : '~');
        }
      }
      for (const field of ['correct', 'errors', 'missed', 'cleared']) {
        assert.equal(
          game[field],
          game.intervals.reduce((n, x) => n + x[field], 0),
        );
      }
      assert.equal(
        game.score,
        game.log.reduce((n, x) => n + x.points, 0),
      );
      assert.equal(
        game.correct,
        game.log.reduce((n, x) => n + x.progress, 0),
      );
      assert.equal(
        game.errors,
        game.log.reduce((n, x) => n + x.errors, 0),
      );
    }
});

import {
  fresh,
  addRound,
  summaryOf,
  stars,
  mapRows,
  routes,
  topicsOnMap,
  keyAccuracy,
  meanTime,
  completion,
  level,
} from '../progress.js';
import { randomBag, clicks } from '../effects.js';
import { sprite } from '../sprite.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

test('each roadmap node is reachable and includes distinct problem drills', () => {
  assert.deepEqual([...topicsOnMap].sort(), [...topics].sort());
  routes.forEach((group, i) => {
    for (const [from, to] of group) assert.ok(mapRows[i][from] && mapRows[i + 1][to]);
    assert.equal(new Set(group.map(([a, b]) => b)).size, mapRows[i + 1].length);
  });
  for (const c of challenges) {
    assert.ok(c.tier && c.task && c.topic);
    if (c.legacy) assert.ok(c.example && c.insight);
    else assert.ok(c.tags.length);
  }
});
test('all 26 clicks are unique non-silent samples and bags avoid immediate repeats', () => {
  const wave = readFileSync(new URL('../assets/interface.wav', import.meta.url));
  assert.equal(clicks.length, 26);
  const hashes = clicks.map((key) => {
    const [start, len] = sprite[key];
    const pcm = wave.subarray(44 + start * 2, 44 + (start + len) * 2);
    assert.ok(pcm.some((v) => v !== 0));
    assert.equal(pcm.length, len * 2);
    return createHash('sha256').update(pcm).digest('hex');
  });
  assert.equal(new Set(hashes).size, 26);
  const get = randomBag(clicks);
  let last;
  for (let j = 0; j < 10; j++) {
    const batch = Array.from({ length: 26 }, get);
    assert.equal(new Set(batch).size, 26);
    assert.notEqual(last, batch[0]);
    last = batch.at(-1);
  }
});
test('stars use distinct lines per language and total stats survive beyond 30 rounds', () => {
  const total = fresh(),
    problem = challenges[0];
  const play = (text, language = 'Python') => {
    const game = new Round({ ...config, language, slug: problem.slug });
    game.queue = game.program.tasks.filter((item) => item.text === text);
    game.advance(0);
    for (const key of text) game.type(key);
    game.advance(30);
    addRound(total, game.result());
  };
  const lines = problem.snippets.Python;
  for (let i = 0; i < 32; i++) play(lines[0]);
  assert.equal(total.xp, 335);
  assert.equal(level(total.xp), 2);
  assert.equal(stars(total, problem), 1);
  play(problem.snippets.JavaScript[0], 'JavaScript');
  play(lines[1]);
  assert.equal(stars(total, problem), 1);
  play(lines[2]);
  assert.equal(stars(total, problem), 2);
  lines.slice(3).forEach((text) => play(text));
  assert.equal(summaryOf(total).mastered, 1);
  assert.equal(total.games, 32 + lines.length);
  assert.equal(total.clean, total.games);
  assert.equal(total.topics.Arrays.games, total.games);
  assert.equal(total.languages.Python.games, total.games - 1);
  assert.equal(total.flawless, total.games);
  assert.equal(keyAccuracy(total), '100%');
  assert.equal(completion(total), '100%');
  assert.equal(meanTime(total.topics.Arrays), '0.0s');
});
test('partial progress, failed keys and timeouts count once per category', () => {
  const total = fresh();
  const game = round();
  game.type('~');
  game.advance(0.3);
  game.type(game.live[0].text[0]);
  game.advance(12);
  game.advance(14);
  for (const ch of game.live[0].text) game.type(ch);
  game.advance(30);
  addRound(total, game.result());
  assert.equal(game.log[0].firstKey, 0.3);
  assert.equal(total.clean, 1);
  assert.equal(total.missed, 1);
  assert.equal(total.errors, 1);
  assert.equal(completion(total), '50%');
  for (const key of ['cleared', 'missed', 'errors', 'correct', 'clean']) {
    assert.equal(
      Object.values(total.topics).reduce((a, b) => a + b[key], 0),
      total[key],
    );
  }
});

function clearItem(game, index = 0) {
  const e = game.live[index];
  game.target = e;
  for (const char of e.text.slice(e.progress)) game.type(char);
  assert.equal(e.status, 'cleared');
  game.advance(game.elapsed);
  return e;
}

test('Remix moves through waves, preserving bonuses, preview order and individual records', () => {
  const g = new Round({ ...config, slug: 'two-sum', path: 'Remix' });
  g.advance(0);
  assert.equal(g.mode, 'Pulse');
  clearItem(g);
  assert.equal(g.mode, 'Volley');
  assert.equal(g.live.length, 3);
  assert.equal(new Set(g.live.map((e) => e.index)).size, 3);
  assert.equal(new Set(g.live.map((e) => e.deadline)).size, 1);
  clearItem(g, 2);
  clearItem(g, 0);
  assert.equal(clearItem(g).bonus, 50);
  assert.equal(g.mode, 'Relay');
  const next = g.relayQueue[0];
  g.advance(1);
  clearItem(g);
  assert.equal(g.live[0].text, next.text);
  assert.equal(g.live[0].start, 1);
  clearItem(g);
  assert.equal(clearItem(g).bonus, 50);
  assert.equal(g.mode, 'Mosaic');
  assert.equal(g.wave, 4);
  assert.equal(g.cleared, 7);
  assert.equal(
    g.score,
    g.log.reduce((s, x) => s + x.points, 0),
  );
});
test('Pulse refills a quarter second per hit and wrong keys never refill', () => {
  const g = new Round({ ...config, slug: 'two-sum', path: 'Pulse' });
  g.advance(0);
  const e = g.live[0],
    initial = e.deadline;
  g.advance(1);
  g.type('~');
  assert.equal(e.deadline, initial);
  g.type(e.text[0]);
  assert.equal(e.deadline, initial + 0.25);
  g.advance(initial);
  assert.equal(g.live[0], e);
  g.advance(initial + 0.25);
  assert.equal(g.missed, 1);
  assert.equal(g.wave, 2);
});
test('Volley expires together and a missed Relay card prevents the bonus', () => {
  const g = new Round({ ...config, slug: 'two-sum', path: 'Remix', duration: 60 });
  g.advance(0);
  clearItem(g);
  g.advance(g.live[0].deadline);
  assert.equal(g.mode, 'Relay');
  assert.equal(g.missed, 3);
  g.advance(g.live[0].deadline);
  clearItem(g);
  assert.equal(clearItem(g).bonus, undefined);
  assert.equal(g.missed, 4);
  assert.equal(g.mode, 'Mosaic');
});
test('custom clocks, presets and final partial intervals', () => {
  for (const t of [9, 3601, 20.5, NaN, '30']) assert.equal(validDuration(t), false);
  for (const duration of [...timerPresets.map((p) => p[1]), 10, 17, 121, 3599, 3600]) {
    assert.ok(validDuration(duration));
    const g = new Round({ ...config, duration });
    g.advance(duration - 0.2);
    g.type(g.live[0].text[0]);
    assert.equal(g.intervals.at(-1).correct, 1);
    assert.ok(g.intervals.length <= 24);
    g.advance(duration + 0.1);
    assert.equal(g.elapsed, duration);
    assert.ok(g.finished);
  }
});
test('Orbit refills on four clean keys, Shield saves a target and Surge doubles early clears', () => {
  const make = (path) => {
    const g = new Round({ ...config, slug: 'two-sum', path });
    g.advance(0);
    return g;
  };
  const orbit = make('Orbit'),
    e = orbit.live[0],
    initial = e.deadline;
  orbit.advance(2);
  orbit.type(e.text[0]);
  orbit.type('~');
  for (const k of e.text.slice(1, 4)) orbit.type(k);
  assert.equal(e.deadline, initial);
  orbit.type(e.text[4]);
  assert.equal(e.deadline, initial + 1.5);
  const shield = make('Shield');
  const first = shield.live[0];
  shield.type(first.text[0]);
  shield.advance(first.deadline);
  assert.equal(shield.shields, 0);
  assert.equal(shield.missed, 0);
  assert.equal(first.progress, 1);
  clearItem(shield);
  assert.equal(shield.shields, 1);
  const surge = make('Surge');
  const fast = clearItem(surge);
  assert.equal(fast.points, 20 * fast.text.length);
  surge.advance(surge.live[0].life * 0.55);
  const slow = clearItem(surge);
  assert.equal(slow.points, 10 * slow.text.length + 5);
});
test('roadmaps resume by language and random sessions do not repeat until exhausted', () => {
  assert.equal(new Set(plan(config)).size, 1000);
  for (const t of templates) {
    const options = { ...config, route: t.id, path: 'Pulse' };
    assert.deepEqual(plan(options), t.slugs);
    assert.equal(new Set(t.slugs).size, t.slugs.length);
    assert.ok(t.slugs.every((s) => bySlug.has(s)));
    const g = new Round(options);
    g.advance(0);
    for (const task of g.program.tasks) clearItem(g);
    assert.equal(g.files.length, 2);
    assert.equal(g.current.slug, t.slugs[1]);
    g.skip();
    assert.equal(g.current.slug, t.slugs[2]);
    g.advance(options.duration);
    const profile = addRound(fresh(), g.result());
    assert.deepEqual(profile.routes.Python[t.id], [t.slugs[0]]);
    assert.equal(plan(options, profile.routes.Python[t.id])[0], t.slugs[1]);
    assert.equal(profile.routes.JavaScript, undefined);
  }
});
test('expired targets are filled once without credit and all modes advance', () => {
  for (const path of [
    'Orbit',
    'Pulse',
    'Shield',
    'Surge',
    'Remix',
    'Volley',
    'Relay',
    'Rain',
    'Rise',
    'Portals',
    'Drift',
    'Race',
    'Boss',
    'Mosaic',
    'Memory',
  ]) {
    const g = new Round({ ...config, path, duration: 120 }, ['two-sum', 'single-number']);
    g.advance(0);
    const size = g.program.tasks.length;
    g.advance(g.live[0].deadline);
    if (path === 'Shield') g.advance(g.live[0].deadline);
    assert.ok(g.missed);
    assert.equal(g.score, 0);
    const auto = g.missed;
    assert.equal(g.files[0].missed, auto);
    for (let i = 0; i < size - auto; i++) clearItem(g, g.live.length - 1);
    assert.equal(g.log.filter((item) => item.file === 0).length, size);
    assert.equal(new Set(g.log.filter((item) => item.file === 0).map((t) => t.index)).size, size);
    assert.ok(g.log.filter((item) => item.status === 'missed').every((t) => t.points === 0));
    assert.equal(g.files[0].complete, true, path);
    assert.equal(g.files[0].cleared, size - auto);
    assert.equal(g.current.slug, 'single-number');
    assert.equal(
      new Set(g.log.filter((e) => e.status === 'cleared').map((e) => e.index)).size,
      size - auto,
    );
  }
});
test('legacy progress remains separate from completed program positions', () => {
  const c = challenges[0],
    old = fresh();
  old.problems[c.slug] = { lines: { Python: c.legacy.Python.map((_, i) => i) } };
  assert.equal(stars(old, c), 3);
  assert.equal(stars({ ...old, problems: { [c.slug]: { lines: { Python: [0, 1] } } } }, c), 1);
});
import { solved, memoryHidden, expected, raceTime } from '../game.js';
import {
  grade,
  activity,
  card,
  dayNumber,
  reviews,
  mistakes,
  daily,
  accuracyKeys,
  keyLesson,
  trophies,
} from '../training.js';
function arcade(path, params = {}) {
  const g = new Round({ ...config, slug: 'two-sum', pace: 40, path, ...params });
  g.advance(0);
  return g;
}
test('missed fragments give no XP, mastery, boss damage or roadmap credit, even for an entire file', () => {
  const g = arcade('Boss', { route: 'starter', duration: 600 });
  const size = g.program.tasks.length;
  for (let i = 0; i < size; i++) {
    g.type(g.live[0].text[0]);
    g.advance(g.live[0].deadline);
  }
  assert.equal(g.hp, 45);
  assert.equal(g.score, 0);
  assert.equal(g.cleared, 0);
  assert.equal(g.correct, size);
  assert.equal(g.files[0].missed, size);
  assert.equal(solved(g.files[0]), false);
  const p = addRound(fresh(), g.result());
  assert.equal(p.xp, 0);
  assert.equal(p.completed, 0);
  assert.equal(summaryOf(p).stars, 0);
  assert.deepEqual(p.routes.Python.starter, []);
  assert.equal(mistakes(g.result()).length, size);
});
test('timeouts at the buzzer are misses but live blocks and skipped files stay unfilled', () => {
  const g = arcade('Rain', { duration: 11 });
  g.advance(11);
  assert.equal(g.missed, 1);
  assert.equal(g.intervals.at(-1).missed, 1);
  const v = arcade('Volley', { duration: 10 });
  v.skip();
  v.advance(10);
  assert.equal(v.missed, 0);
  assert.equal(v.files[0].missed, 0);
  assert.equal(v.log[0].status, 'skipped');
  assert.equal(v.log.at(-1).status, 'remaining');
});
test('Mosaic takes pieces in any order without generating keystrokes or bonus clears', () => {
  const g = arcade('Mosaic'),
    e = g.live[0];
  for (const i of [2, 0, 1]) {
    g.selectTile(i);
    const t = e.tiles[i];
    assert.equal(expected(e), t.text[0]);
    for (const key of t.text) g.type(key);
  }
  assert.equal(g.cleared, 1);
  assert.equal(g.correct, e.text.length);
  assert.equal(g.score, e.text.length * 10);
  assert.equal(g.errors, 0);
  assert.equal(g.hits[' '], e.text.split(' ').length - 1);
});
test('Memory reveal forfeits bonus, Race compares against configured pace, Boss pays per knockout', () => {
  const m = arcade('Memory'),
    first = m.live[0];
  assert.equal(memoryHidden(first, 0), false);
  m.advance(6);
  assert.equal(memoryHidden(first, 6), true);
  m.switch();
  assert.equal(memoryHidden(first, 6), false);
  assert.equal(clearItem(m).bonus, undefined);
  assert.equal(clearItem(m).bonus, 40);
  const r = arcade('Race');
  assert.equal(clearItem(r).bonus, 30);
  r.advance(raceTime(r.live[0], 40) + 0.1);
  assert.equal(clearItem(r).bonus, undefined);
  const b = arcade('Boss');
  clearItem(b);
  assert.ok(b.hp < 45);
  assert.equal(clearItem(b).bonus, 100);
  assert.equal(b.victories, 1);
});
test('language-specific review queue advances per calendar day and errors reset it', () => {
  const p = fresh(),
    c = card('two-sum', 1, 'Python');
  grade(p, c, false, 20);
  assert.equal(reviews(p, 'Python')[0].due, 20);
  assert.equal(reviews(p, 'JavaScript').length, 0);
  grade(p, c, true, 20);
  grade(p, c, true, 20);
  assert.equal(reviews(p, 'Python')[0].due, 21);
  grade(p, c, true, 21);
  assert.equal(reviews(p, 'Python')[0].due, 24);
  grade(p, c, false, 22);
  assert.equal(reviews(p, 'Python')[0].due, 22);
  for (const day of [22, 23, 26, 33]) grade(p, c, true, day);
  assert.equal(reviews(p, 'Python').length, 0);
});
test('heat map, focused drills, daily achievements and local streak are derived from real attempts', () => {
  const today = dayNumber();
  assert.notEqual(daily(today), daily(today + 1));
  const g = arcade('Pulse', { slug: daily(today).slug, dailyDay: today });
  const first = g.live[0].text[0];
  g.type('~');
  for (const task of g.program.tasks) clearItem(g);
  const profile = addRound(fresh(), g.result());
  assert.equal(profile.dailyWins[today], true);
  assert.equal(accuracyKeys(profile, 'Python')[0].key, first);
  assert.ok(accuracyKeys(profile, 'Python')[0].accuracy < 100);
  assert.equal(accuracyKeys(profile, 'C++').length, 0);
  assert.ok(keyLesson('Python', [first]).every((c) => c.text.includes(first)));
  assert.equal(trophies(profile).length, 9);
  profile.practiceDays[today - 1] = 30;
  assert.equal(activity(profile, today).streak, 2);
  assert.equal(activity(profile, today + 2).streak, 0);
  assert.equal(activity(profile, today + 2).best, 2);
});

test('existing source lines retain stable progress indexes across formerly broken identifiers', () => {
  const program = bySlug.get('contains-duplicate-ii').program('Python');
  assert.deepEqual(
    program.lines[1].parts.map((t) => t.index),
    [0, 1, 2],
  );
  assert.equal(program.lines[2].parts[0].index, 3);
  assert.ok(program.tasks.some((t) => t.text.includes('containsNearbyDuplicate')));
});
test('Mosaic keeps identifiers and keywords whole', () => {
  assert.deepEqual(mosaicPieces('return mid'), ['return ', 'mid']);
  assert.deepEqual(mosaicPieces('current_index'), ['current_index']);
  assert.deepEqual(mosaicPieces('return $result;'), ['return ', '$result;']);
  assert.deepEqual(mosaicPieces('stack.pop()'), ['stack.', 'pop()']);
});
test('each recorded keyboard has 26 different audible clicks', () => {
  const pcm = readFileSync(new URL('../assets/switches.wav', import.meta.url)).subarray(44);
  assert.equal(pcm.length, 6 * 26 * 2400 * 2);
  const unique = new Set();
  for (let i = 0; i < 6 * 26; i++) {
    const clip = pcm.subarray(i * 4800, i * 4800 + 4320);
    assert.ok(clip.some((v) => v));
    unique.add(createHash('sha256').update(clip).digest('hex'));
  }
  assert.equal(unique.size, 6 * 26);
});
