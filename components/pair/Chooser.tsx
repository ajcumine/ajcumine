import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

import {
  bauhaus,
  choices,
  cyberpunk,
  defaults,
  isConnected,
  simple,
  swap,
  solar,
  windows,
  type Choice,
  type World,
} from './registry';
import { forgetFocus, preference, settings, share, switchTo, useVisit } from './visit';

export function Mark({ slug }: { slug: Choice }) {
  return (
    <span className={'theme-mark ' + slug} aria-hidden="true">
      <i />
      <b />
    </span>
  );
}

function Reading() {
  const { settings: s } = useVisit();
  return (
    <div className="reading-options">
      <label>
        Text size
        <select value={s.size} onChange={(e) => settings({ size: Number(e.target.value) })}>
          {[100, 125, 150, 200].map((n) => (
            <option key={n} value={n}>
              {n}%
            </option>
          ))}
        </select>
      </label>
      <label>
        Colours
        <select value={s.colours} onChange={(e) => settings({ colours: e.target.value })}>
          <option value="original">Original</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={s.spacing}
          onChange={(e) => settings({ spacing: e.target.checked })}
        />{' '}
        Extra spacing
      </label>
      <label>
        <input
          type="checkbox"
          checked={s.narrow}
          onChange={(e) => settings({ narrow: e.target.checked })}
        />{' '}
        Shorter lines
      </label>
      <label>
        <input
          type="checkbox"
          checked={!s.motion}
          onChange={(e) => settings({ motion: !e.target.checked })}
        />{' '}
        Reduce motion
      </label>
      <button
        onClick={() =>
          settings({ size: defaults.size, spacing: false, narrow: false, colours: 'original' })
        }
      >
        Reset options
      </button>
    </div>
  );
}
export function CopyLinks() {
  const [result, setResult] = useState('');
  async function copy(theme: boolean) {
    const url = share(theme);
    try {
      await navigator.clipboard.writeText(url);
      setResult('Link copied.');
    } catch {
      setResult(url);
    }
  }
  return (
    <div className="copy-links">
      <button onClick={() => copy(false)}>Copy link</button>
      <button onClick={() => copy(true)}>Copy with theme</button>
      {result && <span role="status">{result}</span>}
    </div>
  );
}
const nameOf = (slug: Choice) => choices.find(([id]) => id === slug)?.[1];

// Keep the homepage button in view. The welcome can wrap independently of
// the viewport breakpoint, so use the actual button and native dialog boxes.
function placeHomePicker(dialog: HTMLDialogElement) {
  const invite = document.querySelector<HTMLElement>('.invite');
  if (!invite) return;

  const place = () => {
    dialog.style.margin = '';
    dialog.style.maxHeight = '';
    const button = invite.getBoundingClientRect();
    const panel = dialog.getBoundingClientRect();
    const gap = 16;
    let left = panel.left;
    let top = panel.top;
    let bottom = window.innerHeight - gap;
    if (button.bottom > 0 && button.top < window.innerHeight) {
      if (button.left >= panel.width + 2 * gap) {
        left = Math.min(left, button.left - gap - panel.width);
      } else if (button.right + gap + panel.width <= document.documentElement.scrollWidth - gap) {
        left = Math.max(left, button.right + gap);
      } else if (button.top > window.innerHeight - button.bottom) {
        bottom = button.top - gap;
        top = Math.max(gap, Math.min(top, bottom - panel.height));
      } else {
        top = Math.max(top, button.bottom + gap);
      }
    }
    // Pin the first row when a preview or status message adds height below it.
    dialog.style.margin = top + 'px 0 0 ' + left + 'px';
    dialog.style.maxHeight = bottom - top + 'px';
  };
  place();
  const observer = new ResizeObserver(place);
  observer.observe(invite);
  window.addEventListener('resize', place);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', place);
  };
}

