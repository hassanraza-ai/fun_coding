import { challenges } from './challenges.js';

export const waveModes = ['Pulse', 'Volley', 'Relay'];
export const levels = { Easy: 16, Normal: 11, Hard: 7 };
export function pool(config) {
  return challenges
    .filter((c) =>
      config.slug ? c.slug === config.slug : !config.topic || c.topic === config.topic,
    )
    .flatMap((c) => c.snippets[config.language].map((text) => ({ text, slug: c.slug })));
}
export const accuracy = ({ correct, errors }) =>
  correct + errors ? Math.round((100 * correct) / (correct + errors)) : 100;
export const speed = (correct, seconds) => Math.round((12 * correct) / Math.max(seconds, 1));
export const clock = (s) =>
  [Math.floor(s / 60), Math.floor(s % 60)].map((n) => String(n).padStart(2, '0')).join(':');

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// All times are active seconds. The UI supplies a monotonic clock excluding pauses.
export class Round {
  constructor(config) {
    this.config = { ...config };
    this.options = pool(config);
    this.queue = [];
    this.elapsed = this.next = this.score = this.correct = this.errors = 0;
    this.cleared = this.missed = this.streak = this.best = 0;
    this.live = [];
    this.log = [];
    this.keys = {};
    this.target = null;
    this.mode = config.path || 'Rain';
    this.wave = 0;
    this.waveClears = 0;
    this.waveLeft = 0;
    this.relayQueue = [];
    this.intervals = Array.from({ length: config.duration / 5 }, () => ({
      correct: 0,
      errors: 0,
      cleared: 0,
      missed: 0,
    }));
  }

  get finished() {
    return this.elapsed >= this.config.duration;
  }
  get interval() {
    return this.intervals[Math.floor(this.elapsed / 5)];
  }

  draw() {
    // Distinct initials let players choose any visible snippet without a mouse.
    const available = (item) => this.live.every((other) => other.text[0] !== item.text[0]);
    if (!this.queue.some(available)) this.queue = shuffled(this.options);
    let i = this.queue.findIndex((item) => available(item) && item.text !== this.log.at(-1)?.text);
    if (i < 0) i = this.queue.findIndex(available);
    if (i < 0) return;
    return this.queue.splice(i, 1)[0];
  }

  spawn(item = this.draw()) {
    if (!item) return;
    const base = levels[this.config.level];
    const life = base * ({ Pulse: 0.65, Volley: 1.6, Relay: 0.8 }[this.mode] || 1);
    const slot = [0, 1, 2].find((id) => !this.live.some((x) => x.slot === id));
    const entry = {
      ...item,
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
    this.live.push(entry);
    this.log.push(entry);
    this.next = this.elapsed + levels[this.config.level] / 3;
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
  }

  nextWave() {
    if (!this.waveLeft) {
      this.mode =
        this.config.path === 'Remix' ? waveModes[this.wave % waveModes.length] : this.config.path;
      this.wave++;
      this.waveLeft = this.mode === 'Pulse' ? 1 : 3;
      this.waveClears = 0;
    }
    if (this.mode === 'Relay') {
      this.spawn(this.relayQueue.shift());
      // The upcoming item is only a preview. Its timer starts when it takes center stage.
      if (this.waveLeft > 1) this.relayQueue.push(this.draw());
    } else {
      for (let n = 0; n < this.waveLeft; n++) this.spawn();
    }
  }

  advance(time) {
    if (this.finished) return;
    const end = Math.min(time, this.config.duration);
    // Process deadlines before the next key, even on slow frames.
    for (const entry of [...this.live].sort((a, b) => a.deadline - b.deadline)) {
      const due = entry.deadline;
      if (due <= end && due < this.config.duration) {
        this.elapsed = due;
        this.remove(entry, 'missed');
        this.streak = 0;
      }
    }
    this.elapsed = end;
    if (this.finished) return;
    if (this.config.path === 'Remix' || waveModes.includes(this.config.path)) {
      if (!this.live.length) this.nextWave();
      return;
    }
    if (!this.live.length || (this.live.length < 3 && this.elapsed >= this.next)) this.spawn();
  }

  switch() {
    if (!this.live.length) return;
    const idx = this.live.indexOf(this.target);
    this.target =
      this.live.length === 1 && this.target ? null : this.live[(idx + 1) % this.live.length];
  }

  type(key) {
    if (this.finished || !this.live.length) return;
    const match = this.live.find((x) => x.text[x.progress] === key);
    if (!this.target && match) this.target = match;
    const entry = this.target || this.live[0];
    if (key !== entry.text[entry.progress]) {
      this.errors++;
      this.interval.errors++;
      entry.errors++;
      this.streak = 0;
      const expected = entry.text[entry.progress];
      this.keys[expected] = (this.keys[expected] || 0) + 1;
      return 'error';
    }
    entry.firstKey ??= this.elapsed;
    this.correct++;
    this.interval.correct++;
    entry.progress++;
    if (this.mode === 'Pulse')
      entry.deadline = Math.min(this.elapsed + entry.life, entry.deadline + 0.25);
    if (entry.progress < entry.text.length) return 'hit';
    this.streak++;
    this.best = Math.max(this.best, this.streak);
    entry.points = entry.text.length * 10 + Math.min(10, this.streak - 1) * 5;
    if (this.waveClears === 2 && this.waveLeft === 1) {
      entry.bonus = 50;
      entry.points += entry.bonus;
    }
    this.score += entry.points;
    this.remove(entry, 'cleared');
    return 'cleared';
  }

  result() {
    const { config, score, correct, errors, cleared, missed, best, log, keys, intervals } = this;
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
      intervals,
      date: Date.now(),
      wpm: speed(correct, config.duration),
      accuracy: correct + errors ? accuracy(this) : null,
    };
  }
}
