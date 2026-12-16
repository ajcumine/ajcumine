import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import Link from 'next/link';
import styled from 'styled-components';

// Historical positions are a permanent migration baseline. Do not regenerate when guide text changes.
import legacyProgressIds from '../data/legacy-walkthrough-progress.json';
import {
  ChecklistBlock,
  decodeProgress,
  legacyPositions,
  parseWalkthrough,
  SectionBlock,
} from '../lib/walkthrough';

import { OverflowRegion } from './OverflowRegion';

interface ProgressSnapshot {
  completed: ReadonlySet<string>;
  status: 'loading' | 'saved' | 'memory';
}

const SERVER_PROGRESS: ProgressSnapshot = { completed: new Set(), status: 'loading' };
const createProgressStore = (gameSlug: string, items: ChecklistBlock[]) => {
  const key = `walkthrough:v2:${gameSlug}`;
  const legacyKey = `walkthrough:${gameSlug}`;
  const baseline = legacyProgressIds[gameSlug as keyof typeof legacyProgressIds];
  let snapshot = SERVER_PROGRESS;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());
  const save = (completed: ReadonlySet<string>, migrating = false) => {
    let status: ProgressSnapshot['status'] = 'saved';
    try {
      const record = { version: 2, completed: [...completed] };
      // Commit the authoritative record first. A partial write leaves v2
      // readable even if storage fills up before the compatibility copy.
      if (baseline && !migrating) {
        window.localStorage.setItem(key, JSON.stringify(record));
        window.localStorage.setItem(
          legacyKey,
          JSON.stringify(legacyPositions(completed, baseline)),
        );
      }
      // On first migration the existing positional copy is already the
      // source of truth. Leave it untouched and follow subsequent edits.
      window.localStorage.setItem(key, JSON.stringify({ ...record, mirrored: !!baseline }));
    } catch {
      status = 'memory';
    }
    snapshot = { completed, status };
    emit();
  };
  const hydrate = () => {
    if (snapshot.status === 'memory') return;
    try {
      const result = decodeProgress(
        window.localStorage.getItem(key),
        window.localStorage.getItem(legacyKey),
        items,
        baseline,
      );
      if (result.migrated) save(new Set(result.completed), true);
      else {
        snapshot = { completed: new Set(result.completed), status: 'saved' };
        emit();
      }
    } catch {
      snapshot = { completed: snapshot.completed, status: 'memory' };
      emit();
    }
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === legacyKey || event.key === null) {
      try {
        if (event.storageArea === window.localStorage) hydrate();
      } catch {
        // Access can be revoked between a storage event and this handler.
      }
    }
  };
  return {
    subscribe: (listener: () => void) => {
      if (listeners.size === 0) window.addEventListener('storage', onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('storage', onStorage);
      };
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => SERVER_PROGRESS,
    hydrate,
    replace: (completed: ReadonlySet<string>) => save(new Set(completed)),
    toggle: (id: string) => {
      if (snapshot.status === 'loading') hydrate();
      const next = new Set(snapshot.completed);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      save(next);
    },
  };
};

type ProgressStore = ReturnType<typeof createProgressStore>;
const clientStores = new Map<string, ProgressStore>();
const getProgressStore = (slug: string, items: ChecklistBlock[]): ProgressStore => {
  if (typeof window === 'undefined') return createProgressStore(slug, items);
  const cacheKey = `${slug}:${items.map((item) => item.id).join(',')}`;
  let store = clientStores.get(cacheKey);
  if (!store) {
    store = createProgressStore(slug, items);
    clientStores.set(cacheKey, store);
  }
  return store;
};

