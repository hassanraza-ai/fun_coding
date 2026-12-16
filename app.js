import { challenges, topics, languages } from './challenges.js';
import { Round, levels, clock, accuracy, speed, pool } from './game.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const icon = (name) =>
  `<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#i-${name}"/></svg>`;
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const find = (slug) => challenges.find((c) => c.slug === slug);
const count = (n) => n.toLocaleString('en-US');
const nameOf = (c) => find(c.slug)?.title || c.topic || 'Random mix';
const describe = (c) => [nameOf(c), c.language, c.level, c.duration + 's'].join(' · ');
const dialog = $('#dialog');
const input = $('#input');
let page = 'play',
  game,
  frame,
  origin,
  paused = false,
  libraryFilter = '',
  query = '';
let storageOK = true;
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('rush.v1.' + key)) ?? fallback;
  } catch {
    storageOK = false;
    return fallback;
  }
}
function save(key, data) {
  try {
    localStorage.setItem('rush.v1.' + key, JSON.stringify(data));
  } catch {
    storageOK = false;
  }
}
const defaults = { language: 'Python', topic: '', slug: '', duration: 60, level: 'Normal' };
const config = read('config', { ...defaults });
if (
  !languages.includes(config.language) ||
  !Object.hasOwn(levels, config.level) ||
  ![30, 60, 120].includes(config.duration) ||
  (config.slug && !find(config.slug)) ||
  (config.topic && !topics.includes(config.topic))
)
  Object.assign(config, defaults);
