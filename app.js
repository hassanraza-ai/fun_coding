import { scene, worlds } from './worlds.js';
import { effects, paths, entrance, packs } from './effects.js';
import {
  fresh,
  addRound,
  stars,
  summaryOf,
  mapRows,
  routes,
  topicsOnMap,
  keyAccuracy,
  completion,
  meanTime,
  percentOf,
  level,
} from './progress.js';
import { template, templates, timerPresets, validDuration } from './program.js';
import { challenges, catalog, topics, languages, tiers, bySlug } from './challenges.js';
import { drawArcade, tileText, showcase } from './arcade.js';
import {
  dayNumber,
  daily,
  activity,
  mistakes,
  reviews,
  grade,
  accuracyKeys,
  keyLesson,
  trophies,
  card,
} from './training.js';
import {
  Round,
  arcadeModes,
  expected,
  memoryHidden,
  solved,
  levels,
  ringModes,
  waveModes,
  clock,
  accuracy,
  speed,
  pool,
  plan,
} from './game.js';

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
const find = (slug) => bySlug.get(slug);
const count = (n) => n.toLocaleString('en-US');
const quantity = (n, word, plural = word + 's') => count(n) + ' ' + (n === 1 ? word : plural);
const nameOf = (c) =>
  c.playlist?.length
    ? 'Saved problems'
    : c.dailyDay != null
      ? 'Daily · ' + find(c.slug).title
      : template(c.route)?.name || find(c.slug)?.title || c.topic || 'Random mix';
const describe = (c) => [nameOf(c), c.language, c.level, clock(c.duration)].join(' · ');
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
const defaults = {
  language: 'Python',
  topic: '',
  slug: '',
  route: '',
  duration: 60,
  level: 'Normal',
};
const config = read('config', { ...defaults });
if (
  !languages.includes(config.language) ||
  !Object.hasOwn(levels, config.level) ||
  !validDuration(config.duration) ||
  (config.route && !template(config.route)) ||
  (config.slug && !find(config.slug)?.available.includes(config.language)) ||
  (config.topic && !topics.includes(config.topic))
)
  Object.assign(config, defaults);
