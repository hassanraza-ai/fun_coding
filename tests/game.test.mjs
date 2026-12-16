import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan, Round, accuracy, speed, pool, clock } from '../game.js';
import { templates, timerPresets, validDuration } from '../program.js';
import { bySlug, challenges, topics, languages } from '../challenges.js';

const config = { language: 'Python', duration: 30, level: 'Normal', topic: '', slug: '' };
function round() {
  const game = new Round({ ...config, slug: 'two-sum' });
  game.advance(0);
  return game;
}

test('1,000 distinct problems have complete playable solutions in each language', () => {
  assert.equal(topics.length, 16);
  assert.equal(bySlug.size, 1000);
  assert.equal(new Set(challenges.map((c) => c.id)).size, 1000);
  for (const language of languages) {
    const distinct = new Set();
    for (const c of challenges) {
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
        assert.match(text, /^[ -~]{1,26}$/);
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
    assert.equal(distinct.size, 1000);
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
  assert.equal(g.mode, 'Orbit');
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
  assert.equal(g.mode, 'Orbit');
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
test('expired targets return and every mode advances after a complete file', () => {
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
  ]) {
    const g = new Round({ ...config, path, duration: 120 }, ['two-sum', 'single-number']);
    g.advance(0);
    const size = g.program.tasks.length;
    g.advance(g.live[0].deadline);
    if (path === 'Shield') g.advance(g.live[0].deadline);
    assert.ok(g.missed);
    for (let i = 0; i < size; i++) clearItem(g, g.live.length - 1);
    assert.equal(g.files[0].complete, true, path);
    assert.equal(g.files[0].cleared, size);
    assert.equal(g.current.slug, 'single-number');
    assert.equal(
      new Set(g.log.filter((e) => e.status === 'cleared').map((e) => e.index)).size,
      size,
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
