import React, { useLayoutEffect, useRef, useState } from 'react';

import { reduced } from '../pair/visit';

import { parkedPose, parkedShadow, pressBlock, shapeMount } from './press';

export const pieces = [
  {
    id: 'bug-process',
    path: '/blog/designing-a-bug-process',
    short: 'Bug process',
    name: 'Bug-process article',
    caption: 'One place to report a bug, and a reply that finds its way back.',
  },
  {
    id: 'pokelm',
    path: '/projects/pokelm',
    short: 'PokElm',
    name: 'PokElm',
    caption: 'A Pokédex made while learning Elm, one Pokémon at a time.',
  },
] as const;
export type Piece = (typeof pieces)[number];

// The visitor slip belongs to this tab. A failed write must not undo an
// impression (or bring back a cleared impression) on the next page.
const memory = new Map<string, boolean>();
const prefix = 'swap-visit-03:ink:';
export function hasMark(id: string) {
  if (memory.has(id)) return memory.get(id)!;
  try {
    return sessionStorage.getItem(prefix + id) === '1';
  } catch {
    return false;
  }
}
function saveMark(id: string, value: boolean) {
  memory.set(id, value);
  try {
    if (value) sessionStorage.setItem(prefix + id, '1');
    else sessionStorage.removeItem(prefix + id);
    memory.delete(id);
    return true;
  } catch {
    return false;
  }
}

function Station({ piece }: { piece: Piece }) {
  const { id, name } = piece;
  const file = '/pair/swap/' + id + '.png';
  const [ink, setInk] = useState(() => hasMark(id));
  const [volatile, temporary] = useState(() => memory.has(id));
  const [phase, setPhase] = useState<'ready' | 'approach' | 'lifting'>('ready');
  const block = useRef<HTMLButtonElement>(null),
    shadow = useRef<HTMLDivElement>(null),
    paper = useRef<HTMLDivElement>(null),
    press = useRef<HTMLButtonElement>(null);
  const stop = useRef<(() => void) | null>(null);
  function imprint(value: boolean) {
    setInk(value);
    temporary(!saveMark(id, value));
  }
  function halt() {
    stop.current?.();
    stop.current = null;
    setPhase('ready');
  }
  function run() {
    if (stop.current) {
      halt();
      return;
    }
    if (reduced() || !block.current?.animate) {
      imprint(true);
      return;
    }
    setPhase('approach');
    stop.current = pressBlock(
      block.current,
      shadow.current!,
      paper.current!,
      () => {
        imprint(true);
        setPhase('lifting');
      },
      () => {
        stop.current = null;
        setPhase('ready');
      },
    );
  }
  useLayoutEffect(() => {
    shapeMount(block.current!);
    const sync = () => setInk(hasMark(id));
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && stop.current) {
        event.preventDefault();
        halt();
      }
    };
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    // Like visit 06, a new reduced-motion preference completes an
    // intentional press immediately. Cancel, Escape and leaving never do.
    const finish = () => {
      if (motion.matches && stop.current) {
        halt();
        imprint(true);
      }
    };
    motion.addEventListener('change', finish);
    window.addEventListener('pagehide', halt);
    window.addEventListener('pageshow', sync);
    window.addEventListener('keydown', escape);
    return () => {
      stop.current?.();
      stop.current = null;
      motion.removeEventListener('change', finish);
      window.removeEventListener('pagehide', halt);
      window.removeEventListener('pageshow', sync);
      window.removeEventListener('keydown', escape);
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps -- impression and animation refs are scoped to one keyed station
  const label =
    phase === 'approach'
      ? 'Cancel press'
      : phase === 'lifting'
        ? 'Lift stamp'
        : ink
          ? 'Press again'
          : 'Press stamp';
  return (
    <section
      className="press-station"
      data-piece={id}
      data-inked={ink}
      data-phase={phase}
      aria-label="Visitor slip"
    >
      <header className="vp-heading">
        <h2>Visitor slip</h2>
        <span>Andy’s web post</span>
      </header>
      <div className="vp-stage">
        <div ref={paper} className="vp-paper">
          <div className="vp-register" aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="vp-mark" width="160" height="120" src={file} alt={name + ' stamp'} />
        </div>
        <div
          ref={shadow}
          style={{ transform: parkedShadow }}
          className="vp-shadow"
          aria-hidden="true"
        />
        <button
          ref={block}
          style={{ transform: parkedPose }}
          className="vp-block"
          aria-label={label + ' · ' + name}
          onClick={run}
        >
          <span className="die-sole" />
          <span className="rubber-edge" />
          <span className="rubber-side left" />
          <span className="rubber-side right" />
          <span className="die-end front" />
          <span className="die-end rear" />
          <span className="die-back">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={file} alt="" width="160" height="120" />
          </span>
        </button>
      </div>
      <div className="vp-controls">
        <button ref={press} className="vp-press" onClick={run}>
          {label}
        </button>
        <a className="vp-download" href={file} download={'Andy-Cumine-' + id + '-stamp.png'}>
          Save PNG ↓
        </a>
      </div>
      <div className="vp-foot">
        <span role="status">
          {ink ? 'Impression made.' : 'Ready for ink.'}
          {volatile ? ' Storage unavailable. Reloading resets this change.' : ''}
        </span>
        <button
          className="vp-clear"
          style={{ visibility: ink ? 'visible' : 'hidden' }}
          onClick={() => {
            halt();
            press.current?.focus({ preventScroll: true });
            imprint(false);
          }}
        >
          Clear this mark
        </button>
      </div>
    </section>
  );
}

export function Press({ piece, paused }: { piece: Piece; paused: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [narrow, resize] = useState(() => matchMedia('(max-width:820px)').matches);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const media = matchMedia('(max-width:820px)');
    const el = dialog.current!;
    const trigger = document.querySelector<HTMLButtonElement>('.mobile-slip')!;
    const close = () => {
      el.close();
      setOpen(false);
    };
    const change = () => {
      close();
      resize(media.matches);
    };
    const show = () => {
      // WebKit doesn't focus a tapped button. Give the dialog a real
      // return target without scrolling the current passage.
      trigger.focus({ preventScroll: true });
      setOpen(true);
      el.showModal();
      el.querySelector('button')?.focus({ preventScroll: true });
    };
    trigger.addEventListener('click', show);
    window.addEventListener('popstate', close);
    media.addEventListener('change', change);
    return () => {
      trigger.removeEventListener('click', show);
      window.removeEventListener('popstate', close);
      media.removeEventListener('change', change);
      el.close();
    };
  }, []);
  return (
    <>
      <aside id="station-rail">{!narrow && <Station piece={piece} key={String(paused)} />}</aside>
      <dialog
        ref={dialog}
        id="slip-dialog"
        aria-label="Visitor slip"
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Tab') return;
          const list = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button,a')).filter(
            (el) => getComputedStyle(el).visibility === 'visible',
          );
          const i = list.indexOf(document.activeElement as HTMLElement);
          list[(i + list.length + (e.shiftKey ? -1 : 1)) % list.length]?.focus();
          e.preventDefault();
        }}
      >
        <div className="dialog-tools">
          <button className="close-slip" onClick={() => dialog.current?.close()}>
            ← Back to reading
          </button>
        </div>
        {open && <Station piece={piece} />}
      </dialog>
    </>
  );
}
