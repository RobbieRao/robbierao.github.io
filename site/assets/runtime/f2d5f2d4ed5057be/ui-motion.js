const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const effects = new WeakMap();

export function settleOpacity(element, opacity = .86) {
  const previous = effects.get(element);
  if (reduced.matches || !element.animate) {
    previous?.cancel();
    return;
  }
  const style = getComputedStyle(element);
  const start = previous?.playState === 'running' ? Number(style.opacity) : opacity;
  const tokens = getComputedStyle(document.documentElement);
  const duration = parseFloat(tokens.getPropertyValue('--motion-fast'));
  previous?.cancel();
  if (!duration || start === 1) return;
  const effect = element.animate([{opacity:start},{opacity:1}], {
    duration, easing:tokens.getPropertyValue('--motion-ease').trim(),
  });
  effects.set(element,effect);
}
