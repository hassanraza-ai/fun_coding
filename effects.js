import { sprite } from './sprite.js';

// A shuffled bag plays every sample once before repeating. Never repeat at the seam.
export const clicks = Object.keys(sprite).slice(0, 26);
export function randomBag(items) {
  let bag = [],
    last;
  return () => {
    if (!bag.length) {
      bag = [...items];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.at(-1) === last) bag.reverse();
    }
    return (last = bag.pop());
  };
}
export const paths = ['Rain', 'Drift', 'Rise', 'Portals'];
export const choosePath = randomBag(paths);
export const entrance = randomBag(['bloom', 'slide', 'fold', 'blink']);

export function effects(prefs) {
  let context, buffer, master;
  const bytes = fetch('./assets/interface.wav')
    .then((r) => r.arrayBuffer())
    .catch(() => null);
  const click = randomBag(clicks),
    type = randomBag(clicks);
  const rolls = randomBag(['confirmation_001', 'confirmation_002', 'confirmation_003']);
  function volume() {
    if (master) master.gain.value = prefs.sound ? prefs.volume / 100 : 0;
  }
  function emit(name, gain = 1, rate = 1) {
    if (!prefs.sound || !prefs.volume || !window.AudioContext) return;
    try {
      if (!context) {
        context = new AudioContext();
        master = context.createGain();
        master.connect(context.destination);
        volume();
        buffer = bytes.then((data) => data && context.decodeAudioData(data)).catch(() => null);
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
      const at = performance.now();
      buffer.then((decoded) => {
        if (!decoded || !prefs.sound || performance.now() - at > 400) return;
        const [start, length] = sprite[name];
        const node = context.createBufferSource(),
          level = context.createGain();
        node.buffer = decoded;
        node.playbackRate.value = rate;
        level.gain.value = gain;
        node.connect(level).connect(master);
        node.start(0, start / 24000, length / 24000);
      });
    } catch {
      /* Silent mode if Web Audio is unavailable. */
    }
  }
  function burst(x, y, parent, amount, success = false) {
    if (!prefs.motion || !prefs.particles) return;
    for (let i = 0; i < amount; i++) {
      const bit = document.createElement('i');
      bit.className = 'spark';
      const angle = ((i + Math.random()) * 2 * Math.PI) / amount;
      const d = (success ? 70 : 33) * (0.55 + Math.random());
      bit.style.cssText = `left:${x}px;top:${y}px;background:${['#ff8359', '#ffda84', '#fff', success ? '#64ffd4' : '#cba0ff'][i % 4]}`;
      parent.append(bit);
      const anim = bit.animate(
        [
          { transform: 'scale(1)', opacity: 1 },
          {
            transform: `translate(${d * Math.cos(angle)}px,${d * Math.sin(angle) + 8}px) rotate(135deg) scale(.3)`,
            opacity: 0,
          },
        ],
        { duration: success ? 515 : 310, easing: 'ease-out' },
      );
      anim.onfinish = () => bit.remove();
    }
  }
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target.closest('button, input[type=checkbox],summary');
      if (!el || el.disabled) return;
      if (el.id !== 'sound' && el.id !== 'pref-sound') emit(click(), 0.74);
      const bounds = el.getBoundingClientRect();
      const x = e.detail ? e.clientX : bounds.x + bounds.width / 2;
      const y = e.detail ? e.clientY : bounds.y + bounds.height / 2;
      if (!el.closest('dialog')) burst(x, y, document.body, 7);
      if (prefs.motion)
        el.animate([{ scale: '.94' }, { scale: '1.025', offset: 0.6 }, { scale: '1' }], {
          duration: 230,
          easing: 'ease-out',
        });
    },
    true,
  );
  document.addEventListener('change', (e) => {
    if (e.target.matches('select')) emit(click(), 0.74);
  });
  return {
    volume,
    click: () => emit(click(), 0.74),
    hit: () => {
      if (prefs.keys) emit(type(), 0.22, 1.3);
    },
    wrong: () => emit('error_001', 0.47),
    missed: () => emit('minimize_002', 0.58),
    finish: () => emit('maximize_002', 0.76),
    clear(el, streak) {
      emit(rolls(), 0.56, 1 + Math.min(streak, 10) * 0.035);
      if (!el) return;
      const r = el.getBoundingClientRect();
      burst(r.x + r.width / 2, r.y + r.height / 2, document.body, 20, true);
    },
  };
}
