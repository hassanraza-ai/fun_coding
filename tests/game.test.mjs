import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Round, accuracy, speed, pool, clock } from '../game.js';
import { challenges, topics, languages } from '../challenges.js';

const config = { language: 'Python', duration: 30, level: 'Normal', topic: '', slug: '' };
function round() {
  const game = new Round(config);
  game.advance(0);
  return game;
}

test('every drill has a varied playable pool in each language', () => {
  assert.equal(topics.length, 8);
  assert.equal(new Set(challenges.map((c) => c.slug)).size, 24);
  for (const language of languages)
    for (const { slug } of challenges) {
      const items = pool({ ...config, language, slug });
      assert.ok(items.length >= 5);
      assert.ok(new Set(items.map((s) => s.text[0])).size >= 3, slug);
      for (const { text } of items) {
        assert.match(text, /^[ -~]{2,29}$/);
        assert.equal(text.trim(), text);
      }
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
