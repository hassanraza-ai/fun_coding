// Original layered SVG scenes. Keep the same arrangement on every visit.
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const rand = (i) => Math.abs(Math.sin(37 * i + 67) * 995.27) % 1;
const group = (x, y, s, svg) => `<g transform="translate(${x} ${y}) scale(${s})">${svg}</g>`;
const gradient = (id, ...colors) =>
  `<linearGradient x2="0%" y2="100%" id="${id}">${colors.map((c, i) => `<stop offset="${(i * 100) / (colors.length - 1)}%" stop-color="${c}"/>`).join('')}</linearGradient>`;
const background = (id) => `<rect width="1200" height="500" fill="url(#${id})"/>`;
const wrap = (art) =>
  `<svg viewBox="0 0 1200 500" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art}</svg>`;
function pine(i, x, y, color) {
  return group(
    x,
    y,
    0.25 + rand(i) * 0.85,
    `<path fill="${color}" d="M-3 4V-22l-24 2 13-26-9 2 16-28-9 1 17-40 15 41-7-1 12 26-7-2 14 28-25-4V4Z"/>`,
  );
}
function summit() {
  return wrap(`<defs>${gradient('dawn', '#a7ccc8', '#f6deb3', '#feb796')}${gradient('lake', '#8cb4a4', '#d6e0bc', '#4e9995')}</defs>
 ${background('dawn')}
 <circle cx="752" cy="211" r="120" fill="#fff3c4" opacity=".32"/><circle cx="752" cy="211" r="88" fill="#fff7cf"/>
 <g class="cloudbank" fill="#fff7dc" opacity=".47">${repeat(19, (i) => `<ellipse cx="${i * 69}" cy="${60 + rand(i) * 146}" rx="${40 + rand(i + 7) * 145}" ry="${3 + rand(i + 21) * 7}"/>`)}</g>
 <path fill="#a7a88f" d="M0 232L135 164 189 206 274 189 336 208 441 113 524 200 541 191 678 277 837 146 952 236 1056 191 1200 237V405H0Z"/>
 <path fill="#577a7a" d="M0 209L214 270 320 221 356 224 421 190 532 67 636 174 671 170 785 280 932 167 967 179 1053 115 1200 210V358H0Z"/>
 <path fill="#fdf2cc" d="M394 205L532 67 636 174 671 170 726 224 667 185 651 214 621 181 594 187 552 130 549 174 511 124 474 182 476 149 438 191Z"/>
 <path fill="#244f58" opacity=".7" d="M532 67L455 262 512 209 484 263 641 327H192L420 201 441 202 475 155 460 200 510 124Z"/>
 <path fill="#346968" d="M0 281Q160 207 448 309T993 247L1200 216V357H0Z"/>
 <rect y="337" width="1200" height="163" fill="url(#lake)"/>
 <g class="ripples" fill="#fffadc">${repeat(75, (i) => `<rect x="${345 + 710 * rand(i)}" y="${342 + 155 * rand(i + 20)}" width="${rand(i + 37) * 64}" height="2" opacity="${rand(i + 12)}"/>`)}</g>
 ${[0, 1]
   .map(
     (
       side,
     ) => `<g transform="${side ? 'translate(1200 0) scale(-1 1)' : ''}"><path fill="#1b5051" d="M0 270L236 351 528 389 0 400Z"/>
 ${repeat(38, (i) => pine(i + side * 43, i * 13, 307 + Math.sin(i / 26) * 82, '#1b5051'))}
 <path fill="#123438" d="M0 323Q200 446 398 464L544 500H0Z"/>${repeat(20, (i) => pine(i * 7, i * 22, 395 + i * 6, '#123438'))}
 </g>`,
   )
   .join('')}
 <g fill="none" stroke="#214948" stroke-width="3" class="birds">${repeat(6, (i) => group(665 + rand(i) * 196, 130 + rand(i + 11) * 90, 0.4 + rand(i + 5), '<path d="M-13 -5Q-4 -5 0 0Q7 -7 14 -6"/>'))}</g>`);
}
function reef() {
  const fish =
    '<path d="M-15 0L-24-9V9ZM-15 0Q1-16 16 0Q1 16-15 0Z"/><circle cx="9" cy="0" r="1.4" fill="#041430"/>';
  const coral = (n, color) =>
    group(
      0,
      0,
      n,
      `<g stroke="${color}" stroke-linecap="round" fill="none"><path stroke-width="8" d="M0 0q2-19 -7-37t8-49M-4 -23Q15 -29 15 -59M-8 -39Q-30 -44 -23 -68"/><path stroke-width="4" d="M-19 -53L-35 -61M-3 -74L-12 -92M15 -48L26 -60 24 -72M-7 -50L4 -62 5 -70"/></g>`,
    );
  return wrap(`<defs>${gradient('deep', '#218caa', '#104275', '#101e49', '#091434')}</defs>${background('deep')}
 <g class="beams" fill="#73f7f8">${repeat(20, (i) => `<path opacity="${0.02 + 0.08 * rand(i)}" d="M${75 * i} 0h${36 * rand(i + 21)}l-265 500h-105Z"/>`)}</g>
 <g opacity=".27" fill="#071a40">${repeat(32, (i) => `<ellipse cx="${45 * i}" cy="520" rx="${rand(i) * 74 + 14}" ry="${70 + rand(i + 43) * 215}"/>`)}</g>
 <g fill="#68cfde" class="school">${repeat(15, (i) => group(245 + 640 * rand(i), 176 + 185 * rand(i + 13), 0.37 + 0.49 * rand(i + 34), fish))}</g>
 <g class="jellies">${repeat(6, (i) => group(165 + i * 183, 100 + rand(i + 11) * 256, 0.4 + rand(i + 55) * 0.7, `<g opacity=".8"><path fill="#f7bbff" d="M-34 0C-36 -53 36 -53 34 0Q30 11 20 2Q10 11 0 3Q-9 11-18 2Q-28 11-34 0"/><path fill="#fff5fa" d="M-23-10Q-18-38 11-27Q-12-25-23-10"/><g stroke="#ffbaf8" fill="none" stroke-width="2">${repeat(5, (k) => `<path d="M${k * 10 - 20} 2q-8 15 0 25t-3 ${23 + rand(k) * 20}"/>`)}</g></g>`))}</g>
 <path d="M0 279Q296 478 672 455T1200 286V500H0" fill="#081533"/>
 ${repeat(45, (i) => group(i * 28, 475 - 110 * Math.pow(Math.abs(22 - i) / 22, 2) + rand(i) * 73, 0.35 + rand(i + 102) * 0.9, coral(0.92, ['#1f6295', '#3cb1bb', '#9756ad', '#ed799e', '#6553a6'][i % 5])))}
 <path d="M0 410Q515 580 1200 408V500H0Z" fill="#081332"/>
 <g fill="none" stroke="#bcfaff" opacity=".4">${repeat(50, (i) => `<circle class="bubble" style="animation-delay:-${rand(i) * 15}s" cx="${1200 * rand(i + 2)}" cy="${150 + 350 * rand(i + 32)}" r="${2 + 4 * rand(i + 3)}"/>`)}</g>`);
}
function terminal() {
  return wrap(`<defs>${gradient('sky', '#031319', '#094539', '#061219')}${gradient('orb', '#d9ff9c', '#17f89a', '#07a59e')}<clipPath id="disk"><circle cx="606" cy="268" r="167"/></clipPath></defs>
 ${background('sky')}
 ${repeat(57, (i) => `<path fill="#a4ffd1" d="M${rand(i) * 1200} ${rand(i + 13) * 260}h3v3h-3Z"/>`)}
 <g clip-path="url(#disk)">${background('orb')}${repeat(13, (i) => `<rect y="${160 + i * 16}" width="1200" height="${2 + i * 0.53}" fill="#0a3433"/>`)}</g>
 ${['#095148', '#042933', '#05131d']
   .map(
     (color, j) =>
       `<g fill="${color}">${repeat(28, (i) => {
         const y = Math.floor(
           322 -
             50 * rand(i + 45 * j) -
             (1.3 - j * 0.21) * Math.abs(i - 14) * 12 * rand(i * 9 + 33 * j) +
             j * 22,
         );
         return group(
           i * 46 - 34,
           y,
           1,
           `<path stroke="#20b990" stroke-width="1.2" d="M0 365V10H7V1H37V18H54V365ZM22 0V-24"/>${repeat(9, (n) => `<path stroke="#41ffc1" opacity="${rand(n + i)}" stroke-width="3" d="M12 ${21 + 9 * n}h6m6 0h4m5 0h5"/>`)}`,
         );
       })}</g>`,
   )
   .join('')}
 <rect width="1200" height="147" y="353" fill="#030f17"/><g stroke="#0fac7b" fill="none" stroke-width="1.6">${repeat(35, (i) => `<path d="M${(i - 17) * 44 + 600} 354L${(i - 17) * 152 + 600} 505"/>`)}${repeat(10, (i) => `<path d="M0 ${354 + i * i * 1.85}H1200"/>`)}</g>
 <path class="scanbeam" stroke="#63ffc6" stroke-width="3" d="M0 354H1200"/>`);
}
const scenes = { Summit: summit, Reef: reef, Terminal: terminal };
export const worlds = ['Sunset', ...Object.keys(scenes), 'Moonlight', 'Jade', 'Arcade'];
const cache = new Map();
export function scene(name) {
  if (!Object.hasOwn(scenes, name)) return '';
  if (!cache.has(name)) cache.set(name, scenes[name]());
  return cache.get(name);
}
