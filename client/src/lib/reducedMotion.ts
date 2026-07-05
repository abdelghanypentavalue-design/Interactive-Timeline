export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function applyReducedMotionClass(): () => void {
  if (!prefersReducedMotion()) return () => {};
  document.documentElement.classList.add('ss-reduced-motion');
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onChange = () => {
    document.documentElement.classList.toggle('ss-reduced-motion', mq.matches);
  };
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