export function Chooser({
  piece,
  reading,
  close,
}: {
  piece: string;
  reading: boolean;
  close: () => void;
}) {
  const state = useVisit(),
    win = state.world === windows;
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState<Choice>(state.world);
  const [tab, setTab] = useState('Themes');
  const [monitor, setMonitor] = useState(state.settings.monitor),
    [motion, setMotion] = useState(state.settings.motion);
  const [loading, setLoading] = useState(false),
    [failed, setFailed] = useState<World>();
  const request = useRef(0);
  const preview = !isConnected(selected);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const release = state.world === simple && !reading ? placeHomePicker(el) : undefined;
    const stop = () => {
      request.current++;
      release?.();
      el.close();
      forgetFocus();
    };
    return stop;
  }, [win, reading, state.world]);
  useEffect(() => {
    const leave = () => close();
    window.addEventListener('popstate', leave);
    return () => window.removeEventListener('popstate', leave);
  }, [close]);
  function cancel() {
    request.current++;
    dialog.current?.close();
    close();
  }
  async function choose(world: World, done = true) {
    const token = ++request.current;
    setFailed(undefined);
    if (world !== state.world) {
      setLoading(true);
      const image = new Image();
      image.src =
        world === solar
          ? '/pair/solar/plot-bug-process.png'
          : world === swap
            ? '/pair/swap/bug-process.png'
            : world === cyberpunk
              ? '/pair/signal/district-environment.png'
              : world === bauhaus
                ? '/pair/edition-mark.svg'
                : world === windows
                  ? '/pair/icons/start-16.png'
                  : '/pair/pen.svg';
      let timeout = 0;
      try {
        const type = document.fonts
          .load(
            world === cyberpunk
              ? '800 48px SignalDisplay'
              : world === bauhaus
                ? '550 42px Edition'
                : world === windows
                  ? '11px Win98UI'
                  : '18px DM',
          )
          .catch(() => []);
        await Promise.race([
          Promise.all([
            image.decode(),
            type,
            ...(world === swap
              ? ['pokelm.png', 'end.webp', 'length.webp'].map((file) => {
                  const asset = new Image();
                  asset.src = '/pair/swap/' + file;
                  return asset.decode();
                })
              : []),
          ]),
          new Promise((_, reject) => {
            timeout = window.setTimeout(reject, 5000);
          }),
        ]);
      } catch {
        if (request.current === token) {
          setFailed(world);
          setLoading(false);
        }
        return;
      } finally {
        clearTimeout(timeout);
      }
      if (request.current !== token) return;
      setLoading(false);
    }
    if (win && (monitor !== state.settings.monitor || motion !== state.settings.motion))
      settings({
        ...(monitor !== state.settings.monitor ? { monitor } : {}),
        ...(motion !== state.settings.motion ? { motion } : {}),
      });
    if (world !== state.world) {
      cancel();
      switchTo(world);
    } else {
      if (!win) preference(true);
      if (done) cancel();
    }
  }
  const actions = (
    <div className="usual">
      {(state.override || state.saved !== state.world) && (
        <button onClick={() => preference(true)}>Use as my usual theme</button>
      )}
      {state.saved && <button onClick={() => preference(false)}>Forget theme preference</button>}
      <span role="status">{state.message}</span>
    </div>
  );
  return (
    <dialog
      ref={dialog}
      aria-labelledby="chooser-title"
      className={win ? 'properties' : 'pair-dialog'}
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) cancel();
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Tab' || e.ctrlKey || e.metaKey) return;
        const items = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>('button:enabled,select,input,a[href]'),
        ).filter((el) => el.getClientRects().length);
        // WebKit can skip buttons on Tab and uses Option+Tab for full traversal.
        const index = items.findIndex((el) => el === document.activeElement);
        const next = index < 0 ? 0 : (index + (e.shiftKey ? -1 : 1) + items.length) % items.length;
        e.preventDefault();
        items[next]?.focus();
      }}
    >
      <div>
        <div className={win ? 'w98-caption' : 'dialog-top'}>
          <h2 id="chooser-title" className="w98-caption-name">
            {win
              ? 'Display Properties'
              : reading
                ? 'Reading options'
                : state.world === bauhaus
                  ? 'Theme index'
                  : 'Themes'}
          </h2>
          <button aria-label="Close" onClick={cancel}>
            {win ? '×' : 'Close'}
          </button>
        </div>
        {reading ? (
          <Reading />
        ) : (
          <>
            {win && (
              <div className="w98-properties-tabs">
                {['Themes', 'Monitor', 'Motion'].map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      request.current++;
                      setLoading(false);
                      setTab(t);
                    }}
                    aria-pressed={t === tab}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            <div className="chooser-body">
              {tab === 'Monitor' ? (
                <label>
                  <input
                    type="checkbox"
                    checked={monitor}
                    onChange={(e) => setMonitor(e.target.checked)}
                  />{' '}
                  Subtle CRT screen texture
                </label>
              ) : tab === 'Motion' ? (
                <>
                  <label>
                    <input
                      type="checkbox"
                      checked={!motion}
                      onChange={(e) => setMotion(!e.target.checked)}
                    />{' '}
                    Reduce motion
                  </label>
                  <p>Your system’s reduced motion preference always applies.</p>
                </>
              ) : (
                <>
                  <p className="current-piece">
                    <strong>{nameOf(state.world)}</strong> · {piece}
                  </p>
                  {win ? (
                    <>
                      <div className="monitor-frame">
                        <Mark slug={selected} />
                        <span>{nameOf(selected)}</span>
                      </div>
                      <label className="w98-theme-field">
                        Theme
                        <select
                          value={selected}
                          onChange={(e) => {
                            request.current++;
                            setLoading(false);
                            select(e.target.value as Choice);
                            setFailed(undefined);
                          }}
                        >
                          {choices.map(([id, name]) => (
                            <option key={id} value={id}>
                              {name}
                              {!isConnected(id) ? ' · Preview only' : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                      {preview && <p>Preview only. This theme isn’t connected yet.</p>}
                    </>
                  ) : (
                    <div className="theme-list">
                      {choices.map(([id, name]) => (
                        <button
                          key={id}
                          aria-current={state.world === id ? 'true' : undefined}
                          onClick={() => {
                            request.current++;
                            setLoading(false);
                            setFailed(undefined);
                            select(id);
                            if (isConnected(id)) void choose(id);
                          }}
                        >
                          {state.world === bauhaus && (
                            <span className="plate-number">
                              {String(choices.findIndex((c) => c[0] === id) + 1).padStart(2, '0')} /
                            </span>
                          )}
                          <Mark slug={id} />
                          <span>{name}</span>
                          <small>
                            {!isConnected(id)
                              ? 'Preview only'
                              : id === state.world
                                ? 'Current'
                                : 'Use theme'}
                          </small>
                        </button>
                      ))}
                      {preview && (
                        <div className="specimen" role="status">
                          <Mark slug={selected} />
                          <span>{nameOf(selected)} · Preview only</span>
                        </div>
                      )}
                    </div>
                  )}
                  <p>
                    {state.memory
                      ? 'Storage is unavailable. Changes last for this visit.'
                      : 'Choosing a theme remembers it in this browser.'}
                  </p>
                  {(state.world === cyberpunk || state.world === swap || state.world === solar) && (
                    <label className="signal-motion">
                      <input
                        type="checkbox"
                        checked={!state.settings.motion}
                        onChange={(event) => settings({ motion: !event.target.checked })}
                      />{' '}
                      Reduce motion
                    </label>
                  )}
                  {actions}
                  <CopyLinks />
                </>
              )}
              {loading && <p role="status">Loading theme…</p>}
              {failed && (
                <div role="alert">
                  This theme couldn’t load. <button onClick={() => choose(failed)}>Retry</button>{' '}
                  <a href={simpleLink()}>Use simple view</a>
                </div>
              )}
            </div>
            {win && (
              <div className="w98-properties-actions">
                <button disabled={preview} onClick={() => choose(selected as World)}>
                  OK
                </button>
                <button onClick={cancel}>Cancel</button>
                <button disabled={preview} onClick={() => choose(selected as World, false)}>
                  Apply
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
function simpleLink() {
  const url = new URL(location.href);
  url.searchParams.set('world', simple);
  return url.href;
}
