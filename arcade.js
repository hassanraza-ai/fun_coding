import { mosaicPieces } from './program.js';
import { memoryHidden, bossDamage, raceTime } from './game.js';
const vehicle = `<svg viewBox="0 0 72 32" fill="currentColor"><path d="M4 13h15L29 3h19l13 12 8 2v9H4z"/><path fill="#14253a" d="M24 13l8-8h6v8zm18 0V5h5l9 8z"/><path fill="#ffdb76" d="M62 17h7v4h-7z"/><path stroke="#fff" stroke-width="2" d="M21 18h29"/><g fill="#e5eaf5" stroke="#171529" stroke-width="4"><circle cx="17" cy="25" r="5"/><circle cx="55" cy="25" r="5"/></g></svg>`;
const robot = `<svg class="guardian" viewBox="0 0 150 110" stroke="#200f31" stroke-width="4" stroke-linejoin="round">
 <g fill="#9b6ee5"><path d="M50 29L18 5l4 30 23 14M100 29l32-24-4 30-23 14"/><path d="M35 25L49 13h52l14 12v47L98 90H52L35 72Z"/>
 <path d="M16 54l14-8 3 36-9 13L7 79zM134 54l-14-8-3 36 9 13 17-16z"/></g>
 <path fill="#edbbff" d="M36 27l14-13h50l14 13L75 39z" stroke="none"/>
 <path fill="#231631" d="M43 38l32 8 32-8v23L75 78 43 61z"/>
 <path fill="#ff6b70" class="eyes" stroke="none" d="M49 46l21 7-8 7-13-6zM101 46l-21 7 8 7 13-6z"/>
 <path fill="#ffc355" d="M75 15l9 11-9 12-9-12zM65 87l10 17 10-17z"/>
</svg>`;
const html = {
  Race: `<div class="track"><div class="lane player"><i>${vehicle}</i></div><div class="lane ghost"><i>${vehicle}</i></div></div>`,
  Boss: `<div class="battle">${robot}<div class="hp"><i></i></div></div>`,
  Memory: `<div class="shutters">${'<i></i>'.repeat(10)}</div><button class="peek" type="button">Reveal · Tab</button>`,
  Mosaic: `<div class="tiles"></div>`,
};
export function drawArcade(stage, game, escape, motion) {
  const e = game.live[0],
    mode = game.mode;
  const id = mode + e.id;
  const fresh = stage.dataset.id !== id;
  const sameBoss = mode === 'Boss' && stage.dataset.id?.startsWith('Boss');
  if (fresh) {
    stage.dataset.id = id;
    stage.parentNode.dataset.play = mode;
    if (!sameBoss)
      stage.innerHTML = '<div class="arcTitle"><b>' + mode + '</b><span></span></div>' + html[mode];
    if (mode === 'Mosaic') {
      stage.querySelector('.tiles').style.setProperty('--tileLength', e.text.length);
      stage.querySelector('.tiles').innerHTML = e.order
        .map((i) => `<button data-tile="${i}"><small>${i + 1}</small><code></code></button>`)
        .join('');
    }
  }
  const time = game.elapsed - e.start;
  const label = stage.querySelector('.arcTitle span');
  const tell = (text) => {
    if (label.textContent !== text) label.textContent = text;
  };
  if (mode === 'Race') {
    const race = raceTime(e, game.config.pace);
    tell('Beat ' + game.config.pace + ' WPM · +30');
    stage.querySelector('.player i').style.left = (e.progress * 100) / e.text.length + '%';
    stage.querySelector('.ghost i').style.left = Math.min(1, time / race) * 100 + '%';
    stage.querySelector('.track').classList.toggle('lost', time > race);
  } else if (mode === 'Boss') {
    const max = 45 + Math.min(5, game.victories) * 5;
    const hp = Math.max(0, game.hp - bossDamage(e));
    tell(
      'Lv ' +
        (game.victories + 1) +
        '  ·  ' +
        hp +
        ' HP  ·  ' +
        (hp ? 'Finish to strike' : 'Clear to defeat'),
    );
    stage.querySelector('.hp i').style.width = (100 * hp) / max + '%';
    const guardian = stage.querySelector('.guardian');
    if (motion && guardian.dataset.hits !== String(game.correct)) {
      guardian.animate(
        [
          { filter: 'brightness(2.5)', translate: '4px -2px' },
          { filter: 'brightness(1)', translate: '0 0' },
        ],
        180,
      );
    }
    guardian.dataset.hits = game.correct;
  } else if (mode === 'Memory') {
    const hidden = memoryHidden(e, game.elapsed);
    const peek = stage.querySelector('.peek');
    peek.hidden = !hidden;
    stage.querySelector('.shutters').classList.toggle('covered', hidden);
    tell(
      e.peek
        ? 'Revealed · finish the block'
        : hidden
          ? 'Type from memory'
          : 'Memorize · ' + Math.ceil(e.life * 0.32 - time) + 's',
    );
  } else if (mode === 'Mosaic') {
    tell('Type tiles in any order · Tab to switch');
    const key = [e.id, e.tile, e.progress].join(':');
    if (stage.dataset.tiles === key && !fresh) return;
    stage.dataset.tiles = key;
    for (const button of stage.querySelectorAll('[data-tile]')) {
      const t = e.tiles[+button.dataset.tile],
        done = t.progress === t.text.length;
      button.disabled = done;
      button.setAttribute('aria-pressed', +button.dataset.tile === e.tile);
      button.querySelector('code').innerHTML =
        '<b>' +
        escape(t.text.slice(0, t.progress)) +
        '</b>' +
        escape(t.text.slice(t.progress).replaceAll(' ', '·'));
    }
  }
}
export function tileText(e, escape) {
  return e.tiles
    .map(
      (t) =>
        '<b>' + escape(t.text.slice(0, t.progress)) + '</b>' + escape(t.text.slice(t.progress)),
    )
    .join('');
}

// The launch screen previews the selected mechanic without starting a round.
export function showcase(mode, example, syntax) {
  const chip = (code, extra = '') => `<span class="chip preview ${extra}">${syntax(code)}</span>`;
  const title = chip(example);
  const illustration = {
    Race: html.Race + title,
    Boss: html.Boss + title,
    Memory: `<div class="shutters">${'<i></i>'.repeat(10)}</div>${chip(example, 'remember')}${chip('•'.repeat(example.length), 'obscured')}`,
    Mosaic:
      '<div class="sampleRow">' +
      mosaicPieces(example)
        .map(
          (piece, n) =>
            `<div class="preview chip sampleTile" style="--delay:${n * 0.7}s"><small>${n + 1}</small>${syntax(piece.replaceAll(' ', '·'))}</div>`,
        )
        .reverse()
        .join('') +
      '</div>',
  };
  return `<div class="demo demo${mode}" aria-hidden="true">${illustration[mode]}</div>`;
}
