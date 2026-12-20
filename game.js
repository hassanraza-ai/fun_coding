import { challenges, catalog, bySlug } from './challenges.js';
import { template, mosaicPieces } from './program.js';

export const ringModes = ['Pulse', 'Orbit', 'Shield', 'Surge'];
export const arcadeModes = ['Mosaic', 'Memory', 'Race', 'Boss'];
export const waveModes = [...ringModes, 'Volley', 'Relay', ...arcadeModes];
export function solved(file) {
  return file.complete && !file.missed;
}
export function memoryHidden(e, time) {
  return e.mode === 'Memory' && !e.peek && time - e.start >= e.life * 0.32;
}
export function raceTime(entry, pace = 40) {
  return (12 * entry.text.length) / pace;
}
export function expected(e) {
  const piece = e.tiles?.[e.tile];
  return piece ? piece.text[piece.progress] : e.text[e.progress];
}
export function bossDamage(e) {
  return Math.max(0, e.progress + Math.floor(e.progress / 4) * 2 - 3 * e.errors);
}
const remix = [
  'Pulse',
  'Volley',
  'Relay',
  'Mosaic',
  'Race',
  'Memory',
  'Boss',
  'Orbit',
  'Shield',
  'Surge',
];
export const levels = { Easy: 16, Normal: 11, Hard: 7 };
export const accuracy = ({ correct, errors }) =>
  correct + errors ? Math.round((100 * correct) / (correct + errors)) : 100;
export const speed = (correct, seconds) => Math.round((12 * correct) / Math.max(seconds, 1));
export const clock = (s) =>
  [Math.floor(s / 60), Math.floor(s % 60)].map((n) => String(n).padStart(2, '0')).join(':');
export const intervalSize = (duration) => (duration <= 120 ? 5 : Math.ceil(duration / 120) * 5);

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function problems(config) {
  const available = catalog[config.language] || challenges;
  const slugs = config.playlist?.length
    ? config.playlist
    : template(config.route)?.slugs || (config.slug ? [config.slug] : []);
  if (slugs.length) {
    const chosen = slugs
      .map((s) => bySlug.get(s))
      .filter((c) => c && (!config.language || c.available.includes(config.language)));
    if (chosen.length) return chosen;
  }
  return available.filter((c) => !config.topic || c.topic === config.topic);
}
export function pool(config) {
  return problems(config).flatMap((c) =>
    c.program(config.language).tasks.map((t) => ({ ...t, slug: c.slug })),
  );
}
export function plan(config, completed = []) {
  const list = problems(config).map((c) => c.slug);
  if (!config.route) return shuffled(list);
  const done = new Set(completed);
  return [...list.filter((s) => !done.has(s)), ...list.filter((s) => done.has(s))];
}