const Wrapper = styled.div`
  width: 100%;
  min-width: 0;
  font-family: inherit;
  color: inherit;
  line-height: 1.65;
  padding-bottom: 3.2rem;
  overflow-wrap: anywhere;

  .guide-title {
    font-family: inherit;
    font-size: clamp(3rem, 5vw, 5.4rem);
    font-weight: 600;
    letter-spacing: -0.045em;
    line-height: 1.12;
    margin: 1.4rem 0 2rem;
    max-width: 22ch;
  }
  .guide-description {
    font-size: 1.6rem;
    line-height: 1.75;
    max-width: 72ch;
    margin-bottom: 2.4rem;
  }
  .guide-eyebrow {
    font-size: 1.1rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
  }
  .guide-controls {
    display: grid;
    gap: 1.6rem;
    margin: 2.4rem 0;
    padding-block: 2rem;
    border-block: 1px solid currentColor;
  }
  .guide-progress-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.2rem;
    flex-wrap: wrap;
    font-size: 1.4rem;
    margin-bottom: 1rem;
  }
  .guide-progress-track {
    height: 0.6rem;
    background: color-mix(in srgb, currentColor 13%, transparent);
    overflow: hidden;
  }
  .guide-progress-fill {
    display: block;
    height: 100%;
    background: ${({ theme }) => theme.accent.primary};
    transition: width 250ms ease;
  }
  .guide-controls-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr);
    gap: 1.2rem;
  }
  .guide-field {
    display: grid;
    gap: 0.6rem;
    font-size: 1.2rem;
    min-width: 0;
  }
  .guide-input,
  .guide-select {
    width: 100%;
    min-width: 0;
    min-height: 4.4rem;
    padding: 0.9rem 1.1rem;
    color: inherit;
    background: ${({ theme }) => theme.background.card};
    border: 1px solid ${({ theme }) => theme.border.default};
    border-radius: ${({ theme }) => theme.border.radius};
    font: inherit;
    font-size: 1.4rem;
  }
  .guide-input::placeholder {
    color: inherit;
    opacity: 0.65;
  }
  .guide-select option {
    color: ${({ theme }) => theme.text.primary};
    background: ${({ theme }) => theme.background.page};
  }
  .guide-state {
    display: flex;
    gap: 1.4rem;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    font-size: 1.2rem;
  }
  .guide-button {
    background: transparent;
    border: 1px solid currentColor;
    color: inherit;
    padding: 0.7rem 1.1rem;
    min-height: 4.4rem;
    font: inherit;
    font-size: 1.2rem;
    cursor: pointer;
  }
  .guide-button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .guide-inline-button {
    background: transparent;
    color: inherit;
    border: 0;
    min-height: 4.4rem;
    padding: 0.5rem 0;
    text-decoration: underline;
    text-underline-offset: 0.3em;
    font: inherit;
    font-size: 1.2rem;
    cursor: pointer;
  }
  .guide-reset-confirm {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
    padding: 1.2rem;
    border: 1px solid currentColor;
    font-size: 1.3rem;
  }
  .guide-reset-confirm p {
    flex: 1 1 100%;
  }
  .guide-section {
    margin-bottom: 2.2rem;
    scroll-margin-top: 11rem;
    border-bottom: 1px solid ${({ theme }) => theme.border.default};
    padding-bottom: 1.6rem;
  }
  .guide-section > summary {
    display: grid;
    grid-template-columns: 1.8rem minmax(0, 1fr) auto;
    gap: 1rem;
    align-items: center;
    cursor: pointer;
    min-height: 5.4rem;
    list-style: none;
    padding: 0.8rem 0;
  }
  .guide-section > summary::-webkit-details-marker {
    display: none;
  }
  .guide-section > summary::before {
    content: '+';
    font-size: 2rem;
  }
  .guide-section[open] > summary::before {
    content: '−';
  }
  .guide-section > summary h2 {
    font-family: inherit;
    font-size: clamp(1.8rem, 2.5vw, 2.5rem);
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.025em;
  }
  .guide-section-progress {
    font-size: 1.2rem;
    white-space: nowrap;
  }
  .guide-section-content {
    padding: 1rem 0 1rem 2.8rem;
  }
  .guide-item {
    display: grid;
    grid-template-columns: 2.2rem minmax(0, 1fr);
    align-items: start;
    gap: 1rem;
    min-height: 4.8rem;
    padding: 1rem 0;
    cursor: pointer;
    font-size: 1.5rem;
    line-height: 1.65;
  }
  .guide-item input {
    appearance: auto;
    accent-color: ${({ theme }) => theme.accent.primary};
    width: 1.8rem;
    height: 1.8rem;
    margin: 0.4rem 0 0;
  }
  .guide-item-copy {
    min-width: 0;
  }
  .guide-tag {
    display: inline;
    font-size: 1.1rem;
    padding: 0.15rem 0.4rem;
    margin-right: 0.7rem;
    border: 1px solid color-mix(in srgb, currentColor 40%, transparent);
    vertical-align: 0.1em;
    text-decoration: none;
    white-space: normal;
  }
  .guide-item.is-complete .guide-instruction {
    text-decoration: line-through;
    opacity: 0.6;
  }
  .guide-subheading {
    font-size: 1.8rem;
    font-weight: 600;
    margin: 2.2rem 0 1rem;
  }
  .guide-text {
    font-size: 1.5rem;
    line-height: 1.75;
    margin-bottom: 1.2rem;
  }
  .guide-text strong,
  .guide-instruction strong,
  td strong {
    font-weight: 700;
  }
  .guide-table-scroll {
    overflow-x: auto;
    max-width: 100%;
    margin: 1.6rem 0;
  }
  .guide-table-scroll table {
    width: 100%;
    min-width: 36rem;
    border-collapse: collapse;
    font-size: 1.35rem;
    line-height: 1.6;
  }
  .guide-table-scroll caption {
    text-align: left;
    font-size: 1.1rem;
    padding-bottom: 0.7rem;
  }
  .guide-table-scroll th {
    font-weight: 600;
    text-align: left;
    border-bottom: 2px solid currentColor;
  }
  .guide-table-scroll th,
  .guide-table-scroll td {
    padding: 1rem 1.2rem 1rem 0;
    vertical-align: top;
    min-width: 7rem;
  }
  .guide-table-scroll td {
    border-bottom: 1px solid ${({ theme }) => theme.border.default};
  }
  .guide-ordered-list {
    list-style: decimal;
    padding-left: 2rem;
    margin: 1rem 0 2rem;
    font-size: 1.5rem;
    line-height: 1.75;
  }
  .guide-key {
    font-size: 1.3rem;
    line-height: 1.8;
    margin: 1rem 0;
  }
  .guide-key summary {
    min-height: 4.4rem;
    cursor: pointer;
  }
  .guide-key p {
    max-width: 75ch;
    margin: 1rem 0;
  }
  .guide-key-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.8rem;
  }
  .guide-empty {
    font-size: 1.6rem;
    padding: 3rem 0;
  }
  code {
    font-family: monospace;
  }
  a {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  :is(button, input, select, summary, a):focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 3px;
  }
  @media (max-width: 700px) {
    .guide-controls-grid {
      grid-template-columns: 1fr 1fr;
    }
    .guide-field:first-child {
      grid-column: 1 / -1;
    }
    .guide-input,
    .guide-select {
      font-size: 1.6rem;
    }
    .guide-section-content {
      padding-left: 0;
    }
    .guide-section > summary {
      grid-template-columns: 1.5rem minmax(0, 1fr) auto;
      gap: 0.7rem;
    }
    .guide-section-progress {
      font-size: 1.1rem;
    }
    .guide-item {
      font-size: 1.5rem;
    }
    .guide-title {
      font-size: clamp(2.8rem, 7vw, 3.8rem);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .guide-progress-fill {
      transition: none;
    }
  }
`;

