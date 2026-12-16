import { sprite } from './sprite.js?v=2';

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

export const entrance = randomBag(['bloom', 'slide', 'fold', 'blink']);

export function effects(prefs) {
  let context, buffer, master;
  const bytes = fetch('./assets/interface.wav?v=2')
    .then((r) => r.arrayBuffer())
    .catch(() => null);
  const click = randomBag(clicks);
  const press = () => emit(click(), 0.74);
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
      if (el.id !== 'sound' && el.id !== 'pref-sound') press();
      const bounds = el.getBoundingClientRect();
      const x = e.detail ? e.clientX : bounds.x + bounds.width / 2;
      const y = e.detail ? e.clientY : bounds.y + bounds.height / 2;
      const surface = el.closest('dialog') || document.body;
      burst(x, y, surface, 9);
      if (prefs.motion) {
        const ripple = document.createElement('i');
        ripple.className = 'clickRing';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        surface.append(ripple);
        ripple.animate(
          [
            { scale: '.3', opacity: 0.9 },
            { scale: '1.4', opacity: 0 },
          ],
          { duration: 380, easing: 'ease-out' },
        ).onfinish = () => ripple.remove();
      }
      if (prefs.motion)
        el.animate([{ scale: '.94' }, { scale: '1.025', offset: 0.6 }, { scale: '1' }], {
          duration: 230,
          easing: 'ease-out',
        });
    },
    true,
  );
  document.addEventListener('change', (e) => {
    if (e.target.matches('select')) press();
  });
  return {
    volume,
    click: press,
    hit: () => {
      if (prefs.keys) press();
    },
    wrong: () => emit('error_001', 0.47),
    missed: () => emit('minimize_002', 0.58),
    finish: () => emit('maximize_002', 0.76),
    clear(el, streak) {
      emit(rolls(), 0.34, 1 + Math.min(streak, 10) * 0.035);
      if (!el) return;
      const r = el.getBoundingClientRect();
      burst(r.x + r.width / 2, r.y + r.height / 2, document.body, 20, true);
      if (!prefs.motion) return;
      const outline = document.createElement('i');
      outline.className = 'popOutline';
      outline.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
      document.body.append(outline);
      outline.animate(
        [
          { opacity: 1, scale: 1 },
          { opacity: 0, scale: '1.25 1.7' },
        ],
        { duration: 300, easing: 'ease-out' },
      ).onfinish = () => outline.remove();
    },
  };
}
