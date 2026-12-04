// Without CSS transitions (including reduced motion), release the element immediately.
export function afterOpacityTransition(element, done) {
  const fade = element.getAnimations?.().find(animation =>
    animation.transitionProperty === 'opacity' && !animation.effect?.pseudoElement);
  if (fade) fade.finished.then(done, done);
  else done();
}
