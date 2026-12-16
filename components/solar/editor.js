// Adapted from the selected Solarized editor visit 04.
export function attachEditor(root, signal) {
  const on = (target, event, listener, capture = false) =>
    target.addEventListener(event, listener, { signal, capture });

  const input = root.querySelector('#source');
  const ink = root.querySelector('#coloured-source');
  const gutter = root.querySelector('#numbers');
  const marker = root.querySelector('.line-marker');
  let lines = [],
    selected = -1,
    lastCursor = '';
  const words =
    /\/\/[^\n]*|\brepeat\b|\b(?:loop|right|sprite|forward)\b|-?\b\d+(?:\.\d+)?\b|\[|\]/gi;

  function render() {
    const value = input.value;
    let previous = 0;
    const fragment = document.createDocumentFragment();
    for (const token of value.matchAll(words)) {
      fragment.append(value.slice(previous, token.index));
      const part = document.createElement('span');
      const word = token[0];
      part.textContent = word;
      if (word.startsWith('//')) part.className = 'syn-comment';
      else if (word.toLowerCase() === 'repeat') part.className = 'syn-flow';
      else if (/^[a-z]/i.test(word)) part.className = 'syn-action';
      else if (word === '[' || word === ']') part.className = 'syn-bracket';
      else part.className = 'syn-number';
      fragment.append(part);
      previous = token.index + word.length;
    }
    fragment.append(value.slice(previous), '\n');
    ink.replaceChildren(fragment);
    const count = value.split('\n').length;
    if (lines.length !== count) {
      lines = Array.from({ length: count }, (_, index) => {
        const label = document.createElement('span');
        label.textContent = index + 1;
        return label;
      });
      gutter.replaceChildren(...lines);
      selected = -1;
    }
    sync();
  }

  function sync() {
    const prefix = input.value.slice(
      0,
      input.selectionDirection === 'backward' ? input.selectionStart : input.selectionEnd,
    );
    const line = prefix.split('\n').length;
    const column = prefix.length - prefix.lastIndexOf('\n');
    if (selected !== line) {
      lines[selected - 1]?.classList.remove('here');
      lines[line - 1]?.classList.add('here');
      selected = line;
    }
    ink.style.transform = 'translate(' + -input.scrollLeft + 'px,' + -input.scrollTop + 'px)';
    gutter.style.transform = 'translateY(' + -input.scrollTop + 'px)';
    marker.style.transform =
      'translateY(' +
      ((line - 1) * parseFloat(getComputedStyle(input).lineHeight) - input.scrollTop) +
      'px)';
    if (lastCursor !== line + ':' + column) {
      lastCursor = line + ':' + column;
      window.dispatchEvent(new CustomEvent('workbench:cursor', { detail: { line, column } }));
    }
  }
  // The browser knows about the textarea's own scrolling, but not our fixed bars.
  let frame;
  function revealCaret() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (signal.aborted || document.activeElement !== input || !input.clientWidth) return;
      sync();
      const line = marker.getBoundingClientRect(),
        box = input.getBoundingClientRect();
      if (line.bottom <= box.top || line.top >= box.bottom) return;
      const viewport = window.visualViewport;
      const top =
        Math.max(
          viewport?.offsetTop || 0,
          document.querySelector('.solar-bar').getBoundingClientRect().bottom,
        ) + 3;
      const bottom =
        Math.min(
          viewport ? viewport.offsetTop + viewport.height : innerHeight,
          document.querySelector('.statusbar').getBoundingClientRect().top,
        ) - 3;
      const delta =
        line.top < top ? line.top - top : line.bottom > bottom ? line.bottom - bottom : 0;
      if (Math.abs(delta) > 0.5) window.scrollBy({ top: delta, behavior: 'instant' });
    });
  }
  for (const event of ['input', 'keyup', 'focus', 'select']) on(input, event, revealCaret);
  if (window.visualViewport) on(window.visualViewport, 'resize', revealCaret);
  for (const event of ['scroll', 'keyup', 'click', 'select', 'focus']) on(input, event, sync);
  on(document, 'selectionchange', () => {
    if (document.activeElement === input) {
      sync();
      revealCaret();
    }
  });
  on(input, 'input', render);
  on(window, 'pen:source', render);
  const resize = new ResizeObserver(sync);
  resize.observe(input);
  signal.addEventListener('abort', () => resize.disconnect());
}