// Times use active seconds, excluding pauses. No solution code is executed.
export class Round {
  constructor(config, order = plan(config)) {
    this.config = { ...config };
    this.order = [...order];
    this.files = [];
    this.elapsed = this.next = this.score = this.correct = this.errors = 0;
    this.cleared = this.missed = this.streak = this.best = 0;
    this.live = [];
    this.log = [];
    this.keys = {};
    this.hits = {};
    this.hp = 45;
    this.victories = 0;
    this.target = null;
    this.mode = config.path || 'Rain';
    this.wave = 0;
    this.shields = 1;
    this.saves = 0;
    this.step = intervalSize(config.duration);
    this.intervals = Array.from({ length: Math.ceil(config.duration / this.step) }, () => ({
      correct: 0,
      errors: 0,
      cleared: 0,
      missed: 0,
    }));
    this.openFile();
  }
  get finished() {
    return this.elapsed >= this.config.duration;
  }
  get interval() {
    return this.intervals[
      Math.min(this.intervals.length - 1, Math.floor(this.elapsed / this.step))
    ];
  }
  get current() {
    return this.files.at(-1);
  }
  get challenge() {
    return bySlug.get(this.current.slug);
  }
  get program() {
    return this.challenge.program(this.config.language);
  }
  get relayQueue() {
    return this.waveLeft > 1 ? this.queue : [];
  }
  openFile() {
    const slug = this.order[this.files.length % this.order.length];
    this.files.push({ slug, start: this.elapsed, cleared: 0, missed: 0 });
    this.queue = this.program.tasks.slice();
    this.waveLeft = this.waveClears = 0;
    this.next = this.elapsed;
  }
  skip() {
    this.current.skipped = true;
    this.current.end = this.elapsed;
    this.live.forEach((e) => {
      e.status = 'skipped';
      e.end = this.elapsed;
    });
    this.target = null;
    this.live = [];
    this.streak = 0;
    this.openFile();
    this.advance(this.elapsed);
  }
  spawn() {
    if (!this.queue.length) return;
    const task = this.queue.shift();
    const base = levels[this.config.level];
    const life =
      base *
      ({
        Pulse: 0.65,
        Orbit: 0.7,
        Shield: 0.65,
        Surge: 1,
        Volley: 1.6,
        Relay: 0.8,
        Memory: 1.35,
        Mosaic: 1.5,
        Boss: 1.15,
      }[this.mode] || 1);
    const slot = [0, 1, 2].find((id) => !this.live.some((x) => x.slot === id));
    const entry = {
      ...task,
      column: task.start,
      slug: this.current.slug,
      file: this.files.length - 1,
      slot,
      id: this.log.length,
      mode: this.mode,
      wave: this.wave,
      deadline: this.elapsed + life,
      start: this.elapsed,
      life,
      progress: 0,
      errors: 0,
      status: 'remaining',
      points: 0,
    };
    if (this.mode === 'Mosaic') {
      entry.tiles = mosaicPieces(entry.text).map((text) => ({ text, progress: 0 }));
      entry.tile = 0;
      entry.order = shuffled(entry.tiles.map((_, i) => i));
      if (entry.order.length > 1 && entry.order.every((x, i) => x === i)) entry.order.reverse();
    }
    this.live.push(entry);
    this.log.push(entry);
    this.next = this.elapsed + base / 3;
  }
  remove(entry, status) {
    if (entry === this.target) this.target = null;
    this.live.splice(this.live.indexOf(entry), 1);
    entry.status = status;
    entry.end = this.elapsed;
    if (this.wave) {
      this.waveLeft--;
      if (status === 'cleared') this.waveClears++;
    }
    this[status]++;
    this.interval[status]++;
    // A missed position is revealed once. It closes the file like a typed
    // position, but carries zero points and cannot earn mastery.
    this.current[status]++;
    if (this.current.cleared + this.current.missed === this.program.tasks.length) {
      this.current.complete = true;
      this.current.end = this.elapsed;
    }
  }
  nextWave() {
    if (!this.waveLeft) {
      this.mode = this.config.path === 'Remix' ? remix[this.wave % remix.length] : this.config.path;
      this.wave++;
      this.waveSize = Math.min(this.queue.length, ['Volley', 'Relay'].includes(this.mode) ? 3 : 1);
      this.waveLeft = this.waveSize;
      this.waveClears = 0;
    }
    const size = this.mode === 'Relay' ? 1 : this.waveLeft;
    for (let n = 0; n < size; n++) this.spawn();
  }
  advance(time) {
    if (this.finished) return;
    const end = Math.min(time, this.config.duration);
    for (const entry of [...this.live].sort(
      (a, b) => a.deadline - b.deadline || b.index - a.index,
    )) {
      while (
        entry.deadline <= end &&
        entry.deadline < this.config.duration &&
        this.mode === 'Shield' &&
        this.shields > 0
      ) {
        this.shields--;
        this.saves++;
        entry.deadline += entry.life;
      }
      if (entry.deadline <= end) {
        this.elapsed = entry.deadline;
        this.remove(entry, 'missed');
        this.streak = 0;
      }
    }
    this.elapsed = end;
    if (this.finished) return;
    if (this.current.complete) this.openFile();
    if (this.config.path === 'Remix' || waveModes.includes(this.config.path)) {
      if (!this.live.length) this.nextWave();
      return;
    }
    if (!this.live.length || (this.live.length < 3 && this.elapsed >= this.next)) this.spawn();
  }
  selectTile(index) {
    const e = this.live[0],
      tile = e?.tiles?.[index];
    if (tile && tile.progress < tile.text.length) {
      this.target = e;
      e.tile = index;
      e.pinned = true;
    }
  }
  switch() {
    const first = this.live[0];
    if (first?.tiles) {
      for (let i = 1; i <= first.tiles.length; i++) {
        const at = (first.tile + i) % first.tiles.length;
        if (first.tiles[at].progress < first.tiles[at].text.length) {
          this.selectTile(at);
          return;
        }
      }
    }
    if (this.mode === 'Memory' && first) {
      first.peek = true;
      return;
    }

    if (!this.live.length) return;
    const idx = this.live.indexOf(this.target);
    this.target =
      this.live.length === 1 && this.target ? null : this.live[(idx + 1) % this.live.length];
  }
  type(key) {
    if (this.finished || !this.live.length) return;
    const first = this.live[0];
    if (first.tiles && !first.pinned && expected(first) !== key) {
      const i = first.tiles.findIndex((t) => t.text[t.progress] === key);
      if (i >= 0) first.tile = i;
    }
    const match = this.live.find((x) => expected(x) === key);
    if (!this.target && match) this.target = match;
    const entry = this.target || this.live[0];
    if (key !== expected(entry)) {
      this.errors++;
      this.interval.errors++;
      entry.errors++;
      this.streak = 0;
      entry.chain = 0;
      const want = expected(entry);
      this.keys[want] = (this.keys[want] || 0) + 1;
      return 'error';
    }
    entry.firstKey ??= this.elapsed;
    this.hits[key] = (this.hits[key] || 0) + 1;
    if (entry.tiles) {
      const tile = entry.tiles[entry.tile];
      tile.progress++;
      entry.pinned = tile.progress !== tile.text.length;
      if (!entry.pinned) entry.tile = entry.tiles.findIndex((t) => t.progress < t.text.length);
    }
    this.correct++;
    this.interval.correct++;
    entry.progress++;
    if (this.mode === 'Pulse')
      entry.deadline = Math.min(this.elapsed + entry.life, entry.deadline + 0.25);
    if (this.mode === 'Orbit') {
      entry.chain = (entry.chain || 0) + 1;
      if (entry.chain % 4 === 0)
        entry.deadline = Math.min(this.elapsed + entry.life, entry.deadline + 1.5);
    }
    if (entry.progress < entry.text.length) return 'hit';
    this.streak++;
    this.best = Math.max(this.best, this.streak);
    entry.points = entry.text.length * 10 + Math.min(10, this.streak - 1) * 5;
    if (this.mode === 'Shield' && !entry.errors) this.shields = Math.min(2, this.shields + 1);
    if (this.mode === 'Surge' && this.elapsed - entry.start <= entry.life / 2)
      entry.bonus = entry.text.length * 10;
    if (this.waveClears === 2 && this.waveLeft === 1) entry.bonus = 50;
    if (this.mode === 'Memory' && !entry.peek && !entry.errors) entry.bonus = 40;
    if (this.mode === 'Race' && this.elapsed - entry.start <= raceTime(entry, this.config.pace))
      entry.bonus = 30;
    if (this.mode === 'Boss') {
      this.hp -= bossDamage(entry);
      if (this.hp <= 0) {
        this.victories++;
        entry.bonus = 100;
        this.hp = 45 + Math.min(5, this.victories) * 5;
      }
    }
    entry.points += entry.bonus || 0;
    this.score += entry.points;
    this.remove(entry, 'cleared');
    return 'cleared';
  }
  result() {
    const {
      config,
      score,
      correct,
      errors,
      cleared,
      missed,
      best,
      log,
      keys,
      intervals,
      files,
      step,
    } = this;
    return {
      config,
      score,
      correct,
      errors,
      cleared,
      missed,
      best,
      log,
      keys,
      hits: this.hits,
      victories: this.victories,
      intervals,
      files,
      step,
      date: Date.now(),
      wpm: speed(correct, config.duration),
      accuracy: correct + errors ? accuracy(this) : null,
    };
  }
}
