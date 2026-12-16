import React, { useLayoutEffect, useRef } from 'react';

import { solar } from '../pair/registry';
import { useVisit } from '../pair/visit';

import { mountPlot } from './pen';

export function Plot() {
  const { world } = useVisit();
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (world === solar) return mountPlot(box.current!);
  }, [world]);
  return (
    <div
      ref={box}
      id="main-pane"
      className="solar-only editor-pane"
      data-room="bench"
      role="region"
      aria-label="Drawing workspace"
    >
      <div className="plot-workspace">
        <section className="source-group" aria-label="Source editor">
          <div className="document-tabs" role="group" aria-label="Open drawing files">
            <button className="file" data-file="bug" aria-pressed="true">
              <span aria-hidden="true">⌁</span> return.pen
            </button>
            <button className="file" data-file="elm" aria-pressed="false">
              <span aria-hidden="true">⌁</span> index.pen
            </button>
          </div>
          <div className="file-path">
            drawings <span aria-hidden="true">›</span> <span id="crumb">return.pen</span>
          </div>
          <div className="source-window">
            <div className="gutter" aria-hidden="true">
              <div id="numbers" />
            </div>
            <div className="text-column">
              <div className="line-marker" aria-hidden="true" />
              <pre id="coloured-source" aria-hidden="true" />
              <textarea
                id="source"
                data-focus="source"
                aria-label="Drawing instructions"
                aria-describedby="command-hint"
                spellCheck="false"
                autoCapitalize="off"
                autoComplete="off"
                wrap="off"
              />
            </div>
          </div>
          <div className="run-strip">
            <button type="button" id="run" title="Run drawing (Command or Control + Enter)">
              ▶ Run
            </button>
            <button type="button" id="variation">
              Try a variation
            </button>
            <label className="auto">
              <input type="checkbox" id="autorun" /> Auto-run
            </label>
          </div>
          <details className="language-help">
            <summary>Drawing commands</summary>
            <dl>
              <dt>repeat 9 [ … ]</dt>
              <dd>Run the instructions nine times.</dd>
              <dt>loop 96</dt>
              <dd>Trace a closed curve.</dd>
              <dt>right 40</dt>
              <dd>Turn 40 degrees.</dd>
              <dt>forward 17</dt>
              <dd>Draw ahead 17 units.</dd>
              <dt>sprite 25</dt>
              <dd>Plot a pixel specimen.</dd>
            </dl>
            <small id="command-hint">Run the open file with ⌘ Enter or Ctrl Enter.</small>
          </details>
          <output id="status" aria-live="polite" />
          <span id="save-note" role="status" />
        </section>

        <section className="preview-group" aria-label="Plot preview">
          <div className="preview-tab">
            <span className="preview-icon" aria-hidden="true" /> Plot preview
          </div>
          <div className="plot-info">
            <span id="plate-label">Closed routes</span>
            <span id="stroke-count" />
          </div>
          <div className="plot-stage">
            <canvas
              id="plot"
              width="900"
              height="600"
              role="img"
              aria-label="A multicolour pen drawing made from the current instructions"
            />
          </div>
          <div className="play-strip">
            <span id="pen-state" role="status">
              Drawing complete
            </span>
            <div>
              <button type="button" id="pause" disabled>
                Pause
              </button>
              <button type="button" id="reverse">
                Rewind
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