const prefs = {
  sound: true,
  soundPack: 'rain',
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  syntax: true,
  keys: true,
  volume: 55,
  path: 'Pulse',
  pace: 40,
  goal: 10,
  particles: true,
  world: 'Sunset',
  size: 'Regular',
  ...read('prefs', {}),
};
const modes = {
  Remix: ['sparkles', 'Rotate through ten games, including tile puzzles, races and boss fights.'],
  Mosaic: [
    'grid-2x2',
    'Type the shuffled tiles in any order. Dots are spaces. Click or Tab to pick a tile.',
  ],
  Memory: [
    'book-marked',
    'Remember the block before it hides. Reveal with Tab or tap. Earn 40 extra for a clean recall.',
  ],
  Race: [
    'gauge',
    'Drive the turquoise car with your keys. Beat your orange pace car for 30 extra points.',
  ],
  Boss: [
    'crown',
    'Clear blocks to deal damage. Errors weaken attacks. Knock out the guardian for 100 extra points.',
  ],
  Orbit: ['circle-dot', 'Every four consecutive correct keys restore 1.5 seconds.'],
  Shield: ['gem', 'Spend a shield on timeout. Earn one for each perfect clear.'],
  Surge: ['zap', 'Clear before the halfway mark for double character points.'],
  Pulse: ['activity', 'Type a single target. Each correct key refills the ring.'],
  Volley: ['target', 'Clear all three targets in any order before the shared timer runs out.'],
  Relay: ['chevrons-right', 'Type three in sequence. Watch the next snippet slide into place.'],
  Rain: ['arrow-down-to-line', 'Catch the falling snippets before they land.'],
  Drift: ['audio-lines', 'Chase the snippets as they sway from side to side.'],
  Rise: ['arrow-up-right', 'Clear each snippet before it floats off the top.'],
  Portals: ['circle-dot', 'Pick a portal. Beat its individual countdown.'],
};
if (!Object.hasOwn(modes, prefs.path)) prefs.path = 'Remix';
const fx = effects(prefs);
const packName = () => packs.find(([id]) => id === prefs.soundPack)[1];
let history = read('rounds', []);
let record = read('record', 0);
let profile = read('progress', null) ?? history.reduce(addRound, fresh());
// Existing saves have aggregate XP and scores. Only rebuild new training
// fields from the available reports, never count earlier games twice.
if (!profile.hits && history.length) {
  const restored = history.slice().reverse().reduce(addRound, fresh());
  for (const key of ['hits', 'wrong', 'practiceDays', 'deck']) profile[key] ??= restored[key];
}
const fs = $('#fullscreen');
function showFullscreen() {
  const on = !!document.fullscreenElement || document.body.classList.contains('expanded');
  fs.innerHTML = icon(on ? 'minimize' : 'maximize');
  fs.title = on ? 'Exit fullscreen' : 'Enter fullscreen';
  fs.setAttribute('aria-label', fs.title);
  fs.setAttribute('aria-pressed', on);
  if (game && !paused) input.focus({ preventScroll: true });
}
fs.onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (document.body.classList.contains('expanded')) document.body.classList.remove('expanded');
  else
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      document.body.classList.add('expanded');
    }
  showFullscreen();
};
document.addEventListener('fullscreenchange', showFullscreen);
showFullscreen();
$('#mode').onclick = () => {
  modal(
    'Choose a game mode',
    `<div class="modeList">${Object.entries(modes)
      .map(
        ([name, [mark, hint]]) => `
 <button data-mode="${name}" aria-pressed="${name === prefs.path}">${icon(mark)}<span>${name}<small>${hint}</small></span>${name === prefs.path ? icon('check') : ''}</button>`,
      )
      .join('')}</div>`,
  );
  all('[data-mode]').forEach(
    (b) =>
      (b.onclick = () => {
        prefs.path = b.dataset.mode;
        preferences();
        preview();
        dismiss();
        $('#start').focus({ preventScroll: true });
      }),
  );
};
function preferences() {
  const [mark, hint] = modes[prefs.path];
  $('#mode').innerHTML = icon(mark) + prefs.path + icon('chevron-down');
  $('#mode').title = 'Game mode · ' + hint;
  $('#hint').textContent = hint;
  fx.volume();
  if (document.body.dataset.world !== prefs.world) {
    $('#scenery').innerHTML = scene(prefs.world);
    document.body.dataset.world = prefs.world;
  }
  if ($('#chooseWorld span')) $('#chooseWorld span').textContent = prefs.world;
  document.body.dataset.size = prefs.size;
  document.body.classList.toggle('still', !prefs.motion);
  $('#keySounds').title = 'Click sound · ' + packName();
  const b = $('#sound');
  b.innerHTML = icon(prefs.sound ? 'volume-2' : 'volume-x');
  b.title = prefs.sound ? 'Mute sound' : 'Enable sound';
  b.setAttribute('aria-pressed', prefs.sound);
  save('prefs', prefs);
}
$('#sound').onclick = () => {
  prefs.sound = !prefs.sound;
  preferences();
  fx.click();
  if (game && !paused) input.focus({ preventScroll: true });
};
preferences();
function syntax(code) {
  if (!prefs.syntax) return esc(code);
  return code
    .split(
      /(\b(?:if|for|def|return|in|else|while|let|const|of|int|public|static|private|class|double|void|bool|import|var|fn|impl|pub|mut|func|struct|use|package|foreach|echo|new|auto|true|false|True|False|None|not|function|char)\b|\b\w+(?=\()|\b\d+\b|[()[\]{}])/g,
    )
    .map((token, i) =>
      i % 2
        ? `<span class="${/^[()[\]{}]/.test(token) ? 'yellow' : /^\d/.test(token) ? 'peach' : /^(if|for|def|return|in|else|while|let|const|of|int|public|static|private|class|double|void|bool|import|var|fn|impl|pub|mut|func|struct|use|package|foreach|echo|new|auto|true|false|True|False|None|not|function|char)$/.test(token) ? 'purple' : 'cyan'}">${esc(token)}</span>`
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
  topic: ['All topics', ...topics],
  language: languages,
  level: Object.keys(levels),
};
function routeDone(route, language = config.language) {
  return profile.routes?.[language]?.[route] || [];
}
function sessionBar() {
  const route = template(config.route);
  $('#sessionBar').innerHTML = `<div class="toggle">
  <button id="random" aria-pressed="${!route && !config.slug}">${icon('shuffle')}Random</button>
  <button id="roadmaps" aria-pressed="${!!route}">${icon('route')}Roadmap ${icon('chevron-down')}</button></div>
  <span class="routeHint ${route ? 'isRoute' : ''}">${route ? route.name + ' · ' + routeDone(route.id).length + '/' + route.slugs.length + ' solved' : config.slug ? 'Repeat one program' : 'One problem at a time until the clock runs out'}</span>
  <button class="btn" id="daily" aria-label="Daily challenge">${icon('calendar-days')}<span>Daily${profile.dailyWins?.[dayNumber()] ? ' ✓' : ''}</span></button>
  <button class="btn" id="chooseWorld" aria-label="Choose theme">${icon('mountain')}<span>${prefs.world}</span></button>
  <button class="btn" id="timerOptions"  aria-label="Customize timer">${icon('timer')}<small>Timer</small><span>${clock(config.duration)}</span>${icon('chevron-down')}</button>`;
  $('#random').onclick = () => {
    config.route = '';
    config.slug = '';
    config.topic = '';
    controls();
  };
  $('#roadmaps').onclick = pickRoute;
  $('#daily').onclick = playDaily;
  $('#chooseWorld').onclick = pickWorld;
  $('#timerOptions').onclick = timerOptions;
}
function pickRoute() {
  modal(
    'Roadmap templates',
    `<p>Follow a sequence in ${config.language}. Completed problems move to the end the next time you play. Your session clock runs across problems.</p>
 <div class="modeList">${templates.map((t) => `<button data-route="${t.id}" aria-pressed="${config.route === t.id}">${icon('route')}<span>${t.name}<small>${t.summary}</small><small>${routeDone(t.id).length}/${t.slugs.length} solved · Next · ${find(plan({ route: t.id }, routeDone(t.id))[0]).title}</small></span>${icon('chevron-right')}</button>`).join('')}</div>`,
  );
  all('[data-route]').forEach(
    (b) =>
      (b.onclick = () => {
        Object.assign(config, { route: b.dataset.route, slug: '', topic: '' });
        dismiss();
        navigate('play');
        timerOptions();
      }),
  );
}
function timerOptions() {
  const route = template(config.route);
  const selected = route ? plan(config, routeDone(config.route)) : null;
  modal(
    'Session timer',
    `<p>${route ? route.name : nameOf(config)} · ${config.language} · ${prefs.path}</p>
 ${route ? `<details class="routeOrder"><summary>Up next · ${find(selected[0]).title}</summary><ol>${selected.map((s) => `<li>${find(s).title} ${routeDone(config.route).includes(s) ? '✓' : ''}</li>`).join('')}</ol></details>` : ''}
 <div class="timeGrid">${timerPresets.map(([name, n]) => `<button data-preset="${n}" aria-pressed="${config.duration === n}">${name}<b>${clock(n)}</b></button>`).join('')}</div>
 <button class="link" id="studyTime">${icon('book-open')} Untimed practice · one file</button>
 <form id="setTimer">
 <div class="timeFields"><label>Minutes<input type="number" id="minutes" min="0" max="60" step="1" required value="${Math.floor(config.duration / 60)}"></label>
 <label>Seconds<input type="number" id="seconds" min="0" max="59" required value="${config.duration % 60}"></label></div>
 <p id="timeNote" role="status">Set any duration from 10 seconds to 60 minutes. Pausing freezes both clocks.</p>
 <div class="line"><button class="btn" type="submit">Apply</button><button class="primary" value="play" type="submit">${icon('play')}Start now</button></div>
 </form>`,
  );
  $('#studyTime').onclick = () => study(find(selected?.[0] || plan(config)[0]));
  const value = () => Number($('#minutes').value) * 60 + Number($('#seconds').value);
  function update() {
    all('[data-preset]').forEach((b) =>
      b.setAttribute('aria-pressed', value() === +b.dataset.preset),
    );
    $('#timeNote').classList.toggle('bad', !validDuration(value()));
  }
  $('#setTimer').oninput = update;
  all('[data-preset]').forEach(
    (b) =>
      (b.onclick = () => {
        const n = +b.dataset.preset;
        $('#minutes').value = Math.floor(n / 60);
        $('#seconds').value = n % 60;
        update();
      }),
  );
  $('#setTimer').onsubmit = (e) => {
    e.preventDefault();
    if (!validDuration(value())) {
      update();
      $('#seconds').focus();
      return;
    }
    config.duration = value();
    dismiss();
    controls();
    if (e.submitter?.value === 'play') start();
  };
}
const extension = {
  Python: 'py',
  JavaScript: 'js',
  'C++': 'cpp',
  TypeScript: 'ts',
  Java: 'java',
  'C#': 'cs',
  C: 'c',
  Rust: 'rs',
  PHP: 'php',
  Go: 'go',
};
function fileHTML(file, fileIndex, lang, log) {
  const program = find(file.slug).program(lang);
  const missed = new Set(
    log.filter((e) => e.file === fileIndex && e.status === 'missed').map((e) => e.index),
  );
  const done = new Set(
    log.filter((e) => e.file === fileIndex && e.status === 'cleared').map((e) => e.index),
  );
  return program.lines
    .map(({ raw, parts }, n) => {
      let code = '',
        offset = 0;
      for (const part of parts) {
        code += esc(raw.slice(offset, part.start));
        code +=
          !done.has(part.index) && missed.has(part.index)
            ? '<mark class="autoFill" title="Missed · auto-filled · 0 points">' +
              esc(part.text) +
              '</mark>'
            : done.has(part.index)
              ? syntax(part.text)
              : `<span class="hole">${'·'.repeat(part.text.length)}</span>`;
        offset = part.start + part.text.length;
      }
      code += esc(raw.slice(offset));
      return `<div class="sourceLine ${parts.some((p) => missed.has(p.index) && !done.has(p.index)) ? 'missLine' : ''} ${parts.length ? '' : 'scaffold'}" data-line="${n}"><span>${n + 1}</span><code>${code}</code></div>`;
    })
    .join('');
}
function fileName(slug, lang) {
  return slug.replaceAll('-', '_') + '.' + extension[lang];
}
function reviewFiles(files, lang, log, index = files.length - 1) {
  modal(
    'Program files',
    `<select aria-label="Program file" id="filePicker">${files.map((f, i) => `<option value="${i}" ${i === index ? 'selected' : ''}>${i + 1}. ${find(f.slug).title} · ${solved(f) ? 'Complete' : (f.complete ? 'Auto-filled' : f.skipped ? 'Skipped' : 'In progress') + (f.missed ? ' · ' + f.missed + ' missed' : '')}</option>`).join('')}</select>
 <button class="link" id="jumpMiss" hidden>Next missed block ↓</button>
 <div id="fileView" class="source" data-clarity-mask="true"></div>
 <p>Underlined red code marked × was auto-filled after a miss and earned zero points. Dots mark unfinished code. Indentation and structural braces are automatic. These are reference solutions for a coding judge.</p>
 <a class="link" href="https://github.com/hassanraza-ai/fun_coding/tree/main/programs" target="_blank" rel="noopener noreferrer">Solution credits &amp; licenses</a>
 <button class="primary full" id="backFromFiles">${game ? 'Resume' : 'Close'}</button>`,
  );
  dialog.classList.add('review');
  $('#filePicker').onchange = () => {
    const i = +$('#filePicker').value;
    $('#jumpMiss').textContent = 'Next missed block ↓';
    $('#fileView').innerHTML = fileHTML(files[i], i, lang, log);
    $('#fileView').scrollTop = 0;
    $('#fileView').scrollLeft = 0;
    const marks = all('#fileView .autoFill');
    $('#jumpMiss').hidden = !marks.length;
    let selected = 0;
    $('#jumpMiss').onclick = () => {
      marks.forEach((m) => m.classList.remove('atMiss'));
      marks[selected].classList.add('atMiss');
      marks[selected].scrollIntoView({ block: 'center', inline: 'center' });
      $('#jumpMiss').textContent = 'Miss ' + (selected + 1) + ' of ' + marks.length + ' · Next ↓';
      selected = (selected + 1) % marks.length;
    };
  };
  $('#filePicker').onchange();
  $('#backFromFiles').onclick = dismiss;
}
function editor() {
  const active = game.target || game.live[0];
  if (!active) return;
  const el = $('#editor');
  // Hold a completed file briefly so the last line is visible. Starting the
  // next target switches the editor immediately, without pausing the timer.
  const previous = game.files.at(-2);
  const showingCompleted =
    previous?.complete &&
    !game.current.cleared &&
    !game.current.missed &&
    game.elapsed - previous.end < 1.5 &&
    !active.progress &&
    !game.target;
  const index = game.files.length - (showingCompleted ? 2 : 1);
  const file = game.files[index];
  const focus = showingCompleted
    ? game.log.findLast((e) => e.file === index && ['cleared', 'missed'].includes(e.status))
    : active;

  const key = [index, game.missed, game.cleared, active.id, prefs.syntax].join(':');
  if (el.dataset.key === key) return;
  const changed = el.dataset.file !== String(index);
  el.dataset.key = key;
  el.dataset.file = index;
  const lang = game.config.language;
  const source = $('#liveCode');
  const total = find(file.slug).program(lang).tasks.length;
  $('#editorTitle').textContent =
    (showingCompleted ? (file.missed ? 'Auto-filled · ' : '✓ ') : '') + find(file.slug).title;
  $('#filename').textContent = fileName(file.slug, lang);
  $('#editorCount').textContent =
    file.cleared + ' / ' + total + (file.missed ? ' · × ' + file.missed : '');
  $('#editorCount').classList.toggle('withMiss', !!file.missed);
  $('#editorBar').style.width = (100 * file.cleared) / total + '%';
  $('#completedCount').textContent = game.files.filter(solved).length + ' solved';
  $('#lineNumber').textContent = showingCompleted
    ? file.missed
      ? 'Auto-filled'
      : 'Complete'
    : 'Ln ' + (active.line + 1);
  if (
    changed ||
    source.dataset.score !== String(game.cleared + game.missed) ||
    source.dataset.syntax !== String(prefs.syntax)
  ) {
    source.innerHTML = fileHTML(file, index, lang, game.log);
    source.dataset.score = game.cleared + game.missed;
    source.dataset.syntax = prefs.syntax;
    const last = game.log.findLast(
      (item) => item.file === index && ['cleared', 'missed'].includes(item.status),
    );
    if (last && prefs.motion)
      source.children[last.line].animate(
        [
          { background: last.status === 'missed' ? '#82324a' : '#156253' },
          { background: 'transparent' },
        ],
        520,
      );
  }
  source.querySelector('.currentLine')?.classList.remove('currentLine');
  const row = source.children[focus.line];
  if (!showingCompleted) row.classList.add('currentLine');
  source.scrollTop = row.offsetTop - source.clientHeight * 0.45;
  const unit = parseFloat(getComputedStyle(row.querySelector('code')).fontSize) * 0.6;
  source.scrollLeft = Math.max(
    0,
    (focus.column + focus.text.length) * unit + 64 - source.clientWidth,
  );
}
function resetRound() {
  if (!game) return;
  const extras = game.config;
  const mode = game.config.path,
    order = game.order;
  stop();
  start(mode, order, extras);
}
function skipProgram() {
  if (!advance()) return;
  game.skip();
  updateDrops();
  guide();
  updateHud();
  input.focus({ preventScroll: true });
  feedback('Skipped');
}
function selectLanguage(language) {
  config.language = language;
  if (config.slug && !find(config.slug).available.includes(language)) {
    const c = find(config.slug);
    config.topic = c.topic;
    config.slug = '';
    if (page === 'play') {
      modal(
        'Switched to ' + c.topic,
        '<p>' +
          esc(c.title) +
          ' is unavailable in ' +
          language +
          '. Practice other ' +
          c.topic +
          ' problems or choose a different language.</p><button id="continueTopic" class="primary full">Continue</button>',
      );
      $('#continueTopic').onclick = dismiss;
    }
  }
  save('config', config);
}
function controls() {
  sessionBar();
  save('config', config);
  $('#selectors').innerHTML = Object.entries(selectors)
    .filter(([key]) => key !== 'topic' || !config.route)
    .map(([key, options]) => {
      const label =
        key === 'topic' ? find(config.slug)?.title || config.topic || 'All topics' : config[key];
      const sign =
        key === 'topic'
          ? icon('layers')
          : key === 'language'
            ? languageLogo(label)
            : `<span class="bars ${label}"><i></i><i></i><i></i></span>`;
      return `<div class="dropdown">
      <button class="select" title="${label}" aria-expanded="false" aria-controls="menu-${key}" aria-label="${key} · ${label}">${sign}<span>${label}</span>${icon('chevron-down')}</button>
      <div class="menu" id="menu-${key}" hidden>${options.map((value) => `<button data-setting="${key}" data-value="${value}" aria-pressed="${value === label}">${value}${key === 'language' ? '<small>' + count(catalog[value].length) + '</small>' : ''}${value === label ? icon('check') : ''}</button>`).join('')}</div></div>`;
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
    if (setting === 'language') selectLanguage(value);
    else config[setting] = value === 'All topics' ? '' : value;
    if (setting === 'topic') {
      config.slug = '';
      config.route = '';
    }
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
  for (const id of ['sessionBar', 'selectors', 'mode', 'duration', 'launch', 'rest'])
    $('#' + id).hidden = playing;
  for (const id of ['editor', 'typing', 'roundInfo']) $('#' + id).hidden = !playing;
  document.body.classList.toggle('playing', playing);
  if (!playing) document.body.classList.remove('compact');
  $('#feedback').textContent = '';
  $('#editor').removeAttribute('data-key');
  $('#editor').removeAttribute('data-file');
  $('#liveCode').replaceChildren();
  $('#stage').replaceChildren();
  $('#stage').removeAttribute('data-id');
  $('#arena').removeAttribute('data-play');
  $('#release').hidden = false;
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
  if (dest === 'train') training();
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
  const selected = config.route
    ? { ...config, route: '', slug: plan(config, routeDone(config.route))[0] }
    : config;
  const choices =
    selected.slug || selected.topic
      ? [...new Set(pool(selected).map((s) => s.text))].sort((a, b) => a.length - b.length)
      : [];
  const defaults = {
    Python: ['for i in range(n):', 'stack.pop()', 'return mid', 'if x in seen:', 'left += 1'],
    JavaScript: ['let i = 0;', 'stack.pop()', 'return mid;', 'if (x !== 0)', 'left++;'],
    'C++': ['int i = 0;', 'st.pop();', 'return mid;', 'if (x != 0)', '++left;'],
    C: ['int i = 0;', 'free(arr);', 'return mid;', 'if (x != 0)', '++left;'],
    Java: ['int i = 0;', 'stack.pop();', 'return mid;', 'if (x != 0)', 'left++;'],
    TypeScript: ['let i: number = 0;', 'stack.pop();', 'return mid;', 'if (x !== 0)', 'left++;'],
    'C#': ['var i = 0;', 'stack.Pop();', 'return mid;', 'if (x != 0)', 'left++;'],
    PHP: ['$i = 0;', 'count($nums);', 'return $mid;', 'if ($x != 0)', '$left++;'],
    Rust: ['let i = 0;', 'stack.pop();', 'return mid;', 'if x != 0 {', 'left += 1;'],
    Go: ['i := 0', 'len(nums)', 'return mid', 'if x != 0 {', 'left++'],
  };
  const items = choices.length
    ? [3, 1, 2, 4, 0].map((i) => choices[i % choices.length])
    : defaults[config.language];
  if (arcadeModes.includes(prefs.path)) {
    const example =
      choices.find((s) => s.length >= 10 && s.length <= 15) || defaults[config.language][2];
    $('#drops').innerHTML = showcase(prefs.path, example, syntax);
    return;
  }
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
  const left = Math.ceil((game?.config.duration || config.duration) - (game?.elapsed || 0));
  const data = {
    time: clock(left),
    score: count(game?.score || 0),
    streak: game?.streak || 0,
    accuracy: (game ? accuracy(game) : 100) + '%',
    speed: game ? speed(game.correct, game.elapsed) : 0,
  };
  $('#clock').classList.toggle('urgent', left <= 10);
  const pace = game?.config.pace || prefs.pace;
  const line = $('#paceMeter');
  if (line.dataset.wpm !== String(data.speed) || line.dataset.pace !== String(pace)) {
    line.dataset.wpm = data.speed;
    line.dataset.pace = pace;
    line.style.setProperty('--pace', Math.min(100, (100 * data.speed) / pace) + '%');
    line.classList.toggle('ahead', data.speed >= pace);
    $('#paceValue').textContent = '/' + pace;
    line.parentElement.title = pace + ' WPM goal · edit in Train';
  }
  for (const [id, value] of Object.entries(data)) {
    const el = $('#' + id);
    if (el.textContent !== String(value)) el.textContent = value;
  }
}
function start(mode = prefs.path, order, extras = {}) {
  if (game) return;
  closeMenus();
  dialog.close();
  navigate('play');
  transition(true);
  const settings = { ...config, pace: prefs.pace, ...extras, path: mode };
  game = new Round(settings, order || plan(settings, routeDone(settings.route, settings.language)));
  $('#release').innerHTML = 'Switch <kbd>Tab</kbd>';
  paused = false;
  $('#roundInfo').innerHTML =
    `<span>${nameOf(settings)} <small> · ${settings.language} · ${settings.level} · ${game.config.path}</small></span><div class="sessionActions"><button id="reset" title="Reset session" class="btn">${icon('rotate-ccw')}Reset</button>${!settings.slug ? '<button class="btn" id="skip" title="Next program">' + icon('skip-forward') + 'Next</button>' : ''}<button id="pause" class="btn">${icon('pause')}Pause <kbd>Esc</kbd></button></div>`;
  $('#pause').onclick = pause;
  $('#reset').onclick = resetRound;
  if ($('#skip')) $('#skip').onclick = skipProgram;
  $('#review').onclick = () => {
    pause();
    if (game)
      reviewFiles(game.files, game.config.language, game.log, Number($('#editor').dataset.file));
  };
  input.value = '';
  input.focus({ preventScroll: true });
  origin = performance.now();

  tick();
  guide();
  sizeSession();
}
function ensureVisible() {
  if (!game || paused) return;
  const rect = $('.game').getBoundingClientRect();
  if (rect.bottom > (window.visualViewport?.height || innerHeight) || rect.top < 0)
    $('.game').scrollIntoView({ block: 'end' });
}
function sizeSession() {
  const visibleHeight = window.visualViewport?.height || innerHeight;
  document.body.style.setProperty('--vh', visibleHeight + 'px');
  document.body.classList.toggle('compact', !!game && visibleHeight < 580);
  if (game) {
    $('#editor').removeAttribute('data-key');
    editor();
  }
  ensureVisible();
}
window.visualViewport?.addEventListener('resize', sizeSession);
$('#start').onclick = () => start();
// A privacy dialog must not leave the round running in the background.
$('privacy-settings').addEventListener(
  'click',
  () => {
    if (game && !paused) pause();
  },
  true,
);
const cues = {
  Orbit: '4 clean keys add 1.5s',
  Shield: 'Perfect clears earn shields',
  Surge: 'Double points in first half',
  Pulse: 'Correct keys refill the ring',
  Volley: 'Clear all three in any order',
  Relay: 'Type the center card first',
};
function drawStage() {
  const stage = $('#stage');
  const mode = game.mode;
  if (!waveModes.includes(mode)) return;
  const first = game.live[0];
  if (arcadeModes.includes(mode)) {
    $('#release').hidden = mode !== 'Mosaic';
    drawArcade(stage, game, esc, prefs.motion);
    return;
  }
  const id = game.wave + '-' + game.waveLeft + '-' + game.files.length;
  if (stage.dataset.id !== id) {
    stage.dataset.id = id;
    $('#arena').dataset.play = mode;
    $('#release').hidden = mode !== 'Volley';
    const next = game.relayQueue[0];
    const pips = game.log.slice(-3).filter((item) => item.wave === game.wave);
    stage.innerHTML = `<div class="cue">${icon(modes[mode][0])}<strong>${mode}</strong><span>${cues[mode]}</span></div>
    ${
      ringModes.includes(mode)
        ? `<div class="charge"><div><span id="ringStat"></span></div></div>`
        : `
    <div class="pips">${Array.from({ length: game.waveSize }, (_, i) => `<i class="${pips[i]?.status || ''}"></i>`).join('')}</div>`
    }
    ${mode === 'Relay' ? `<div class="upcoming"><small>${next ? 'Up next' : 'Last in relay'}</small>${next ? `<code>${syntax(next.text)}</code>` : ''}</div>` : ''}`;
  }
  if (ringModes.includes(mode)) {
    const ratio = (first.deadline - game.elapsed) / first.life;
    stage.style.setProperty('--charge', 100 * ratio + '%');
    const label =
      mode === 'Shield'
        ? '◆ ' + game.shields + '/2'
        : mode === 'Surge'
          ? ratio >= 0.5
            ? '×2'
            : '×1'
          : mode === 'Orbit'
            ? ((first.chain || 0) % 4) + '/4'
            : Math.ceil(first.deadline - game.elapsed) + 's';
    if ($('#ringStat').textContent !== label) $('#ringStat').textContent = label;
    stage.classList.toggle('doubled', mode === 'Surge' && ratio >= 0.5);
  }
}
$('#stage').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || !advance() || !b.isConnected || $('#stage').dataset.id !== game.mode + game.live[0].id)
    return;
  if (b.hasAttribute('data-tile')) game.selectTile(+b.dataset.tile);
  else if (b.matches('.peek')) game.switch();
  updateDrops();
  guide();
  input.focus({ preventScroll: true });
};
$('#drops').onclick = (e) => {
  const chip = e.target.closest('.falling');
  if (!chip || !advance()) return;
  const entry = game.live.find((item) => item.id === +chip.dataset.id);
  if (!entry) return;
  game.target = entry;
  fx.click();
  guide();
  updateDrops();
  if (prefs.motion) chip.animate([{ scale: '.94' }, { scale: '1.05' }, { scale: 1 }], 220);
};
function updateDrops() {
  const root = $('#drops');
  const viewport = String(root.clientWidth);
  drawStage();
  editor();
  for (const chip of [...root.children]) {
    if (!game.live.some((item) => item.id === +chip.dataset.id)) chip.remove();
  }
  for (const entry of game.live) {
    let chip = $('#drop' + entry.id);
    const progress = 1 - (entry.deadline - game.elapsed) / entry.life;
    const active = entry === game.target;
    if (!chip) {
      chip = document.createElement('span');
      chip.dataset.id = entry.id;
      chip.id = 'drop' + entry.id;
      chip.dataset.entry =
        { Pulse: 'pulse', Volley: 'fan', Relay: 'relay' }[game.mode] || entrance();
      root.append(chip);
    }
    const hidden = memoryHidden(entry, game.elapsed);
    const key = [active, entry.progress, hidden, prefs.syntax].join();
    if (chip.dataset.key !== key) {
      chip.innerHTML = entry.tiles
        ? tileText(entry, esc)
        : hidden
          ? '<b>' +
            esc(entry.text.slice(0, entry.progress)) +
            '</b>' +
            '•'.repeat(entry.text.length - entry.progress)
          : entry.progress || active
            ? `<b>${esc(entry.text.slice(0, entry.progress))}</b>${esc(entry.text.slice(entry.progress))}`
            : syntax(entry.text);
      chip.dataset.key = key;
    }
    const classes =
      'chip falling' +
      (hidden ? ' covered' : '') +
      (game.mode === 'Portals' && prefs.motion ? ' portal' : '') +
      (active ? ' active' : '') +
      (progress > 0.78 ? ' danger' : '');
    if (chip.className !== classes) chip.className = classes;
    const path = game.mode;
    const portals = path === 'Portals';
    const special = waveModes.includes(path);
    const x =
      path === 'Volley'
        ? [50, 26, 74][entry.slot]
        : special
          ? 50
          : [50, 23, 77, 41, 70, 29][entry.id % 6];
    if (chip.dataset.viewport !== viewport) {
      chip.dataset.viewport = viewport;
      chip.style.setProperty('--chars', entry.text.length);
      chip.toggleAttribute('data-long', entry.text.length > 30);
      chip.style.setProperty('--half', chip.offsetWidth / 2 + 5 + 'px');
      chip.style.setProperty('--x', x + '%');
      chip.style.setProperty('--from', 50 - x + 'cqw');
    }
    const vertical = path === 'Rise' ? 1 - progress : progress;
    const y =
      path === 'Volley'
        ? [30, 53, 76][entry.slot]
        : ringModes.includes(path)
          ? 51
          : path === 'Relay'
            ? 44
            : prefs.motion && !portals
              ? 10 + vertical * 76
              : 15 + entry.slot * 29;
    chip.style.top = (arcadeModes.includes(path) ? (path === 'Memory' ? 42 : 74) : y) + '%';
    chip.style.setProperty(
      '--dx',
      prefs.motion && path === 'Drift' ? 12 * Math.sin(2 * Math.PI * progress) + '%' : '0%',
    );

    chip.style.setProperty('--remaining', Math.round((1 - progress) * 100) + '%');
  }
}
function guide() {
  const target = game.target || (game.mode === 'Mosaic' ? game.live[0] : null);
  $('#guide').style.setProperty(
    '--letters',
    target?.tiles?.[target.tile].text.length || target?.text.length || 1,
  );
  if (target?.tiles) {
    const t = target.tiles[target.tile];
    $('#guide').innerHTML =
      '<b>' +
      esc(t.text.slice(0, t.progress)) +
      '</b><span>' +
      esc(t.text.slice(t.progress).replaceAll(' ', '·')) +
      '</span>';
    return;
  }
  if (target?.mode === 'Memory') {
    $('#guide').innerHTML =
      '<b>' +
      esc(target.text.slice(0, target.progress)) +
      '</b><span>' +
      '•'.repeat(target.text.length - target.progress) +
      '</span>';
    return;
  }
  $('#guide').innerHTML = target
    ? `<b>${esc(target.text.slice(0, target.progress))}</b><span>${esc(target.text.slice(target.progress))}</span>`
    : game.live.length === 1
      ? '<span>Type the code to begin…</span>'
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
  const missed = game.missed,
    saves = game.saves;
  game.advance((performance.now() - origin) / 1000);
  if (game.finished) {
    finish();
    return false;
  }
  if (game.saves > saves) feedback('Shield saved you!', true);
  if (game.missed > missed) {
    feedback(
      (game.missed - missed > 1 ? game.missed - missed + ' missed' : 'Missed') +
        ' · auto-filled · 0 pts',
    );
    fx.missed();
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
  const candidate = game.target || game.live.find((e) => expected(e) === key);
  const activeChip = candidate && $('#drop' + candidate.id);
  const result = game.type(key);
  if (result === 'hit' || result === 'cleared') fx.hit();
  if (result === 'error') {
    const target = game.target;
    const want = target && expected(target);
    feedback(
      want && !memoryHidden(target, game.elapsed)
        ? 'Type ' + (want === ' ' ? 'Space' : want)
        : 'Wrong key',
    );
    $('#typing').animate([{ background: '#712c42' }, { background: '#13141e' }], 250);
    if (prefs.motion && activeChip)
      activeChip.animate([{ translate: '-4px' }, { translate: '4px' }, { translate: '0' }], 135);
    fx.wrong();
  } else if (result === 'cleared') {
    feedback((game.waveClears === 3 ? 'Trio! ' : '') + '+' + (game.score - before), true);
    fx.clear(activeChip, game.streak);
    const last = game.log.findLast((e) => e.status === 'cleared');
    if (last?.bonus && arcadeModes.includes(game.mode))
      feedback(
        { Race: 'Race won', Memory: 'Perfect recall', Boss: 'Knockout' }[game.mode] +
          ' · +' +
          last.points,
        true,
      );
    if (solved(game.current)) {
      feedback('Program complete!', true);
      fx.finish();
    }
    if (game.current.complete && game.current.missed)
      feedback('File finished · ' + game.current.missed + ' missed');
    if (prefs.motion) {
      $('#score').animate([{ scale: '1.18', color: '#ffcb59' }, { scale: '1' }], 250);
      $('#streak').animate([{ scale: '1.22', color: '#ff7944' }, { scale: '1' }], 300);
    }
    $('#cat').classList.remove('jump');
    void $('#cat').offsetWidth;
    $('#cat').classList.add('jump');
    game.advance(game.elapsed);
  } else {
    if (game.mode === 'Orbit' && game.target.chain % 4 === 0) feedback('Orbit recharge!', true);
    if (prefs.motion) {
      const el = $('#drop' + game.target.id);
      el?.animate([{ filter: 'brightness(1.28)' }, { filter: 'brightness(1)' }], 135);
    }
  }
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
      fx.click();
      switchTarget();
    } else if (e.key.length === 1 && e.target === input && !e.isComposing) {
      e.preventDefault();
      if (!e.repeat) type(e.key);
    }
    return;
  }
  if (e.key === 'Escape' && document.body.classList.contains('expanded')) {
    document.body.classList.remove('expanded');
    showFullscreen();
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
  ) {
    fx.click();
    start();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game && !paused) pause();
});
window.addEventListener('blur', () => {
  if (game && !paused) pause();
});
function modal(title, html) {
  dialog.classList.remove('review');
  dialog.scrollTop = 0;
  dialog.innerHTML = `<div class="row"><h2 id="modalTitle">${title}</h2><button aria-label="Close" id="close">${icon('x')}</button></div>${html}`;
  $('#close').onclick = dismiss;
  if (!dialog.open) dialog.showModal();
}
function dismiss() {
  dialog.close();
  if (page === 'train') training();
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
    `<p>${describe(game.config)}</p>
    <button class="primary full" id="resume">${icon('play')} Resume</button>
    <div class="line"><button class="btn" id="restart">${icon('rotate-ccw')} Restart</button><button class="btn" id="quit">Quit round</button></div>
    <small>Restarting or quitting discards this round.</small>`,
  );
  $('#resume').onclick = resume;
  $('#restart').onclick = resetRound;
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
  tick();
  guide();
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
  result.config.motion = prefs.motion;
  result.personalBest = result.score > record;
  stop();
  fx.finish();
  record = Math.max(record, result.score);
  const before = profile.xp;
  const oldStars = summaryOf(profile).stars;
  addRound(profile, result);
  result.xp = profile.xp - before;
  result.stars = summaryOf(profile).stars - oldStars;
  result.newLevel = level(before) !== level(profile.xp) ? level(profile.xp) : null;
  history = [result, ...history].slice(0, 30);
  while (history.length > 1 && JSON.stringify(history).length > 1500000) history.pop();
  save('progress', profile);
  save('record', record);
  save('rounds', history);
  report(result);
  if (prefs.motion)
    $('.recap .earned').animate(
      [{ scale: '.75', opacity: 0 }, { scale: '1.15', opacity: 1, offset: 0.7 }, { scale: '1' }],
      420,
    );
}
$('#help').onclick = () => {
  if (game) pause();
  modal(
    'How to play',
    `
    <h3>1. Pick a round</h3><p>Choose Random for shuffled programs, Roadmap for a guided sequence, or a single drill from Challenges. Use the clock menu for presets or a custom countdown. One timer covers the entire session. The base timer is 16 seconds on Easy, 11 on Normal or 7 on Hard.</p>
    <h3>Choose a game mode</h3><p>Remix cycles through ten games. Mosaic accepts shuffled tiles in any order, Memory hides the text, Race pits you against a pace car and Boss rewards defeating a guardian. Tap a tile or press Tab to switch tiles. Tab also reveals hidden code in Memory. You can also play one mode at a time or try Rain, Drift, Rise and Portals with the base timer.</p>
    <p><b>Pulse</b> starts at 65% of the base time. Each correct key restores 0.25 seconds up to the starting limit. <b>Orbit</b> rewards every four clean keys with 1.5 seconds. <b>Shield</b> consumes a charge at timeout to give you another full ring. Perfect clears replenish up to two charges. <b>Surge</b> doubles character points for clearing in the first half of a ring.</p><p><b>Volley</b> gives three snippets one shared timer at 160% of the base time. <b>Relay</b> queues three in order, each with 80% of the base time. Clear all three in either mode to earn 50 bonus points.</p>
    <h3>2. Catch the code</h3><p>Watch the ring or the bar under each snippet. Type any snippet’s first character to lock on. Match case, spaces and punctuation. Correct keys turn green. A wrong key counts immediately and leaves your place unchanged. Just type the right character next.</p>
    <p>When several snippets are live, tap one or use <kbd>Tab</kbd> or Switch to change targets without losing progress. Press <kbd>Esc</kbd> or Pause to take a break. With reduced motion, the bar under each snippet shows its remaining time.</p>
    <p>Cleared targets fill the editor. Long lines arrive in parts, and missed targets fill in automatically. An × and red underline mark them in Files. They earn zero points, XP or stars. Only fully typed files count as solved. Complete the file to advance or use Next to skip. Expand the editor to review files and pause both timers. Reset discards the current session and restarts the same sequence.</p>
    <h3>3. Build a streak</h3><p>Clear a snippet for 10 points per character and 5 bonus points for each previous clear in your streak, up to 50 extra. Wrong keys and dropped snippets reset the streak. Code still in the air at the buzzer doesn’t count as missed.</p>
    <h3>4. Earn stars</h3><p>Open Challenges for the topic map. Clear one, three or all target positions of a problem in one language to earn one, two or three stars. Each clear gives XP toward the next level.</p>
    <h3>5. Train</h3><p>Open Train to set pace and daily goals, play your saved list, review mistakes, train specific keys or study without a deadline. Only timed games earn points. A daily win requires a fully typed file.</p>
    <h3>6. Review your run</h3><p>WPM counts five correct characters as one word. Accuracy measures correct keys divided by all attempts. You’re practicing typing, so code is never executed.</p>
    <button class="primary full" id="gotIt">Got it</button>`,
  );
  $('#gotIt').onclick = dismiss;
};
function soundPicker(fromSettings = false) {
  if (game && !paused) pause();
  modal(
    'Click sounds',
    `<p>Choose a sound for buttons and correct keys. Each set shuffles 26 clicks. Mistakes still bleep.</p>
  <div class="packList">${packs
    .map(
      ([id, title, detail]) => `
    <div class="soundChoice">
     <button data-pack="${id}" aria-pressed="${id === prefs.soundPack}"><span class="radioMark">${icon('check')}</span><span>${title}<small>${detail}</small></span></button>
     <button data-listen="${id}" title="Preview ${title}" aria-label="Preview ${title}">${icon('play')}</button>
    </div>`,
    )
    .join('')}</div>
    <label class="row option">Volume <input type="range" min="0" max="100" id="keyVolume" value="${prefs.volume}"></label>
    <button id="enableAudio" class="btn full">Enable sound to preview</button>
    <button id="soundDone" class="primary full">${fromSettings ? 'Back to settings' : 'Done'}</button>`,
  );
  const sync = () => {
    preferences();
    const muted = !prefs.sound || !prefs.volume;
    $('#enableAudio').hidden = !muted;
    all('[data-listen]').forEach((b) => (b.disabled = muted));
    all('[data-pack]').forEach((b) =>
      b.setAttribute('aria-pressed', b.dataset.pack === prefs.soundPack),
    );
  };
  all('[data-pack]').forEach(
    (b) =>
      (b.onclick = () => {
        prefs.soundPack = b.dataset.pack;
        sync();
        fx.preview(prefs.soundPack);
      }),
  );
  all('[data-listen]').forEach((b) => (b.onclick = () => fx.preview(b.dataset.listen)));
  $('#enableAudio').onclick = () => {
    prefs.sound = true;
    prefs.volume ||= 55;
    $('#keyVolume').value = prefs.volume;
    sync();
    fx.preview(prefs.soundPack);
  };
  $('#keyVolume').oninput = (e) => {
    prefs.volume = Number(e.target.value);
    sync();
  };
  $('#keyVolume').onchange = fx.click;
  $('#soundDone').onclick = fromSettings ? settings : dismiss;
  sync();
}
$('#keySounds').onclick = () => soundPicker();
function settings() {
  if (game) pause();
  modal(
    'Settings',
    `${Object.entries({
      sound: 'Sound effects',
      keys: 'Typing sounds',
      motion: 'Motion',
      particles: 'Spark effects',
      syntax: 'Syntax highlighting',
    })
      .map(
        ([key, name]) => `
    <label class="row option">${name}<input type="checkbox" role="switch" id="pref-${key}" ${prefs[key] ? 'checked' : ''}></label>`,
      )
      .join('')}
    <button class="row option full" id="chooseSound">${icon('headphones')}Click sound <span>${packName()} ${icon('chevron-right')}</span></button>
    <label class="row option">Volume <input type="range" min="0" max="100" id="pref-volume" value="${prefs.volume}"></label>
    ${[
      ['path', 'Game mode', ['Remix', ...waveModes, ...paths]],
      ['world', 'Scene', worlds],
      ['size', 'Code size', ['Compact', 'Regular', 'Large']],
    ]
      .map(
        ([key, title, opts]) =>
          `<label class="row option">${title}<select id="pref-${key}">${opts.map((o) => `<option ${prefs[key] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`,
      )
      .join('')}
    <p>Set your pace and daily goals in Train. Remix rotates through ten modes. Mode changes apply next round. Turn motion off to keep targets still.</p>
    <button class="primary full" id="done">Done</button>`,
  );
  all('#dialog input,#dialog select').forEach(
    (b) =>
      (b.onchange = () => {
        prefs[b.id.slice(5)] =
          b.type === 'checkbox' ? b.checked : b.type === 'range' ? +b.value : b.value;
        if (game) all('.falling').forEach((el) => delete el.dataset.viewport);
        preferences();
        if (['pref-sound', 'pref-volume'].includes(b.id)) fx.click();
        preview();
      }),
  );
  $('#chooseSound').onclick = () => soundPicker(true);
  $('#done').onclick = dismiss;
}
$('#settings').onclick = settings;
let tierFilter = '',
  view = 'map',
  progressFilter = '';
const topicIcons = [
  'brackets',
  'text-cursor',
  'binary',
  'arrow-left-right',
  'search-code',
  'layers',
  'link-2',
  'gallery-horizontal',
  'fold-horizontal',
  'coins',
  'network',
  'git-fork',
  'boxes',
  'share-2',
  'workflow',
  'waypoints',
];
const topicIcon = (topic) => icon(topicIcons[topicsOnMap.indexOf(topic)]);
const meter = (value, max) =>
  `<div class="meter"><i style="width:${max ? (100 * value) / max : 0}%"></i></div>`;
function starsHTML(n) {
  return `<span class="stars" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => `<span class="${i <= n ? 'earned' : ''}">${icon('star')}</span>`).join('')}</span>`;
}
function roadHeader() {
  const info = summaryOf(profile);
  return `<div class="roadHeader panel">
 <div><small>LEVEL ${level(profile.xp)} · ${count(profile.xp)} XP</small>
 <h2>${info.touched} <span>of ${info.size} problems started</span></h2>
 ${meter(profile.xp % 250, 250)}<small>${250 - (profile.xp % 250)} XP to level ${level(profile.xp) + 1}</small></div>
 <div class="medals"><span>${icon('star')}${info.stars} / 3,000 stars</span><span>${icon('crown')}${info.mastered} mastered</span></div>
 </div>`;
}
function road() {
  return `<div class="road panel"><div class="row"><h2>Skill map</h2><small>Suggested order · All topics open</small></div>
 ${mapRows
   .map(
     (row, i) => `<div class="mapRow">${row
       .map((t) => {
         const info = summaryOf(
           profile,
           catalog[config.language].filter((c) => c.topic === t),
         );
         return `<button class="node ${info.mastered === info.size ? 'complete' : ''}" data-topic="${t}">
   <span>${topicIcon(t)}${t}</span>
   ${meter(info.stars, info.size * 3)}
   <small>${info.stars} / ${info.size * 3} stars</small></button>`;
       })
       .join('')}</div>
 ${
   routes[i]
     ? `<svg class="links" aria-hidden="true" viewBox="0 0 1000 50" preserveAspectRatio="none">${routes[
         i
       ]
         .map(([a, b]) => {
           const start = (1000 * (a + 0.5)) / row.length,
             end = (1000 * (b + 0.5)) / mapRows[i + 1].length;
           return `<path d="M${start} 0 C${start} 32 ${end} 18 ${end} 50"/>`;
         })
         .join('')}</svg>`
     : ''
 }`,
   )
   .join('')}</div>`;
}
function library() {
  $('#other').innerHTML = `<div class="row heading"><h1>Challenges</h1>
    <select aria-label="Language" id="language">${languages.map((l) => `<option ${l === config.language ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    ${roadHeader()}
    <button class="btn" id="mapSessions">${icon('route')} Play a timed roadmap ${icon('chevron-right')}</button>
    <details class="scoring"><summary>How do stars and XP work?</summary><p>Clear one snippet to get a star. Clear three different snippets for two stars, then every snippet in one language for three. Your best language sets each problem’s stars. Earn 5 XP per clear, 5 more if it was error-free and 15 extra for each new snippet in that language. Each level takes 250 XP.</p></details>
    <div class="filters">
    <div class="toggle"><button id="mapView">${icon('map')} Map</button><button id="listView">${icon('grid-2x2')} All <span id="catalogSize"></span></button></div>
    <input type="search" id="search" aria-label="Search challenges" placeholder="Search problems…" value="${esc(query)}">
    <select aria-label="Topic" id="filter"><option value="">All topics</option>${topicsOnMap.map((t) => `<option ${t === libraryFilter ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <select aria-label="Problem difficulty" id="tier"><option value="">All difficulties</option>${tiers.map((t) => `<option ${tierFilter === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <select aria-label="Progress" id="statusFilter"><option value="">All progress</option>${['New', 'In progress', 'Mastered'].map((t) => `<option ${progressFilter === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div id="libraryContent"></div>`;
  $('#mapSessions').onclick = pickRoute;
  $('#mapView').onclick = () => {
    view = 'map';
    query = libraryFilter = tierFilter = progressFilter = '';
    library();
  };
  $('#listView').onclick = () => {
    view = 'list';
    query = libraryFilter = tierFilter = progressFilter = '';
    library();
  };
  $('#filter').onchange = (e) => {
    libraryFilter = e.target.value;
    view = 'list';
    cards();
  };
  $('#tier').onchange = (e) => {
    tierFilter = e.target.value;
    view = 'list';
    cards();
  };
  $('#statusFilter').onchange = (e) => {
    progressFilter = e.target.value;
    view = 'list';
    cards();
  };
  $('#language').onchange = (e) => {
    selectLanguage(e.target.value);
    cards();
  };
  $('#search').oninput = (e) => {
    query = e.target.value;
    view = 'list';
    cards();
  };
  cards();
}
function cards() {
  $('#catalogSize').textContent = count(catalog[config.language].length);
  const map = view === 'map';
  $('#mapView').setAttribute('aria-pressed', map);
  $('#listView').setAttribute('aria-pressed', !map);
  if (map) {
    $('#libraryContent').innerHTML = road();
    all('.node').forEach(
      (b) =>
        (b.onclick = () => {
          view = 'list';
          libraryFilter = b.dataset.topic;
          library();
          $('.filters').scrollIntoView({ block: 'start' });
        }),
    );
    return;
  }
  const list = catalog[config.language]
    .filter((c) => {
      const n = stars(profile, c);
      const status = n === 3 ? 'Mastered' : n ? 'In progress' : 'New';
      return (
        (!libraryFilter || c.topic === libraryFilter) &&
        (!tierFilter || tierFilter === c.tier) &&
        (!progressFilter || progressFilter === status) &&
        (c.id + ' ' + c.topic + ' ' + c.title).toLowerCase().includes(query.trim().toLowerCase())
      );
    })
    .sort((a, b) => tiers.indexOf(a.tier) - tiers.indexOf(b.tier));
  $('#libraryContent').innerHTML =
    `<div class="row listing"><h2>${libraryFilter || 'All topics'} <small>· ${list.length} problems</small></h2>
 ${list.length ? '<button class="btn" id="surprise">' + icon('shuffle') + ' Pick one</button>' : ''}</div>
 <div id="cards">${
   list
     .map(
       (c) => `<button class="panel card" data-challenge="${c.slug}">
    <div class="row"><small>${c.topic}</small>${starsHTML(stars(profile, c))}</div><h3>${c.title}</h3>
    <p>${esc(c.task)}</p><div class="row"><span class="${c.tier}">${c.tier}</span>${icon('arrow-right')}</div></button>`,
     )
     .join('') || '<p>No matches. Change a filter or clear your search.</p>'
 }</div>`;
  if (list.length)
    $('#surprise').onclick = () => details(list[Math.floor(Math.random() * list.length)]);
  all('[data-challenge]').forEach((b) => (b.onclick = () => details(find(b.dataset.challenge))));
}
function drill(slug, language = config.language) {
  if (!find(slug).available.includes(language)) return details(find(slug));
  Object.assign(config, { slug, topic: '', route: '', language });
  dialog.close();
  navigate('play');
  $('#start').focus({ preventScroll: true });
}
function details(c) {
  if (!c.available.includes(config.language)) {
    modal(
      c.title,
      `<p>Choose a language for this problem. It’s unavailable in ${config.language}.</p><div class="availableLanguages">${c.available.map((l) => `<button class="btn" data-lang="${l}">${l}</button>`).join('')}</div>`,
    );
    all('[data-lang]').forEach(
      (button) =>
        (button.onclick = () => {
          selectLanguage(button.dataset.lang);
          if (page === 'train') training();
          details(c);
        }),
    );
    return;
  }
  const lines = profile.problems[c.slug]?.parts?.[config.language] || [];
  modal(
    c.title,
    `<div class="row"><small>${c.topic} · ${config.language} · ${c.tier}</small>${starsHTML(stars(profile, c))}</div><p>${esc(c.task)}</p>
    ${
      c.example
        ? `<code class="example">${esc(c.example)}</code><h3>One approach</h3><p>${esc(c.insight)}</p>
    <div class="line"><span>Time ${c.time}</span><span>Space ${c.space}</span></div>`
        : `<small>LeetCode #${c.id} · ${c.program(config.language).lines.length} lines</small>`
    }
    <details><summary>Reference solution</summary><pre class="example" data-clarity-mask="true">${c
      .program(config.language)
      .lines.map((l) => syntax(l.raw))
      .join('\n')}</pre></details>
    <details><summary>Typing targets · ${lines.length}/${c.snippets[config.language].length} cleared</summary><div class="lines">${c.snippets[config.language].map((s, i) => `<code>${lines.includes(i) ? '✓ ' : '· '}${syntax(s)}</code>`).join('')}</div></details>
    <div class="line actionsStudy"><button id="saveProblem" class="btn"></button><button class="btn" id="study">${icon('book-open')} Untimed</button></div>
    <button class="primary full" id="drill">${icon('gamepad-2')} Practice this challenge</button>
    <a class="link" target="_blank" rel="noopener noreferrer" href="https://leetcode.com/problems/${c.slug}/">Open on LeetCode ${icon('arrow-right')}</a>`,
  );
  const labelSaved = () => {
    const saved = bookmarks.includes(c.slug);
    $('#saveProblem').innerHTML =
      icon(saved ? 'check' : 'book-marked') + (saved ? 'Saved' : 'Save problem');
    $('#saveProblem').setAttribute('aria-pressed', saved);
  };
  labelSaved();
  $('#saveProblem').onclick = () => {
    bookmarks = bookmarks.includes(c.slug)
      ? bookmarks.filter((s) => s !== c.slug)
      : [...bookmarks, c.slug];
    save('saved', bookmarks);
    labelSaved();
  };
  $('#study').onclick = () => study(c);
  $('#drill').onclick = () => drill(c.slug);
}
const metrics = (pairs) =>
  `<div class="metrics">${pairs.map(([label, value]) => `<div class="panel"><small>${label}</small><strong>${value}</strong></div>`).join('')}</div>`;
const percent = (r) => (r.accuracy === null ? '—' : r.accuracy + '%');
const stamp = (r) =>
  new Date(r.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const elapsedLabel = (s) =>
  s >= 3600
    ? Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm'
    : s >= 60
      ? Math.floor(s / 60) + 'm ' + (s % 60 ? (s % 60) + 's' : '')
      : s + 's';
const rate = (x, y) => (y ? (100 * x) / y : 0);
const weakKeys = (keys) =>
  Object.entries(keys)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([k, n]) => `<span><kbd>${k === ' ' ? 'Space' : esc(k)}</kbd> × ${n}</span>`)
    .join('');
function bar(label, num, den) {
  return `<div class="measure"><div class="row"><span>${label}</span><b>${percentOf(num, den)}</b></div>${meter(num, den)}<small>${count(num)} of ${count(den)}</small></div>`;
}
function quality(m) {
  return `<div class="quality">${bar('Correct keys', m.correct, m.correct + m.errors)}${bar('Cleared before timeout', m.cleared, m.cleared + m.missed)}${bar('Error-free clears', m.clean, m.cleared)}</div>`;
}
function historyList() {
  return `<h2>Recent rounds</h2><p>Select a round to see its full report.</p>
 <div class="panel history">${history.map((r, i) => `<button data-index="${i}"><div>${describe(r.config)}<small>${stamp(r)} · ${r.config.path || 'Rain'} · ${r.cleared} cleared · ${r.missed} missed</small></div><span>${r.wpm} WPM · ${percent(r)}</span><strong>${count(r.score)} pts</strong>${icon('chevron-right')}</button>`).join('')}</div>`;
}
function trend() {
  const field = $('#trendField').value;
  const items = [...history].reverse();
  const unit = { wpm: ' WPM', accuracy: '%', cleared: ' clears', score: ' pts' }[field];
  const max = field === 'accuracy' ? 100 : Math.max(1, ...items.map((r) => r[field]));
  $('#trend').innerHTML = items
    .map((r, i) => {
      const label = r[field] === null ? 'No attempts' : count(r[field]) + unit;
      return `<button data-trend="${items.length - 1 - i}" style="height:${Math.max(4, (90 * r[field]) / max)}%" aria-label="${stamp(r)} · ${label}" title="${label}"><span>${items.length <= 8 ? (r[field] ?? '—') : ''}</span></button>`;
    })
    .join('');
  all('[data-trend]').forEach((b) => {
    const item = history[b.dataset.trend];
    b.onmouseenter = b.onfocus = () =>
      ($('#trendNote').textContent =
        stamp(item) +
        ' · ' +
        describe(item.config) +
        ' · ' +
        (item[field] === null ? 'No keys' : count(item[field]) + unit));
    b.onclick = () => report(item);
  });
}
function topicRows(buckets, round = false) {
  const rows = Object.entries(buckets).sort((a, b) => b[1].cleared - a[1].cleared);
  return `<h2>By topic</h2><p>Open a topic to see each problem. Clear rate excludes snippets still on screen when time ran out.</p>
 <div class="byTopic">${rows
   .map(([topic, m]) => {
     const items = challenges.filter(
       (c) => c.topic === topic && (!round || buckets[topic].items[c.slug]),
     );
     const progress = summaryOf(profile, items);
     return `<details class="panel topicStats">
 <summary><span class="topicName">${topicIcon(topic)}<span>${topic}<small>${round ? m.cleared + ' cleared · ' + m.missed + ' missed' : quantity(m.games, 'round') + ' · ' + progress.mastered + '/' + items.length + ' mastered'}</small></span></span>
 <span><small>Accuracy</small>${keyAccuracy(m)}${meter(m.correct, m.errors + m.correct)}</span>
 <span><small>Clear rate</small>${completion(m)}${meter(m.cleared, m.cleared + m.missed)}</span>
 <span><small>Avg. clear</small>${meanTime(m)}</span>${icon('chevron-down')}</summary>
 <div class="inside">
 <p>${count(m.points)} points · ${m.cleared} cleared · ${m.clean} error-free · ${m.missed} missed · ${count(m.correct)} correct keys · ${quantity(m.errors, 'error')}</p>
 ${items
   .map((c) => {
     const stats = round ? m.items[c.slug] : profile.problems[c.slug];
     return `<button data-practice="${c.slug}" class="row practice">
 <span>${c.title}<small>${stats ? stats.cleared + ' cleared · ' + stats.missed + ' missed · ' + quantity(stats.errors, 'error') + ' · ' + keyAccuracy(stats) + ' accuracy · ' + meanTime(stats) + ' avg. clear' : 'No attempts yet'}</small></span>
 ${round ? '' : starsHTML(stars(profile, c))}${icon('arrow-right')}</button>`;
   })
   .join('')}
 </div></details>`;
   })
   .join('')}</div>`;
}
function attachPractice(lang) {
  all('[data-practice]').forEach((b) => (b.onclick = () => drill(b.dataset.practice, lang)));
}
function overview() {
  const p = profile;
  const list = Object.entries(p.problems)
    .filter(([, m]) => m.errors || m.missed)
    .sort((a, b) => b[1].errors + b[1].missed - a[1].errors - a[1].missed);
  const weakest = list[0];
  const scorePerGame = Math.round(p.score / p.games);
  return `${roadHeader()}
 ${metrics([
   ['Rounds', count(p.games)],
   ['Time played', elapsedLabel(p.seconds)],
   ['Average WPM', speed(p.correct, p.seconds)],
   ['Accuracy', keyAccuracy(p)],
 ])}
 <div class="breakdown">
 <article class="panel"><div class="row"><h2>Last ${history.length} ${history.length === 1 ? 'round' : 'rounds'}</h2>
 <select id="trendField" aria-label="Trend metric"><option value="wpm">WPM</option><option value="accuracy">Accuracy</option><option value="cleared">Clears</option><option value="score">Score</option></select></div>
 <div class="chart" id="trend"></div><div class="row"><small>Oldest</small><small>Latest</small></div><p id="trendNote">Select a bar for the full round report.</p></article>
 <article class="panel"><h2>Next practice</h2>
 ${weakest ? `<p><b>${find(weakest[0]).title}</b> has the most errors and misses combined. You missed ${quantity(weakest[1].missed, 'snippet')} and made ${quantity(weakest[1].errors, 'key error')}.</p>` : '<p>Try a new topic or aim for a perfect round with no key errors or timeouts.</p>'}
 ${Object.keys(p.keys).length ? `<small>Most frequently missed keys</small><div class="keys">${weakKeys(p.keys)}</div>` : ''}
 ${weakest ? `<button data-practice="${weakest[0]}" class="btn">Practice again ${icon('arrow-right')}</button>` : '<button data-page="challenges" class="btn">Explore map</button>'}</article></div>
 <h2>All-time performance</h2>
 <article class="panel">${quality(p)}
 <p>${quantity(p.completed || 0, 'program')} completed · ${quantity(p.cleared, 'clear')} · ${quantity(p.missed, 'miss', 'misses')} · ${quantity(p.errors, 'wrong key')} · ${quantity(p.flawless, 'perfect round')} · ${quantity(Object.keys(p.days).length, 'day')} played</p></article>
 ${metrics([
   ['Best score', count(record)],
   ['Avg. score', count(scorePerGame)],
   ['Fastest WPM', p.fastest],
   ['Longest streak', p.best],
 ])}
 <h2>By language</h2><div class="languages">${Object.entries(p.languages)
   .map(
     ([lang, m]) => `
 <article class="panel"><h3>${lang}</h3><p>${quantity(m.games, 'round')} · ${elapsedLabel(m.duration)} · ${speed(m.correct, m.duration)} WPM</p>${bar('Accuracy', m.correct, m.correct + m.errors)}<p>${m.cleared} cleared · ${m.missed} missed · ${quantity(m.errors, 'error')}</p></article>`,
   )
   .join('')}</div>`;
}
function stats() {
  const n = history.length;
  $('#other').innerHTML =
    `<div class="row heading"><h1>My stats</h1>${n ? '<button class="btn" id="clear">' + icon('trash-2') + ' Clear history</button>' : ''}</div>
 <p>${storageOK ? 'Progress stays in this browser. Totals include all saved play, including up to 30 detailed reports. Long sessions use more storage.' : 'Storage unavailable. Results may disappear on reload.'}</p>
 ${
   n
     ? `<div class="statsNav"><a href="#overview">Overview</a><a href="#topics">Topics</a><a href="#history">Rounds</a></div>
 <div id="overview">${overview()}</div><div id="topics">${topicRows(profile.topics)}</div>
 <div id="history">${historyList()}</div>`
     : `<div class="panel empty">${icon('chart-column')}<h2>No rounds yet</h2><p>Finish a round to see your speed, accuracy and scoring history.</p><button class="primary" data-page="play">Go to play</button></div>`
 }`;
  if (n) {
    all('.statsNav a').forEach(
      (a) =>
        (a.onclick = (e) => {
          e.preventDefault();
          $(a.hash).scrollIntoView();
        }),
    );
    $('#trendField').onchange = trend;
    trend();
    attachPractice();
  }
  all('[data-index]').forEach((b) => (b.onclick = () => report(history[b.dataset.index])));
  if (n)
    $('#clear').onclick = () => {
      modal(
        'Clear history?',
        `<p>This permanently removes the saved rounds, review queue, achievements, stars, XP and all statistics from this browser.</p><div class="line"><button id="cancel" class="btn">Cancel</button><button class="btn" id="confirm">Clear history</button></div>`,
      );
      $('#cancel').onclick = dismiss;
      $('#confirm').onclick = () => {
        record = 0;
        history = [];
        profile = fresh();
        save('progress', profile);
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
  const step = r.step || 5;
  const series = r.intervals.map((item, i) =>
    speed(item.correct, Math.min(step, duration - i * step)),
  );
  const peak = Math.max(1, ...series);
  const attempts = r.correct + r.errors;
  const keys = Object.entries(r.keys).sort((a, b) => b[1] - a[1]);
  const trouble = r.log
    .filter((item) => item.errors || item.status === 'missed')
    .sort((a, b) => b.errors - a.errors)[0];
  const sample = addRound(fresh(), r);
  const retrySet = mistakes(r);
  const groups = sample.topics;
  for (const [slug, problem] of Object.entries(sample.problems)) {
    const group = groups[find(slug).topic];
    group.items ||= {};
    group.items[slug] = problem;
  }
  const cleared = r.log
    .filter((e) => e.status === 'cleared')
    .sort((a, b) => a.end - a.start - (b.end - b.start));
  const sum = cleared.reduce((n, item) => n + item.end - item.start, 0);
  const delays = r.log
    .filter((item) => item.firstKey !== undefined)
    .map((item) => item.firstKey - item.start);
  const previous = history
    .slice(history.indexOf(r) + 1)
    .find(
      (item) => item.config.path === r.config.path && describe(item.config) === describe(r.config),
    );
  const compare = (a, b) =>
    a === b ? 'unchanged at ' + count(a) : (a > b ? '+' : '−') + Math.abs(a - b);
  const delta = previous
    ? `Compared with your last ${describe(r.config)} round, ${compare(r.wpm, previous.wpm)} WPM and ${compare(r.score, previous.score)} points.`
    : 'Finish another round with these settings to compare your pace and score.';
  const xp = r.xp ?? 0;
  const note = !attempts
    ? 'No keys attempted. Type the first character of any snippet to begin.'
    : trouble
      ? `Try ${find(trouble.slug).title} again. ${trouble.errors ? 'You made ' + trouble.errors + ' wrong keystroke' + (trouble.errors > 1 ? 's' : '') + ' on' : 'Time ran out on'} <code>${esc(trouble.text)}</code>.`
      : r.cleared
        ? 'No misses or wrong keys. Try a harder speed or a longer round.'
        : 'Keep practicing to clear a full snippet before time runs out.';
  $('#other').innerHTML = `<div class="row heading"><h1>Round summary</h1>
    <div class="line"><button class="btn" data-page="play">Change mode</button><button class="primary" id="again">${icon('rotate-ccw')} Play again</button></div></div>
    <p>${describe(r.config)} · ${r.config.path || 'Rain'} · ${stamp(r)} ${r.personalBest ? '<em>New best!</em>' : ''}</p>
    ${!storageOK ? '<p>Storage unavailable. Save this page before leaving if you need a copy.</p>' : ''}
    <article class="panel recap"><div class="row"><h2>${sample.flawless ? 'Perfect round!' : r.cleared ? quantity(r.cleared, 'snippet') + ' cleared' : 'Keep practicing'}</h2><div class="earned">${r.xp === undefined ? 'Archived round' : '+' + xp + ' XP'} ${r.stars ? ' · +' + r.stars + ' ★' : ''} ${r.newLevel ? ' · Level ' + r.newLevel + '!' : ''}</div></div><p>${delta}</p>${quality(sample)}</article>
    <div class="practiceRow">${retrySet.length ? `<button class="btn" id="retrySet">${icon('target')}Retry ${quantity(retrySet.length, 'block')}</button>` : ''}
    ${r.config.pace ? `<span>${r.wpm >= r.config.pace ? '✓ Pace reached' : 'Target ' + r.config.pace + ' WPM'} · ${Math.abs(r.wpm - r.config.pace)} WPM ${r.wpm >= r.config.pace ? 'ahead' : 'behind'}</span>` : ''}
    ${r.missed && r.hits ? `<span class="bad">× ${r.missed} missed · Auto-filled for 0 points</span>` : ''}
    ${r.victories ? `<span>${quantity(r.victories, 'boss', 'bosses')} defeated</span>` : ''}
    ${r.config.dailyDay != null && r.files.some(solved) ? '<span>✓ Daily solved</span>' : ''}</div>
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
      <article class="panel"><h2>Speed over time</h2><p>WPM in up to ${step}-second intervals · Peak ${Math.max(...series)} WPM</p>
      <div class="chart">${series.map((v, i) => `<button data-interval="${i}" style="height:${Math.max(3, (v / peak) * 90)}%" aria-label="${i * step} to ${Math.min(duration, (i + 1) * step)} seconds, ${v} WPM"></button>`).join('')}</div>
      <div class="row"><small>0s</small><small>${duration}s</small></div><p id="interval">Select a bar for its key and error counts.</p></article>
      <article class="panel"><h2>Keys to practice</h2><p>${note}</p>
      <div class="keys">${keys.map(([key, n]) => `<span><kbd>${key === ' ' ? 'Space' : esc(key)}</kbd> × ${n}</span>`).join('')}</div>
      ${keys.length ? '<small>Expected keys when you made a mistake.</small>' : ''}
      ${trouble ? `<button class="btn" id="retry">Practice ${find(trouble.slug).title} ${icon('arrow-right')}</button>` : ''}</article>
    </div>
    <article class="panel timing"><h2>Timing</h2>
    <p>${delays.length ? 'Your first correct key arrived ' + (delays.reduce((a, b) => a + b, 0) / delays.length).toFixed(2) + 's after a snippet appeared on average. This includes time spent on other targets. ' : ''}
    ${cleared.length ? 'You cleared snippets in ' + (sum / cleared.length).toFixed(2) + 's on average.' : 'No snippets cleared yet.'}</p>
    ${cleared.length ? `<div class="timingRow"><strong>Fastest</strong> <code>${esc(cleared[0].text)}</code><b>${(cleared[0].end - cleared[0].start).toFixed(2)}s</b></div>` : ''}
    ${cleared.length > 1 ? `<div class="timingRow"><strong>Slowest</strong> <code>${esc(cleared.at(-1).text)}</code><b>${(cleared.at(-1).end - cleared.at(-1).start).toFixed(2)}s</b></div>` : ''}</article>
    ${r.files ? `<div class="row programResults panel"><div><h3>${quantity(r.files.filter(solved).length, 'program')} completed</h3><small>${r.files.filter((f) => f.complete && f.missed).length} auto-filled · ${r.files.filter((f) => f.skipped).length} skipped · ${r.files.filter((f) => !f.complete && !f.skipped).length} in progress</small></div><button class="btn" id="reopen">${icon('code-xml')}View files</button></div>` : ''}
    ${topicRows(groups, true)}
    <h2>Snippet breakdown</h2><p>Times run from appearance to clear or drop. Unfinished snippets at the end are marked “remaining” and carry no penalty.</p>
    <div class="panel scroll"><table><thead><tr><th>Code</th><th>Mode</th><th>Challenge</th><th>Result</th><th>Keys</th><th>Errors</th><th>Time</th><th>Points</th></tr></thead><tbody>
    ${r.log.map((item) => `<tr><td><code>${syntax(item.text)}</code></td><td>${item.mode || r.config.path || 'Rain'}</td><td><button class="link" data-drill="${item.slug}">${find(item.slug).title}</button></td><td class="${item.status}">${item.status}</td><td>${item.progress}/${item.text.length}</td><td>${item.errors}</td><td>${((item.end ?? duration) - item.start).toFixed(1)}s</td><td>${item.points}${item.bonus ? ' (bonus)' : ''}</td></tr>`).join('')}</tbody></table></div>`;
  if (retrySet.length) $('#retrySet').onclick = () => workout('Retry mistakes', retrySet);
  if (r.files)
    $('#reopen').onclick = () =>
      reviewFiles(
        r.files,
        language,
        r.log,
        Math.max(
          0,
          r.files.findLastIndex((f) => f.complete),
        ),
      );
  attachPractice(language);
  $('#again').onclick = () => {
    const { path, playlist, dailyDay, pace, motion, ...rest } = r.config;
    if (!playlist && dailyDay == null) Object.assign(config, defaults, rest);
    start(Object.hasOwn(modes, path) ? path : prefs.path, undefined, {
      ...rest,
      playlist,
      dailyDay,
    });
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
            `${i * step}–${Math.min(duration, (i + 1) * step)}s · ${series[i]} WPM · ${item.correct} correct · ${item.errors} errors · ${item.cleared} cleared · ${item.missed} missed`;
        };
  });
}
let bookmarks = read('saved', []).filter((s) => bySlug.has(s));
const keyName = (k) => (k === ' ' ? 'Space' : k);
function pickWorld() {
  modal(
    'Choose a theme',
    `<div id="themes">${worlds.map((w) => `<button data-scene="${w}" aria-pressed="${w === prefs.world}"><span>${scene(w)}</span>${w}${prefs.world === w ? icon('check') : ''}</button>`).join('')}</div>`,
  );
  all('[data-scene]').forEach(
    (b) =>
      (b.onclick = () => {
        prefs.world = b.dataset.scene;
        preferences();
        dismiss();
        sessionBar();
      }),
  );
}
function playDaily() {
  const date = dayNumber(),
    c = daily(date);
  modal(
    'Daily challenge',
    `<p>${new Date().toLocaleDateString(undefined, { dateStyle: 'long' })} · ${profile.dailyWins?.[date] ? 'Solved ✓' : 'New problem every day'}</p>
 <h3>${c.title}</h3><small>${c.topic} · ${c.tier}</small><p>${esc(c.task)}</p>
 <p>Finish one full file without a missed block to earn today's check. Try as many times as you like.</p>
 <small>${config.language} · ${prefs.path} · ${config.level} · ${clock(config.duration)}</small>
 <button class="primary full" id="runDaily">${icon('play')}Play daily</button><button class="btn full" id="dailyStudy">Study without a timer</button>`,
  );
  $('#runDaily').onclick = () =>
    start(prefs.path, [c.slug], { dailyDay: date, slug: c.slug, topic: '', route: '' });
  $('#dailyStudy').onclick = () => study(c);
}
function study(c) {
  workout(
    c.title,
    c.program(config.language).tasks.map((t) => card(c.slug, t.index, config.language)),
  );
}
// Unscored, locally checked practice. Typed input is discarded on every key.
function workout(name, items) {
  if (!items.length) return;
  let i = 0,
    n = 0,
    errors = 0,
    clean = 0,
    correct = 0,
    wrong = 0;
  modal(name, `<p>Untimed · ${items[0].language} · No score or XP</p><div id="workout"></div>`);
  const root = $('#workout');
  function next() {
    if (i === items.length) {
      root.innerHTML = `<h3>Practice complete</h3><p>${clean} of ${i} blocks error-free · ${percentOf(correct, correct + wrong)} accuracy · ${quantity(wrong, 'error')}</p><button class="btn full" id="redo">Repeat set</button><button class="primary full" id="endWorkout">Done</button>`;
      $('#redo').onclick = () => workout(name, items);
      $('#endWorkout').onclick = dismiss;
      $('#endWorkout').focus();
      return;
    }
    const c = items[i],
      problem = find(c.slug),
      line = problem.program(c.language).tasks[c.index].line;
    root.innerHTML = `<div class="row"><strong>${problem.title}</strong><small>${i + 1}/${items.length}</small></div>
    ${meter(i, items.length)}<p>Line ${line + 1} · Type the highlighted code</p>
    <div class="studyBox"><code id="exercise"></code><input aria-label="Type this block" id="exerciseInput" autocapitalize="off" autocomplete="off" spellcheck="false" autocorrect="off" data-clarity-mask="true"></div>
    <p id="exerciseHint" role="status">Match spaces, punctuation and case.</p>`;
    const field = $('#exerciseInput');
    const paint = () =>
      ($('#exercise').innerHTML =
        '<b>' +
        esc(c.text.slice(0, n)) +
        '</b><u>' +
        esc(c.text[n] || '') +
        '</u>' +
        esc(c.text.slice(n + 1)));
    function press(key) {
      if (key !== c.text[n]) {
        wrong++;
        errors++;
        fx.wrong();
        $('#exerciseHint').textContent = 'Expected ' + keyName(c.text[n]) + ' · Try again';
        return;
      }
      correct++;
      n++;
      fx.hit();
      $('#exerciseHint').textContent = wrong ? quantity(wrong, 'error') : 'Keep going!';
      if (n < c.text.length) {
        paint();
        return;
      }
      if (!errors) clean++;
      grade(profile, c, !errors);
      save('progress', profile);
      fx.clear($('#exercise'), clean);
      i++;
      n = errors = 0;
      next();
    }
    field.onkeydown = (e) => {
      if (e.key.length === 1 && !e.metaKey && !e.altKey && !e.ctrlKey && !e.isComposing) {
        e.preventDefault();
        if (!e.repeat) press(e.key);
      }
    };
    field.oninput = (e) => {
      field.value = '';
      if (e.inputType === 'insertText' && e.data?.length === 1) press(e.data);
    };
    field.onpaste = field.ondrop = (e) => e.preventDefault();
    paint();
    field.focus();
  }
  next();
}
function goalForm() {
  modal(
    'Practice goals',
    `<p>Your pace target sets the orange car’s speed in Race and the marker under live WPM in every mode.</p>
  <form id="goalForm"><div class="timeFields">
  <label>Target WPM<input id="paceGoal" type="number" min="5" max="250" value="${prefs.pace}" required></label>
  <label>Minutes per day<input id="dayGoal" type="number" min="1" max="180" value="${prefs.goal}" required></label></div>
  <button class="primary full">Save goals</button></form>`,
  );
  $('#goalForm').onsubmit = (e) => {
    e.preventDefault();
    prefs.pace = Number($('#paceGoal').value);
    prefs.goal = Number($('#dayGoal').value);
    preferences();
    dismiss();
    if (page === 'train') training();
  };
}
function training() {
  const today = dayNumber(),
    lang = config.language;
  const playable = bookmarks.filter((s) => find(s).available.includes(lang));
  const { days, seconds, streak } = activity(profile);
  const deck = reviews(profile, lang),
    due = deck.filter((x) => x.due <= today);
  const keys = accuracyKeys(profile, lang);
  const weak = keys
    .filter((k) => k.bad)
    .slice(0, 3)
    .map((k) => k.key);
  const badges = trophies(profile);
  const recent = history.find((r) => r.config.language === lang && mistakes(r).length);
  const missed = recent ? mistakes(recent) : [];
  const dailyTask = daily();
  const next = deck.find((c) => c.due > today);
  const when = next ? quantity(next.due - today, 'day') : '';
  const action = (id, txt, disabled = false) =>
    `<button id="${id}" class="btn" ${disabled ? 'disabled' : ''}>${txt}${icon('arrow-right')}</button>`;
  $('#other').innerHTML =
    `<div class="row heading"><h1>Training room</h1><select aria-label="Practice language" id="trainLanguage">${languages.map((l) => `<option ${lang === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
 <div class="training">
 <article class="panel today"><small>${icon('calendar-days')} DAILY CHALLENGE ${profile.dailyWins?.[today] ? ' · SOLVED ✓' : ''}</small><h2>${dailyTask.title}</h2>
 <p>${dailyTask.topic} · ${dailyTask.tier} · ${lang}</p><button class="primary" id="todayPlay">${icon('play')} Play daily</button></article>
 <article class="panel habit"><div class="row"><h2>Daily goal</h2><button class="link" id="goals">${icon('settings-2')} Edit goals</button></div>
 <p>${clock(seconds)} / ${prefs.goal} min · ${prefs.pace} WPM target · ${streak}-day streak</p>
 ${meter(Math.min(seconds, prefs.goal * 60), prefs.goal * 60)}
 <div class="week">${Array.from({ length: 7 }, (_, i) => {
   const d = today + i - 6,
     time = days[d] || 0;
   const date = new Date(d * 86400000);
   return `<div class="${time >= prefs.goal * 60 ? 'met' : time ? 'activeDay' : ''}" title="${date.toISOString().slice(0, 10)} · ${clock(time)}"><small>${date.toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' })}</small><b>${time >= prefs.goal * 60 ? '✓' : time ? clock(time) : '–'}</b></div>`;
 }).join('')}</div></article></div>
 <h2 class="subhead">Practice in ${lang}</h2>
 <div class="training blocks">
 <article class="panel"><h3>${icon('history')} Spaced review</h3>
 <p>${due.length} due now · ${deck.length} in queue${when ? ' · Next in ' + when : ''}. Review clean blocks after 1, 3 and 7 days. Errors bring them back today.</p>
 ${action('dueNow', 'Review due blocks', !due.length)}</article>
 <article class="panel"><h3>${icon('target')} Fix mistakes</h3><p>${missed.length ? quantity(missed.length, 'block') + ' from ' + stamp(recent) + '. Repeat exactly what you missed or mistyped.' : 'After a round with mistakes, those exact blocks appear here.'}</p>${action('fixLast', 'Retry mistakes', !missed.length)}</article>
 <article class="panel"><h3>${icon('book-open')} Untimed practice</h3><p>Practice a whole program at your own speed. Choose any problem in Challenges or start here.</p>${action('untimed', 'Study ' + (config.slug ? 'selected file' : 'daily file'))}</article>
 </div>
 <article class="panel keyPanel"><div class="row"><h2>Key accuracy</h2>${action('keyDrill', 'Train weak keys', !weak.length)}</div>
 <p>${weak.length ? 'Most errors on ' + weak.map((k) => '<kbd>' + esc(keyName(k)) + '</kbd>').join(' ') + '. Select a key for a focused drill.' : 'Type a timed round to see accuracy for each character. Select any key below to train it.'}</p>
 <div class="keyGrid">${keys.map((k, i) => `<button data-key-index="${i}" class="${k.accuracy >= 95 ? 'steady' : k.accuracy >= 80 ? 'mid' : 'weak'}" title="${k.good} correct · ${k.bad} errors"><b>${esc(keyName(k.key))}</b><small>${k.accuracy}%</small></button>`).join('') || '<small>No recorded keys for this language yet.</small>'}</div></article>
 <article class="panel shelf"><div class="row"><h2>Saved problems · ${bookmarks.length}</h2>${action('playSaved', 'Play saved', !playable.length)}</div>
 <p>${bookmarks.length ? playable.length + ' of ' + bookmarks.length + ' available in ' + lang + '.' : 'Save a problem from Challenges.'} Play in shuffled order with your current timer and game mode.</p>
 <div class="savedList">${bookmarks.map((s) => `<div class="row"><button data-open="${s}">${find(s).title}${playable.includes(s) ? '' : ' · Change language'}</button><button data-unsave="${s}" aria-label="Remove ${find(s).title}">${icon('x')}</button></div>`).join('')}</div>
 ${!bookmarks.length ? '<button data-page="challenges" class="link">Browse challenges →</button>' : ''}</article>
 <h2 class="subhead">Achievements · ${badges.filter((b) => b[2] >= b[3]).length}/${badges.length}</h2><div class="training blocks badges">${badges.map(([title, hint, n, goal, mark]) => `<article class="panel ${n >= goal ? 'unlocked' : ''}"><h3>${icon(mark)}${title}</h3><p>${hint} · ${n >= goal ? 'Earned' : n + '/' + goal}</p>${meter(Math.min(n, goal), goal)}</article>`).join('')}</div>`;
  $('#trainLanguage').onchange = (e) => {
    selectLanguage(e.target.value);
    training();
  };
  $('#todayPlay').onclick = playDaily;
  $('#goals').onclick = goalForm;
  $('#dueNow').onclick = () => workout('Spaced review', due);
  $('#fixLast').onclick = () => workout('Retry mistakes', missed);
  $('#untimed').onclick = () => study(find(config.slug) || dailyTask);
  $('#keyDrill').onclick = () => workout('Weak key workout', keyLesson(lang, weak));
  all('[data-key-index]').forEach(
    (b) =>
      (b.onclick = () => {
        const k = keys[b.dataset.keyIndex];
        workout('Practice ' + esc(keyName(k.key)), keyLesson(lang, [k.key]));
      }),
  );
  all('[data-open]').forEach((b) => (b.onclick = () => details(find(b.dataset.open))));
  all('[data-unsave]').forEach(
    (b) =>
      (b.onclick = () => {
        bookmarks = bookmarks.filter((s) => s !== b.dataset.unsave);
        save('saved', bookmarks);
        training();
      }),
  );
  $('#playSaved').onclick = () =>
    start(prefs.path, undefined, { playlist: playable, topic: '', route: '', slug: '' });
}

navigate('play');