const inline = (text: string): React.ReactNode =>
  text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`'))
      return <code key={index}>{part.slice(1, -1)}</code>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link?.[1] && link[2])
      return link[2].startsWith('/') && !link[2].startsWith('//') ? (
        <Link key={index} href={link[2]}>
          {link[1]}
        </Link>
      ) : (
        <a key={index} href={link[2]}>
          {link[1]}
        </a>
      );
    return part;
  });

const blockText = (block: SectionBlock): string =>
  block.type === 'table'
    ? [...block.headers, ...block.rows.flat()].join(' ')
    : block.type === 'ordered-list' || block.type === 'bullet-list'
      ? block.items.join(' ')
      : block.type === 'checklist'
        ? `${block.tag} ${block.text}`
        : block.text;

// Focus and scroll together after the filtered list has settled. WordPad has
// its own pane, and the other readers can have sticky navigation on both edges.
function revealControl(control: HTMLElement | null) {
  if (!control) return;
  control.focus({ preventScroll: true });
  control.scrollIntoView({ block: 'center', behavior: 'instant' });
}
type CompletionFilter = 'all' | 'remaining' | 'completed';

export const WalkthroughChecklist = ({
  content,
  gameSlug,
}: {
  content: string;
  gameSlug: string;
}) => {
  const data = useMemo(() => parseWalkthrough(content), [content]);
  const store = useMemo(() => getProgressStore(gameSlug, data.items), [gameSlug, data.items]);
  const progress = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CompletionFilter>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const jumpRef = useRef<HTMLSelectElement>(null);
  const filterToggle = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetBackup, setResetBackup] = useState<ReadonlySet<string> | null>(null);
  const resetTriggerRef = useRef<HTMLButtonElement>(null);
  const resetConfirmRef = useRef<HTMLButtonElement>(null);
  const resetUndoRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    store.hydrate();
  }, [store]);
  useEffect(() => {
    if (confirmReset) resetConfirmRef.current?.focus();
  }, [confirmReset]);
  const completed = data.items.filter((item) => progress.completed.has(item.id)).length;
  const percent = data.items.length ? Math.round((completed / data.items.length) * 1000) / 10 : 0;
  const term = query.trim().toLocaleLowerCase();
  const filteredSections = data.sections.flatMap((section) => {
    const items = section.blocks.filter(
      (block): block is ChecklistBlock => block.type === 'checklist',
    );
    const titleMatches = section.title.toLocaleLowerCase().includes(term);
    const visible = section.blocks.filter((block) => {
      if (block.type !== 'checklist') return true;
      const matchesTerm =
        !term || titleMatches || blockText(block).toLocaleLowerCase().includes(term);
      const matchesFilter =
        filter === 'all' || (filter === 'completed') === progress.completed.has(block.id);
      return matchesTerm && matchesFilter;
    });
    const visibleItems = visible.filter((block) => block.type === 'checklist');
    if (items.length && !visibleItems.length) return [];
    if (
      !items.length &&
      term &&
      !titleMatches &&
      !section.blocks.some((block) => blockText(block).toLocaleLowerCase().includes(term))
    )
      return [];
    return [{ ...section, blocks: visible }];
  });
  const matchingItems = filteredSections.reduce(
    (total, section) => total + section.blocks.filter((block) => block.type === 'checklist').length,
    0,
  );
  const filtering = !!term || filter !== 'all';
  const showAll = () => {
    setFilter('all');
    setQuery('');
    requestAnimationFrame(() =>
      revealControl(filtersOpen ? searchRef.current : filterToggle.current),
    );
  };
  const tags = [...new Set(data.items.map((item) => item.tag))];

  const jumpToSection = (id: string) => {
    const section = document.getElementById(id);
    if (!(section instanceof HTMLDetailsElement)) return;
    section.open = true;
    section.querySelector('summary')?.focus({ preventScroll: true });
    section.scrollIntoView({ block: 'start', behavior: 'instant' });
    window.history.replaceState(window.history.state, '', `#${id}`);
  };
  const resetActions = (
    <>
      <div className="guide-state">
        {!confirmReset && (
          <button
            className="guide-inline-button"
            aria-label="Reset guide progress…"
            ref={resetTriggerRef}
            type="button"
            disabled={completed === 0}
            onClick={() => setConfirmReset(true)}
          >
            Reset<span className="visually-hidden"> guide progress</span>…
          </button>
        )}
        {resetBackup && (
          <button
            className="guide-inline-button"
            ref={resetUndoRef}
            type="button"
            onClick={() => {
              store.replace(resetBackup);
              setResetBackup(null);
              requestAnimationFrame(() => resetTriggerRef.current?.focus());
            }}
          >
            Undo progress reset
          </button>
        )}
      </div>
      {confirmReset && (
        <div className="guide-reset-confirm" role="group" aria-label="Confirm progress reset">
          <p>
            Reset the {completed} completed {completed === 1 ? 'step' : 'steps'} in this guide?
            Other guides will keep their progress.
          </p>
          <button
            className="guide-button"
            ref={resetConfirmRef}
            type="button"
            onClick={() => {
              setResetBackup(new Set(progress.completed));
              store.replace(new Set());
              setConfirmReset(false);
              requestAnimationFrame(() => resetUndoRef.current?.focus());
            }}
          >
            Reset this guide
          </button>
          <button
            className="guide-button"
            type="button"
            onClick={() => {
              setConfirmReset(false);
              requestAnimationFrame(() => resetTriggerRef.current?.focus());
            }}
          >
            Keep my progress
          </button>
        </div>
      )}
    </>
  );
  return (
    <Wrapper className="exp-walkthrough">
      <h1 className="guide-title" data-block="title" data-enter>
        {data.title}
      </h1>

      <p className="guide-fallback">
        {data.description && <>{data.description} </>}You can read the complete guide below.
        Progress cannot be saved while interactive controls are unavailable.
      </p>
      <div className="guide-controls" data-block="guide-controls" id="guide-controls">
        <div>
          <div className="guide-progress-label">
            <strong>Progress</strong>
            <span aria-live="polite" aria-atomic="true">
              {completed} of {data.items.length} · {percent}%
            </span>
          </div>
          <div
            className="guide-progress-track"
            role="progressbar"
            aria-label="Overall guide progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={`${completed} of ${data.items.length} steps complete`}
          >
            <span className="guide-progress-fill" style={{ width: `${percent}%` }} />
          </div>
        </div>
        <div className="guide-tools">
          <select
            ref={jumpRef}
            className="guide-jump"
            data-focus="guide-jump"
            aria-label="Jump to section"
            value=""
            disabled={!filteredSections.length}
            onChange={(e) => jumpToSection(e.target.value)}
          >
            <option value="" disabled>
              Jump to…
            </option>
            {filteredSections.map((section) => (
              <option value={section.id} key={section.id}>
                {section.title}
              </option>
            ))}
          </select>
          <button
            className="guide-button"
            type="button"
            ref={filterToggle}
            data-focus="guide-filters"
            aria-expanded={filtersOpen}
            aria-controls="guide-filters"
            onClick={() => {
              setFiltersOpen(!filtersOpen);
              if (!filtersOpen) requestAnimationFrame(() => revealControl(searchRef.current));
            }}
          >
            {filtersOpen ? 'Hide filters' : 'Find & filter'}
          </button>
        </div>
        <div
          className="guide-controls-grid"
          hidden={!filtersOpen}
          id="guide-filters"
          onKeyDown={(e) => {
            if (e.key === 'Escape' && !query) {
              setFiltersOpen(false);
              filterToggle.current?.focus();
            }
          }}
        >
          <label className="guide-field">
            Find a step
            <input
              ref={searchRef}
              className="guide-input"
              data-focus="search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={gameSlug === 'skyrim' ? 'Quest, location or tag' : 'Player, club or tag'}
            />
          </label>
          <label className="guide-field">
            Show
            <select
              className="guide-select"
              data-focus="filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value as CompletionFilter)}
            >
              <option value="all">All steps</option>
              <option value="remaining">Remaining</option>
              <option value="completed">Completed</option>
            </select>
          </label>
        </div>
        {filtering && (
          <div className="guide-state">
            <span role="status">
              {matchingItems} of {data.items.length} steps shown
            </span>
            {matchingItems > 0 && (
              <button className="guide-inline-button" type="button" onClick={showAll}>
                Clear filters
              </button>
            )}
          </div>
        )}
        <div className="guide-actions">
          <details className="guide-key">
            <summary>Guide notes</summary>
            {data.description && <p className="guide-description">{data.description}</p>}
            <p>
              Tick a step to mark it complete.{' '}
              {progress.status === 'memory'
                ? 'Progress lasts for this visit.'
                : 'Your progress stays in this browser across themes.'}
              The labels show the type of step.
            </p>
            <div className="guide-key-tags">
              {tags.map((tag) => (
                <span className="guide-tag" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
          </details>
          {resetActions}
        </div>
        {progress.status === 'memory' && (
          <p role="status">Saving is unavailable. Progress is kept for this visit.</p>
        )}
      </div>
      {matchingItems === 0 && (
        <div className="guide-empty">
          <p>
            {term
              ? 'No steps match these filters.'
              : filter === 'completed'
                ? 'No steps completed yet.'
                : 'All steps complete.'}
          </p>
          {filteredSections.length > 0 && (
            <p>Reference notes are shown below. They don’t count towards progress.</p>
          )}
          <button type="button" className="guide-inline-button" onClick={showAll}>
            Show all steps
          </button>
        </div>
      )}
      {filteredSections.map((section) => {
        const original = data.sections.find((candidate) => candidate.id === section.id)!;
        const sectionItems = original.blocks.filter(
          (block): block is ChecklistBlock => block.type === 'checklist',
        );
        const sectionCompleted = sectionItems.filter((item) =>
          progress.completed.has(item.id),
        ).length;
        return (
          <details
            className="guide-section"
            key={`${section.id}-${Boolean(term)}`}
            id={section.id}
            open
          >
            <summary data-block={section.id} data-focus={section.id + '-summary'}>
              <h2>{section.title}</h2>
              {sectionItems.length > 0 && (
                <span
                  className="guide-section-progress"
                  aria-label={`${sectionCompleted} of ${sectionItems.length} section steps complete`}
                >
                  {sectionCompleted}/{sectionItems.length}
                </span>
              )}
            </summary>
            <div className="guide-section-content">
              {section.blocks.map((block, blockIndex) => {
                if (block.type === 'checklist')
                  return (
                    <label
                      className={`guide-item${progress.completed.has(block.id) ? ' is-complete' : ''}`}
                      data-block={block.id}
                      key={block.id}
                    >
                      <input
                        type="checkbox"
                        aria-label={`${block.tag}: ${block.text}`}
                        checked={progress.completed.has(block.id)}
                        onChange={() => store.toggle(block.id)}
                      />
                      <span className="guide-item-copy">
                        <span className="guide-tag">{block.tag}</span>
                        <span className="guide-instruction">{inline(block.text)}</span>
                      </span>
                    </label>
                  );
                if (block.type === 'subheading')
                  return (
                    <h3 className="guide-subheading" key={blockIndex}>
                      {inline(block.text)}
                    </h3>
                  );
                if (block.type === 'text')
                  return (
                    <p className="guide-text" key={blockIndex}>
                      {inline(block.text)}
                    </p>
                  );
                if (block.type === 'ordered-list' || block.type === 'bullet-list') {
                  const List = block.type === 'ordered-list' ? 'ol' : 'ul';
                  return (
                    <List className="guide-ordered-list" key={blockIndex}>
                      {block.items.map((item, index) => (
                        <li key={index}>{inline(item)}</li>
                      ))}
                    </List>
                  );
                }
                if (block.type === 'table')
                  return (
                    <OverflowRegion
                      kind="table"
                      className="guide-table-scroll"
                      label={section.title + ' reference table'}
                      key={blockIndex}
                    >
                      <table>
                        <caption>{section.title} / reference table</caption>
                        <thead>
                          <tr>
                            {block.headers.map((header, index) => (
                              <th scope="col" key={index}>
                                {inline(header)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {block.rows.map((row, rowIndex) => (
                            <tr key={rowIndex}>
                              {row.map((cell, cellIndex) => (
                                <td key={cellIndex}>{inline(cell)}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </OverflowRegion>
                  );
                return null;
              })}
              <button
                className="guide-inline-button guide-back enhance"
                type="button"
                onClick={() => {
                  revealControl(jumpRef.current);
                  window.history.replaceState(
                    window.history.state,
                    '',
                    location.pathname + location.search,
                  );
                }}
              >
                ↑ Guide controls
              </button>
            </div>
          </details>
        );
      })}
    </Wrapper>
  );
};