const prefs = read('prefs', {
  sound: true,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  syntax: true,
});
let history = read('rounds', []);
let record = read('record', 0);
let audio;
function tone(freq, duration = 0.06, volume = 0.025) {
  if (!prefs.sound || !window.AudioContext) return;
  try {
    audio ||= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.value = volume;
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + duration);
  } catch {
    /* Audio support is optional. */
  }
}
function preferences() {
  document.body.classList.toggle('still', !prefs.motion);
  const b = $('#sound');
  b.innerHTML = icon(prefs.sound ? 'volume-2' : 'volume-x');
  b.title = prefs.sound ? 'Mute sound' : 'Enable sound';
  b.setAttribute('aria-pressed', prefs.sound);
  save('prefs', prefs);
}
$('#sound').onclick = () => {
  prefs.sound = !prefs.sound;
  preferences();
  tone(560);
  if (game && !paused) input.focus({ preventScroll: true });
};
preferences();
function syntax(code) {
  if (!prefs.syntax) return esc(code);
  return code
    .split(
      /(\b(?:if|for|def|return|in|else|while|let|const|of|int|new|auto|true|false|True|False|None|not|function|char)\b|\b\w+(?=\()|\b\d+\b|[()[\]{}])/g,
    )
    .map((token, i) =>
      i % 2
        ? `<span class="${/^[()[\]{}]/.test(token) ? 'yellow' : /^\d/.test(token) ? 'peach' : /^(if|for|def|return|in|else|while|let|const|of|int|new|auto|true|false|True|False|None|not|function|char)$/.test(token) ? 'purple' : 'cyan'}">${esc(token)}</span>`
        : esc(token),
    )
    .join('');
}
function languageLogo(language) {
  if (language === 'Python')
    return `<svg class="language" viewBox="0 0 24 24" aria-hidden="true"><path fill="#5ba5e6" fill-rule="evenodd" d="M6 6V3q0-3 6-3t6 3v6q0 2.5-3 2.5H9q-4 0-4 4V18H3q-3 0-3-5.5T3 7h9V6zm3-4a1 1 0 1 0 .01 2A1 1 0 0 0 9 2"/><path transform="rotate(180 12 12)" fill="#ffda54" fill-rule="evenodd" d="M6 6V3q0-3 6-3t6 3v6q0 2.5-3 2.5H9q-4 0-4 4V18H3q-3 0-3-5.5T3 7h9V6zm3-4a1 1 0 1 0 .01 2A1 1 0 0 0 9 2"/></svg>`;
  return icon('code-xml');
}
const selectors = {
  topic: ['Random mix', ...topics],
  language: languages,
  level: Object.keys(levels),
};
function controls() {
  save('config', config);
  $('#selectors').innerHTML = Object.entries(selectors)
    .map(([key, options]) => {
      const label = key === 'topic' ? nameOf(config) : config[key];
      const sign =
        key === 'topic'
          ? icon(label === 'Random mix' ? 'shuffle' : 'layers')
          : key === 'language'
            ? languageLogo(label)
            : `<span class="bars ${label}"><i></i><i></i><i></i></span>`;
      return `<div class="dropdown">
      <button class="select" title="${label}" aria-expanded="false" aria-controls="menu-${key}" aria-label="${key} · ${label}">${sign}<span>${label}</span>${icon('chevron-down')}</button>
      <div class="menu" id="menu-${key}" hidden>${options.map((value) => `<button data-setting="${key}" data-value="${value}" aria-pressed="${value === label}">${value}${value === label ? icon('check') : ''}</button>`).join('')}</div></div>`;
    })
    .join('');
  $('#duration').innerHTML =
    icon('clock') +
    [30, 60, 120]
      .map(
        (s) => `<button data-seconds="${s}" aria-pressed="${s === config.duration}">${s}s</button>`,
      )
      .join('');
  $('#record').textContent = count(record);
  updateHud();
  preview();
}
function closeMenus() {
  all('.select').forEach((b) => {
    b.setAttribute('aria-expanded', false);
    b.nextElementSibling.hidden = true;
  });
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  const opening = button?.matches('.select') && button.nextElementSibling.hidden;
  closeMenus();
  if (!button) {
    if (game && !paused && !e.target.closest('footer,dialog')) input.focus({ preventScroll: true });
    return;
  }
  if (opening) {
    button.nextElementSibling.hidden = false;
    button.setAttribute('aria-expanded', true);
    return;
  }
  const { setting, value, seconds, page: dest } = button.dataset;
  if (dest) return navigate(dest);
  if (game) return;
  if (setting) {
    config[setting] = value === 'Random mix' ? '' : value;
    if (setting === 'topic') config.slug = '';
    controls();
    $('#start').focus({ preventScroll: true });
  }
  if (seconds) {
    config.duration = Number(seconds);
    controls();
  }
});
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('.dropdown')) closeMenus();
});
function transition(playing) {
  for (const id of ['selectors', 'duration', 'launch', 'rest']) $('#' + id).hidden = playing;
  for (const id of ['typing', 'roundInfo']) $('#' + id).hidden = !playing;
  document.body.classList.toggle('playing', playing);
  if (!playing) document.body.classList.remove('compact');
  $('#feedback').textContent = '';
  $('#drops').replaceChildren();
}
function navigate(dest) {
  if (game) {
    pause();
    return;
  }
  page = dest;
  $('#play').hidden = dest !== 'play';
  $('#other').hidden = dest === 'play';
  all('nav button').forEach((b) =>
    b.dataset.page === (dest === 'result' ? 'stats' : dest)
      ? b.setAttribute('aria-current', 'page')
      : b.removeAttribute('aria-current'),
  );
  if (dest === 'play') {
    transition(false);
    controls();
  }
  if (dest === 'stats') stats();
  if (dest === 'challenges') library();
  window.scrollTo(0, 0);
}
$('#particles').innerHTML = Array.from(
  { length: 45 },
  (_, i) =>
    `<i class="${i < 11 ? 'petal' : ''}" style="left:${Math.random() * (i < 11 ? 25 : 100)}%;top:${Math.random() * 42}%;animation-delay:-${Math.random() * 11}s"></i>`,
).join('');
function preview() {
  if (game || page !== 'play') return;
  const choices = pool(config)
    .map((s) => s.text)
    .sort((a, b) => a.length - b.length);
  const defaults = {
    Python: ['for i in range(n):', 'stack.pop()', 'return mid', 'if x in seen:', 'left += 1'],
    JavaScript: ['let i = 0;', 'stack.pop()', 'return mid;', 'if (x !== 0)', 'left++;'],
    'C++': ['int i = 0;', 'st.pop();', 'return mid;', 'if (x != 0)', '++left;'],
  };
  const items =
    config.topic || config.slug
      ? [3, 1, 2, 4, 0].map((i) => choices[i])
      : defaults[config.language];
  const small = $('#arena').clientWidth < 670;
  const spots = small
    ? [
        [29, 12],
        [75, 26],
        [32, 39],
      ]
    : [
        [21, 21],
        [49, 13],
        [79, 24],
        [36, 40],
        [63, 37],
      ];
  $('#drops').innerHTML = spots
    .map(([x, y], i) => {
      const length = items[i].length;
      const size = Math.min(
        19,
        ($('#arena').clientWidth * (small ? 0.51 : 0.3) - 28) / (0.61 * length),
      );
      return `<span class="preview chip" style="left:${x}%;top:${y}%;animation-delay:-${i * 1.7}s;font-size:min(${size}px,clamp(14px,1.48vw,19px))">${syntax(items[i])}</span>`;
    })
    .join('');
}
window.addEventListener('resize', preview);
function updateHud() {
  const left = Math.ceil(config.duration - (game?.elapsed || 0));
  const data = {
    time: clock(left),
    score: count(game?.score || 0),
    streak: game?.streak || 0,
    accuracy: (game ? accuracy(game) : 100) + '%',
    speed: game ? speed(game.correct, game.elapsed) : 0,
  };
  $('#clock').classList.toggle('urgent', left <= 10);
  for (const [id, value] of Object.entries(data)) {
    const el = $('#' + id);
    if (el.textContent !== String(value)) el.textContent = value;
  }
}
function start() {
  if (game) return;
  closeMenus();
  dialog.close();
  navigate('play');
  transition(true);
  game = new Round(config);
  paused = false;
  $('#roundInfo').innerHTML =
    `<span>${nameOf(config)} <small> · ${config.language} · ${config.level}</small></span><button id="pause" class="btn">${icon('pause')}Pause <kbd>Esc</kbd></button>`;
  $('#pause').onclick = pause;
  input.value = '';
  input.focus({ preventScroll: true });
  origin = performance.now();
  tone(480, 0.14, 0.05);
  guide();
  tick();
  ensureVisible();
}
function ensureVisible() {
  if (!game || paused) return;
  const rect = $('.game').getBoundingClientRect();
  if (rect.bottom > (window.visualViewport?.height || innerHeight) || rect.top < 0)
    $('.game').scrollIntoView({ block: 'end' });
}
window.visualViewport?.addEventListener('resize', () => {
  const visibleHeight = window.visualViewport.height;
  document.body.style.setProperty('--vh', visibleHeight + 'px');
  document.body.classList.toggle('compact', !!game && visibleHeight < 580);
  ensureVisible();
});
$('#start').onclick = start;
// A privacy dialog must not leave the round running in the background.
$('privacy-settings').addEventListener(
  'click',
  () => {
    if (game && !paused) pause();
  },
  true,
);
function updateDrops() {
  const root = $('#drops');
  const viewport = String(root.clientWidth);
  for (const chip of [...root.children]) {
    if (!game.live.some((item) => item.id === +chip.dataset.id)) chip.remove();
  }
  for (const entry of game.live) {
    let chip = $('#drop' + entry.id);
    const progress = (game.elapsed - entry.start) / entry.life;
    const active = entry === game.target;
    if (!chip) {
      chip = document.createElement('span');
      chip.dataset.id = entry.id;
      chip.id = 'drop' + entry.id;
      root.append(chip);
    }
    const key = [active, entry.progress, prefs.syntax].join();
    if (chip.dataset.key !== key) {
      chip.innerHTML =
        entry.progress || active
          ? `<b>${esc(entry.text.slice(0, entry.progress))}</b>${esc(entry.text.slice(entry.progress))}`
          : syntax(entry.text);
      chip.dataset.key = key;
    }
    const classes = 'chip falling' + (active ? ' active' : '') + (progress > 0.78 ? ' danger' : '');
    if (chip.className !== classes) chip.className = classes;
    const x = [50, 23, 77, 41, 70, 29][entry.id % 6];
    if (!chip.style.left || chip.dataset.viewport !== viewport) {
      chip.dataset.viewport = viewport;
      chip.style.setProperty('--chars', entry.text.length);
      chip.style.left = `clamp(${chip.offsetWidth / 2 + 5}px,${x}%,calc(100% - ${chip.offsetWidth / 2 + 5}px))`;
    }
    chip.style.top = prefs.motion ? 10 + progress * 76 + '%' : 15 + entry.slot * 29 + '%';
    chip.style.setProperty('--remaining', Math.round((1 - progress) * 100) + '%');
  }
}
function guide() {
  const target = game.target;
  $('#guide').innerHTML = target
    ? `<b>${esc(target.text.slice(0, target.progress))}</b><span>${esc(target.text.slice(target.progress))}</span>`
    : '<span>Type any snippet to lock on…</span>';
}
function feedback(message, good = false) {
  const el = $('#feedback');
  el.textContent = message;
  el.className = good ? 'good' : 'bad';
  el.getAnimations().forEach((a) => a.cancel());
  el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.58 }, { opacity: 0 }], {
    duration: 750,
    fill: 'forwards',
  });
}
function advance() {
  if (!game || paused) return false;
  const missed = game.missed;
  game.advance((performance.now() - origin) / 1000);
  if (game.finished) {
    finish();
    return false;
  }
  if (game.missed > missed) {
    feedback('Missed!');
    tone(130, 0.2, 0.07);
    guide();
  }
  return true;
}
function tick() {
  if (!advance()) return;
  updateDrops();
  updateHud();
  frame = requestAnimationFrame(tick);
}
function type(key) {
  if (!advance()) return;
  const before = game.score;
  const result = game.type(key);
  if (result === 'error') {
    const target = game.target;
    const expected = target?.text[target.progress];
    feedback(expected ? 'Type ' + (expected === ' ' ? 'Space' : expected) : 'Wrong key');
    $('#typing').animate([{ background: '#712c42' }, { background: '#13141e' }], 250);
    tone(115, 0.1, 0.06);
  } else if (result === 'cleared') {
    feedback('+' + (game.score - before), true);
    tone(870, 0.17, 0.08);
    $('#cat').classList.remove('jump');
    void $('#cat').offsetWidth;
    $('#cat').classList.add('jump');
    game.advance(game.elapsed);
  } else tone(390 + (game.correct % 6) * 30, 0.04, 0.018);
  guide();
  updateDrops();
  updateHud();
}
$('#cat').onanimationend = () => $('#cat').classList.remove('jump');
function switchTarget() {
  if (!advance()) return;
  game.switch();
  guide();
  updateDrops();
  input.focus({ preventScroll: true });
}
$('#release').onclick = switchTarget;
input.addEventListener('paste', (e) => e.preventDefault());
input.addEventListener('drop', (e) => e.preventDefault());
input.addEventListener('input', (e) => {
  const char = e.data;
  input.value = '';
  if (e.inputType === 'insertText' && char?.length === 1) type(char);
});
document.addEventListener('keydown', (e) => {
  if (
    e.defaultPrevented ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    dialog.open ||
    document.querySelector(':modal')
  )
    return;
  if (game && !paused) {
    if (e.key === 'Escape') {
      e.preventDefault();
      pause();
    } else if (e.key === 'Tab' && !e.shiftKey && e.target === input) {
      e.preventDefault();
      switchTarget();
    } else if (e.key.length === 1 && e.target === input && !e.isComposing) {
      e.preventDefault();
      if (!e.repeat) type(e.key);
    }
    return;
  }
  if (e.key === 'Escape') {
    $('.select[aria-expanded=true]')?.focus();
    closeMenus();
  }
  if (
    page === 'play' &&
    e.key === 'Enter' &&
    !e.target.closest('button,input,select,a') &&
    !e.repeat
  )
    start();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game && !paused) pause();
});
window.addEventListener('blur', () => {
  if (game && !paused) pause();
});
function modal(title, html) {
  dialog.innerHTML = `<div class="row"><h2 id="modalTitle">${title}</h2><button aria-label="Close" id="close">${icon('x')}</button></div>${html}`;
  $('#close').onclick = dismiss;
  if (!dialog.open) dialog.showModal();
}
function dismiss() {
  dialog.close();
  if (paused && game) resume();
}
dialog.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      dismiss();
  }
};
function pause() {
  if (!game || paused || !advance()) return;
  paused = true;
  cancelAnimationFrame(frame);
  input.blur();
  modal(
    'Game paused',
    `<p>${describe(config)}</p>
    <button class="primary full" id="resume">${icon('play')} Resume</button>
    <div class="line"><button class="btn" id="restart">${icon('rotate-ccw')} Restart</button><button class="btn" id="quit">Quit round</button></div>
    <small>Restarting or quitting discards this round.</small>`,
  );
  $('#resume').onclick = resume;
  $('#restart').onclick = () => {
    stop();
    start();
  };
  $('#quit').onclick = () => {
    stop();
    navigate('play');
  };
}
function resume() {
  dialog.close();
  origin = performance.now() - game.elapsed * 1000;
  paused = false;
  input.focus({ preventScroll: true });
  guide();
  tick();
}
function stop() {
  cancelAnimationFrame(frame);
  dialog.close();
  input.blur();
  paused = false;
  game = null;
  transition(false);
}
function finish() {
  const result = game.result();
  result.personalBest = result.score > record;
  stop();
  tone(660, 0.42, 0.08);
  record = Math.max(record, result.score);
  history = [result, ...history].slice(0, 30);
  save('record', record);
  save('rounds', history);
  report(result);
}
$('#help').onclick = () => {
  if (game) pause();
  modal(
    'How to play',
    `
    <h3>1. Pick a round</h3><p>Choose a topic, language and duration, or drill one problem from Challenges. Each snippet lasts 16 seconds on Easy, 11 on Normal or 7 on Hard.</p>
    <h3>2. Catch the code</h3><p>Type any snippet’s first character to lock on. Match case, spaces and punctuation. Correct keys turn green. A wrong key counts immediately and leaves your place unchanged. Just type the right character next.</p>
    <p>Use <kbd>Tab</kbd> or Switch to change targets without losing progress. Press <kbd>Esc</kbd> or Pause to take a break. With reduced motion, the bar under each snippet shows its remaining time.</p>
    <h3>3. Build a streak</h3><p>Clear a snippet for 10 points per character and 5 bonus points for each previous clear in your streak, up to 50 extra. Wrong keys and dropped snippets reset the streak. Code still in the air at the buzzer doesn’t count as missed.</p>
    <h3>4. Review your run</h3><p>WPM counts five correct characters as one word. Accuracy measures correct keys divided by all attempts. You’re practicing typing, so code is never executed.</p>
    <button class="primary full" id="gotIt">Got it</button>`,
  );
  $('#gotIt').onclick = dismiss;
};
$('#settings').onclick = () => {
  if (game) pause();
  modal(
    'Settings',
    `${Object.entries({
      sound: 'Sound effects',
      motion: 'Falling animation',
      syntax: 'Syntax highlighting',
    })
      .map(
        ([key, name]) => `
    <label class="row option">${name}<input type="checkbox" role="switch" id="pref-${key}" ${prefs[key] ? 'checked' : ''}></label>`,
      )
      .join('')}
    <p>Turn off falling animation for stationary targets with countdown bars.</p>
    <button class="primary full" id="done">Done</button>`,
  );
  all('#dialog input').forEach(
    (b) =>
      (b.onchange = () => {
        prefs[b.id.slice(5)] = b.checked;
        preferences();
        preview();
      }),
  );
  $('#done').onclick = dismiss;
};
function library() {
  $('#other').innerHTML = `<div class="row heading"><h1>Challenges</h1>
    <select aria-label="Language" id="language">${languages.map((l) => `<option ${l === config.language ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <p>Choose a problem to practice its code snippets or open the full exercise on LeetCode.</p>
    <div class="filters"><input type="search" id="search" aria-label="Search challenges" placeholder="Search challenges…" value="${esc(query)}">
    <select aria-label="Topic" id="filter"><option value="">All topics</option>${topics.map((t) => `<option ${t === libraryFilter ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div id="cards"></div>`;
  $('#filter').onchange = (e) => {
    libraryFilter = e.target.value;
    cards();
  };
  $('#language').onchange = (e) => {
    config.language = e.target.value;
    save('config', config);
    cards();
  };
  $('#search').oninput = (e) => {
    query = e.target.value;
    cards();
  };
  cards();
}
function cards() {
  const list = challenges.filter(
    (c) =>
      (!libraryFilter || c.topic === libraryFilter) &&
      (c.topic + ' ' + c.title).toLowerCase().includes(query.trim().toLowerCase()),
  );
  $('#cards').innerHTML =
    list
      .map(
        (c) => `<button class="panel card" data-challenge="${c.slug}">
    <small>${c.topic}</small><h3>${c.title}</h3>
    <p>${c.task}</p><div class="row"><code>${syntax(c.snippets[config.language][1])}</code>${icon('arrow-right')}</div></button>`,
      )
      .join('') || '<p>No matches. Try a different topic or search term.</p>';
  all('[data-challenge]').forEach((b) => (b.onclick = () => details(find(b.dataset.challenge))));
}
function drill(slug, language = config.language) {
  Object.assign(config, { slug, topic: '', language });
  dialog.close();
  navigate('play');
  $('#start').focus({ preventScroll: true });
}
function details(c) {
  modal(
    c.title,
    `<small>${c.topic} · ${config.language}</small><p>${c.task}</p>
    <code class="example">${esc(c.example)}</code><h3>Approach</h3><p>${c.insight}</p>
    <div class="line"><span>Time ${c.time}</span><span>Space ${c.space}</span></div>
    <h3>Typing snippets</h3><div class="lines">${c.snippets[config.language].map((s) => `<code>${syntax(s)}</code>`).join('')}</div>
    <button class="primary full" id="drill">${icon('gamepad-2')} Practice this challenge</button>
    <a class="link" target="_blank" rel="noopener noreferrer" href="https://leetcode.com/problems/${c.slug}/">Open on LeetCode ${icon('arrow-right')}</a>`,
  );
  $('#drill').onclick = () => drill(c.slug);
}
const metrics = (pairs) =>
  `<div class="metrics">${pairs.map(([label, value]) => `<div class="panel"><small>${label}</small><strong>${value}</strong></div>`).join('')}</div>`;
const percent = (r) => (r.accuracy === null ? '—' : r.accuracy + '%');
const stamp = (r) =>
  new Date(r.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
function stats() {
  const n = history.length;
  const total = (field) => history.reduce((sum, r) => sum + r[field], 0);
  const attempted = total('correct') + total('errors');
  $('#other').innerHTML =
    `<div class="row heading"><h1>My stats</h1>${n ? '<button class="btn" id="clear">' + icon('trash-2') + ' Clear history</button>' : ''}</div>
    <p>${storageOK ? 'The last 30 rounds are saved in this browser.' : 'Browser storage is unavailable. Results may disappear on reload.'} Your best score spans all modes.</p>
    ${
      n
        ? metrics([
            ['Best score', count(record)],
            ['Fastest WPM', Math.max(...history.map((r) => r.wpm))],
            ['Accuracy', attempted ? Math.round((100 * total('correct')) / attempted) + '%' : '—'],
            ['Cleared', count(total('cleared'))],
          ]) +
          `<h2>Recent rounds</h2><div class="panel history">${history.map((r, i) => `<button data-index="${i}"><div>${describe(r.config)}<small>${stamp(r)}</small></div><span>${r.wpm} WPM · ${percent(r)}</span><strong>${count(r.score)} pts</strong>${icon('chevron-right')}</button>`).join('')}</div>`
        : `<div class="panel empty">${icon('chart-column')}<h2>No rounds yet</h2><p>Finish a round to see your speed, accuracy and scoring history.</p><button class="primary" data-page="play">Go to play</button></div>`
    }`;
  all('[data-index]').forEach((b) => (b.onclick = () => report(history[b.dataset.index])));
  if (n)
    $('#clear').onclick = () => {
      modal(
        'Clear history?',
        `<p>This permanently removes the saved rounds and best score from this browser.</p><div class="line"><button id="cancel" class="btn">Cancel</button><button class="btn" id="confirm">Clear history</button></div>`,
      );
      $('#cancel').onclick = dismiss;
      $('#confirm').onclick = () => {
        record = 0;
        history = [];
        save('rounds', []);
        save('record', 0);
        dialog.close();
        stats();
      };
    };
}
function report(r) {
  navigate('result');
  const { duration, language } = r.config;
  const series = r.intervals.map((i) => speed(i.correct, 5));
  const peak = Math.max(1, ...series);
  const attempts = r.correct + r.errors;
  const keys = Object.entries(r.keys).sort((a, b) => b[1] - a[1]);
  const trouble = r.log
    .filter((item) => item.errors || item.status === 'missed')
    .sort((a, b) => b.errors - a.errors)[0];
  const groups = {};
  for (const item of r.log) {
    const topic = find(item.slug).topic;
    const group = (groups[topic] ||= {
      cleared: 0,
      missed: 0,
      remaining: 0,
      errors: 0,
      correct: 0,
    });
    group[item.status]++;
    group.correct += item.progress;
    group.errors += item.errors;
  }
  const note = !attempts
    ? 'No keys attempted. Type the first character of any snippet to begin.'
    : trouble
      ? `Try ${find(trouble.slug).title} again. ${trouble.errors ? 'You made ' + trouble.errors + ' wrong keystroke' + (trouble.errors > 1 ? 's' : '') + ' on' : 'Time ran out on'} <code>${esc(trouble.text)}</code>.`
      : r.cleared
        ? 'No misses or wrong keys. Try a harder speed or a longer round.'
        : 'Keep practicing to clear a full snippet before time runs out.';
  $('#other').innerHTML = `<div class="row heading"><h1>Round summary</h1>
    <div class="line"><button class="btn" data-page="play">Change mode</button><button class="primary" id="again">${icon('rotate-ccw')} Play again</button></div></div>
    <p>${describe(r.config)} · ${stamp(r)} ${r.personalBest ? '<em>New best!</em>' : ''}</p>
    ${!storageOK ? '<p>Storage unavailable. Save this page before leaving if you need a copy.</p>' : ''}
    ${metrics([
      ['Score', count(r.score)],
      ['WPM', r.wpm],
      ['Accuracy', percent(r)],
      ['Best streak', r.best],
      ['Cleared', r.cleared],
      ['Missed', r.missed],
      ['Correct keys', r.correct],
      ['Wrong keys', r.errors],
    ])}
    <div class="breakdown">
      <article class="panel"><h2>Speed over time</h2><p>WPM in 5-second intervals · Peak ${Math.max(...series)} WPM</p>
      <div class="chart">${series.map((v, i) => `<button data-interval="${i}" style="height:${Math.max(3, (v / peak) * 90)}%" aria-label="${i * 5} to ${i * 5 + 5} seconds, ${v} WPM"></button>`).join('')}</div>
      <div class="row"><small>0s</small><small>${duration}s</small></div><p id="interval">Select a bar for its key and error counts.</p></article>
      <article class="panel"><h2>Keys to practice</h2><p>${note}</p>
      <div class="keys">${keys.map(([key, n]) => `<span><kbd>${key === ' ' ? 'Space' : esc(key)}</kbd> × ${n}</span>`).join('')}</div>
      ${keys.length ? '<small>Expected keys when you made a mistake.</small>' : ''}
      ${trouble ? `<button class="btn" id="retry">Practice ${find(trouble.slug).title} ${icon('arrow-right')}</button>` : ''}</article>
    </div>
    <h2>By topic</h2><div class="panel scroll"><table><thead><tr><th>Topic</th><th>Cleared</th><th>Missed</th><th>Errors</th><th>Accuracy</th></tr></thead><tbody>
    ${Object.entries(groups)
      .map(
        ([topic, g]) =>
          `<tr><td>${topic}</td><td>${g.cleared}</td><td>${g.missed}</td><td>${g.errors}</td><td>${g.correct + g.errors ? accuracy(g) + '%' : '—'}</td></tr>`,
      )
      .join('')}</tbody></table></div>
    <h2>Snippet breakdown</h2><p>Times run from appearance to clear or drop. Snippets still falling at the end are marked “remaining” and carry no penalty.</p>
    <div class="panel scroll"><table><thead><tr><th>Code</th><th>Challenge</th><th>Result</th><th>Keys</th><th>Errors</th><th>Time</th><th>Points</th></tr></thead><tbody>
    ${r.log.map((item) => `<tr><td><code>${syntax(item.text)}</code></td><td><button class="link" data-drill="${item.slug}">${find(item.slug).title}</button></td><td class="${item.status}">${item.status}</td><td>${item.progress}/${item.text.length}</td><td>${item.errors}</td><td>${((item.end ?? duration) - item.start).toFixed(1)}s</td><td>${item.points}</td></tr>`).join('')}</tbody></table></div>`;
  $('#again').onclick = () => {
    Object.assign(config, r.config);
    start();
  };
  if (trouble) $('#retry').onclick = () => drill(trouble.slug, language);
  all('[data-drill]').forEach((b) => (b.onclick = () => drill(b.dataset.drill, language)));
  all('[data-interval]').forEach((b) => {
    b.onfocus =
      b.onclick =
      b.onmouseenter =
        () => {
          const i = Number(b.dataset.interval),
            item = r.intervals[i];
          $('#interval').textContent =
            `${i * 5}–${i * 5 + 5}s · ${series[i]} WPM · ${item.correct} correct · ${item.errors} errors · ${item.cleared} cleared · ${item.missed} missed`;
        };
  });
}
navigate('play');
