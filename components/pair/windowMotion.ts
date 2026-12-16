import { animation, interrupt, reduced } from './visit';

let origin: DOMRect | undefined;
export function depart(element: Element | null) {
  origin = element?.getBoundingClientRect();
  interrupt();
}
// Six caption outlines, then a discrete cut. No scaled page or text snapshots.
export function arrive(home: boolean) {
  const from = origin;
  origin = undefined;
  if (!from?.width || reduced()) return;
  const dest = home
    ? document.querySelector('.w98-task-wordpad') || document.querySelector('.w98-task-explorer')
    : document.querySelector('.w98-wordpad .w98-caption');
  const outline = document.querySelector<HTMLElement>('.w98-motion-outline');
  const wordpad = document.querySelector<HTMLElement>('.w98-wordpad');
  if (!dest || !outline) return;
  const to = dest.getBoundingClientRect();
  if (!to.width) return;
  const opener = document.activeElement;
  let frame = 0;
  const finish = () => {
    if (outline.hidden) return;
    cancelAnimationFrame(frame);
    outline.hidden = true;
    if (wordpad) wordpad.style.visibility = '';
    // The route tries to focus the reader while the caption is travelling.
    // A hidden window cannot take focus. Complete that handoff on reveal
    // only if the user has not already moved to another control.
    if (
      !home &&
      (document.activeElement === document.body || document.activeElement === opener) &&
      !document.querySelector('dialog[open]')
    )
      wordpad?.querySelector<HTMLElement>('.w98-document-scroll')?.focus({ preventScroll: true });
  };
  animation(finish);
  if (wordpad) wordpad.style.visibility = 'hidden';
  outline.hidden = false;
  const begin = performance.now();
  function tick(time: number) {
    const t = Math.max(0, time - begin) / 210;
    if (t >= 1) {
      finish();
      return;
    }
    const step = Math.min(1, Math.floor(t * 6) / 5);
    for (const key of ['left', 'top', 'width', 'height'] as const)
      outline!.style[key] = from![key] + (to[key] - from![key]) * step + 'px';
    frame = requestAnimationFrame(tick);
  }
  tick(begin);
}

export function moveWindow(e: React.PointerEvent<HTMLElement>) {
  const el = e.currentTarget.closest<HTMLElement>('.w98-window');
  const outline = document.querySelector<HTMLElement>('.w98-drag-outline');
  if (
    !el ||
    !outline ||
    e.button !== 0 ||
    matchMedia('(max-width:640px)').matches ||
    el.dataset.maximized === 'true' ||
    (e.target as Element).closest('button')
  )
    return;
  e.preventDefault();
  const initial = el.getBoundingClientRect(),
    bounds = el.parentElement!.getBoundingClientRect();
  const controller = new AbortController(),
    options = { signal: controller.signal };
  const move = (x: number, y: number) =>
    Object.assign(outline.style, {
      width: initial.width + 'px',
      height: initial.height + 'px',
      left:
        Math.max(0, Math.min(bounds.width - initial.width, initial.left + x - e.clientX)) + 'px',
      top:
        Math.max(0, Math.min(bounds.height - initial.height, initial.top + y - e.clientY)) + 'px',
    });
  move(e.clientX, e.clientY);
  outline.hidden = false;
  animation(() => {
    controller.abort();
    outline.hidden = true;
  });
  window.addEventListener('pointermove', (ev) => move(ev.clientX, ev.clientY), options);
  window.addEventListener('pointercancel', interrupt, options);
  window.addEventListener(
    'pointerup',
    () => {
      el.style.left = outline.style.left;
      el.style.top = outline.style.top;
      interrupt();
    },
    options,
  );
}
