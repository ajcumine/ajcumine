// Adapted from the round 05 road shared by the approved round 06 instrument.
const labels = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B', 'C'];
const colors = [
  '#ff73aa',
  '#ff82be',
  '#ff95d6',
  '#f08de3',
  '#e69efa',
  '#d4a5ff',
  '#bba5ff',
  '#a0b5ff',
  '#9bc5ff',
  '#85d6ff',
  '#83e0ff',
  '#7fe9ff',
  '#82f8ff',
];
const run = 900,
  decay = 1020;
function line(g, x1, y1, x2, y2, color, width) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
export function createRoad(canvas, onNote, previouslyPlayed, on) {
  // Restored labels are already dry. A new strike starts its own fade clock.
  const labelDuration = 420;
  const labelStarts = new Map(Array.from(previouslyPlayed, (index) => [index, -Infinity]));
  let revealingUntil = 0;
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stationary = () => reduced.matches || document.documentElement.dataset.motion === 'off';
  const contacts = new Map();
  let w = 0,
    h = 0,
    ratio = 1,
    horizon = 0,
    panorama,
    panoramaWidth,
    skyPlate;
  let hits = [],
    travel = 0,
    coastUntil = 0,
    frame = 0,
    lastFrame = 0;
  function sunGeometry() {
    const r = Math.min(w * 0.225, h * 0.218);
    return { cx: w * 0.505, cy: horizon - r * 0.59, r };
  }
  // Keep sky and ridges on separate planes so the mountain silhouettes
  // naturally occlude the illuminated pitch dial.
  function atmosphere() {
    let seed = 92;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const sky = document.createElement('canvas');
    sky.width = canvas.width;
    sky.height = canvas.height;
    const g = sky.getContext('2d');
    g.scale(ratio, ratio);
    const Y = horizon;
    const skyTone = g.createLinearGradient(0, 0, 0, Y * 1.2);
    for (const [position, color] of [
      [0, '#070719'],
      [0.26, '#0e0a29'],
      [0.56, '#251044'],
      [0.81, '#751958'],
      [0.96, '#db3183'],
      [1, '#832780'],
    ])
      skyTone.addColorStop(position, color);
    g.fillStyle = skyTone;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < Math.floor(w * 0.21); i++) {
      const x = random() * w,
        y = random() * Y * 0.91,
        s = random() > 0.94 ? 1.55 : 0.45 + random() * 0.6;
      g.fillStyle = i % 7 ? '#b6bbff72' : '#f8eafaad';
      g.fillRect(x, y, s, s);
    }
    const { cx, cy, r } = sunGeometry();
    const halo = g.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 1.64);
    halo.addColorStop(0, '#fe557a6b');
    halo.addColorStop(0.55, '#ff467c37');
    halo.addColorStop(1, '#ff008200');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, Y + 15);
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();
    const sun = g.createLinearGradient(0, cy - r, 0, cy + r);
    for (const [p, c] of [
      [0, '#ffed67'],
      [0.24, '#ffba42'],
      [0.45, '#ff8357'],
      [0.72, '#ff3d92'],
      [1, '#fa27a5'],
    ])
      sun.addColorStop(p, c);
    g.fillStyle = sun;
    const bands = [
      [0, 0.425],
      [0.431, 0.495],
      [0.507, 0.573],
      [0.592, 0.655],
      [0.684, 0.744],
      [0.781, 0.837],
      [0.881, 0.932],
      [0.977, 1],
    ];
    for (const [top, bottom] of bands)
      g.fillRect(cx - r, cy - r + 2 * r * top, 2 * r, 2 * r * (bottom - top));
    g.restore();
    const sea = g.createLinearGradient(0, Y, 0, h);
    sea.addColorStop(0, '#ff70c2');
    sea.addColorStop(0.085, '#a92b91');
    sea.addColorStop(0.32, '#38206c');
    sea.addColorStop(0.65, '#1a1451');
    sea.addColorStop(1, '#080c29');
    g.fillStyle = sea;
    g.fillRect(0, Y, w, h - Y);
    // The unbroken road and the valley floor share the far point of light.
    for (let i = -16; i <= 16; i++) {
      line(g, cx, Y, cx + i * w * 0.17, h, '#426ed998', 0.8);
    }
    for (let i = 1; i < 32; i++) {
      const y = Y + (h - Y) * Math.pow(i / 32, 2.4);
      line(g, 0, y, w, y, i % 4 ? '#6252aa88' : '#b764c89c', 0.75);
    }
    const blur = g.createRadialGradient(cx, Y, 0, cx, Y, w * 0.145);
    blur.addColorStop(0, '#ffb0cc99');
    blur.addColorStop(0.22, '#fc69b946');
    blur.addColorStop(1, '#e6409e00');
    g.fillStyle = blur;
    g.fillRect(cx - w * 0.145, Y - w * 0.145, w * 0.29, w * 0.29);
    skyPlate = sky;

    const sheet = document.createElement('canvas');
    panoramaWidth = Math.ceil(w * 1.28);
    sheet.width = Math.ceil(panoramaWidth * ratio);
    sheet.height = canvas.height;
    const ground = sheet.getContext('2d');
    ground.scale(ratio, ratio);
    const focal = Math.min(w * 0.77, h * 1.7);
    // Cross sections start at the pass and climb sharply into a ridge. Adjacent
    // sections share vertices; the triangular facets carry real depth shading.
    const bandsZ = [
      1.0, 1.55, 2.25, 3.12, 4.2, 5.35, 6.8, 8.3, 10.4, 12.9, 15.6, 19, 23, 28, 35, 42, 52, 65, 80,
      100,
    ];
    function ridge(side) {
      const sections = bandsZ.map((z, j) => {
        const boundary = 1.17 + 0.19 * Math.sin(z * 0.4 + side * 2) + 0.17 * Math.cos(z * 0.96);
        const jag = 1.0 + 0.55 * Math.sin(j * 1.81 + side * 0.7) + 0.3 * Math.sin(j * 3.99);
        const relief = [-0.03, 0.1, 0.26, 0.5, 1.27, 2.6, 3.7, 2.9, 3.2, 3.9, 4.7];
        return relief.map((height, k) => {
          const x = boundary + k * 0.53 + 0.25 * Math.sin(k * 0.95 + j * 0.83 + side);
          const localZ = z + (k ? 0.32 * (Math.sin(k * 8.1 + j) + 0.12) : 0);
          const y = height * (k < 3 ? 0.85 : 1.05) * jag * (1 + 0.16 * Math.sin(k * 1.8 + j * 2.7));
          return {
            x: panoramaWidth * 0.5 + (side * x * focal) / localZ,
            y: Y + ((0.95 - y) * focal) / localZ,
            worldY: y,
          };
        });
      });
      const triangle = (a, b, c, j, k, reverse) => {
        const light = Math.sin(k * 2.13 + j * 2.76 + (reverse ? 0.55 : 1.85) + side);
        const near = 1 - j / (sections.length - 1);
        const grade = Math.max(0, light);
        const hue = side < 0 ? 238 + grade * 28 : 242 - grade * 17;
        const level = 8 + grade * 16 + (1 - near) * 9;
        ground.beginPath();
        ground.moveTo(a.x, a.y);
        ground.lineTo(b.x, b.y);
        ground.lineTo(c.x, c.y);
        ground.closePath();
        ground.fillStyle = 'hsl(' + hue + ' 68% ' + level + '%)';
        ground.fill();
        const warm = (k === 2 || k === 1) && light > 0.62;
        ground.strokeStyle = warm
          ? 'rgba(252,69,190,' + (0.28 + 0.48 * near) + ')'
          : 'rgba(32,157,255,' + (0.54 + 0.46 * near) + ')';
        ground.lineWidth = 0.48 + 0.84 * near;
        ground.stroke();
      };
      for (let j = sections.length - 2; j >= 0; j--) {
        const near = sections[j],
          far = sections[j + 1];
        for (let k = near.length - 2; k >= 0; k--) {
          triangle(near[k], far[k], far[k + 1], j, k, false);
          triangle(near[k], far[k + 1], near[k + 1], j, k, true);
        }
      }
    }
    ridge(-1);
    ridge(1);
    panorama = sheet;
  }

  const mouth = () => w * 0.505;
  function pitchSpacing(depth) {
    return w * 0.071 * (0.019 + 0.981 * depth);
  }
  function position(note, depth) {
    return { x: mouth() + (note - 6) * pitchSpacing(depth), y: horizon + (h - horizon) * depth };
  }
  function roadbed() {
    const vx = mouth();
    const surface = ctx.createLinearGradient(0, horizon, 0, h);
    for (const [pos, col] of [
      [0, '#ed7cb7'],
      [0.1, '#932d78'],
      [0.26, '#532564'],
      [0.58, '#2c1c4c'],
      [1, '#18142c'],
    ])
      surface.addColorStop(pos, col);
    ctx.fillStyle = surface;
    ctx.beginPath();
    ctx.moveTo(vx - 4, horizon);
    ctx.lineTo(vx + 4, horizon);
    ctx.lineTo(vx + w * 0.49, h);
    ctx.lineTo(vx - w * 0.49, h);
    ctx.closePath();
    ctx.fill();
    for (const sign of [-1, 1])
      line(
        ctx,
        vx + sign * 4,
        horizon,
        vx + sign * w * 0.49,
        h,
        sign < 0 ? '#ee65b1' : '#66c7f5',
        1.4,
      );
    const phase = (travel * 0.6) % 1;
    for (let n = 1; n < 32; n++) {
      const t = 0.96 / (n - phase);
      if (t > 1) continue;
      const span = w * (0.005 + 0.485 * t),
        y = horizon + (h - horizon) * t;
      const lit = ctx.createLinearGradient(vx - span, 0, vx + span, 0);
      lit.addColorStop(0, '#6655b4');
      lit.addColorStop(0.5, '#f472bc');
      lit.addColorStop(1, '#565eb0');
      line(ctx, vx - span, y, vx + span, y, lit, 0.35 + t * 0.97);
    }
  }
  function strength(hit, now) {
    const elapsed = now - hit.arrival;
    if (elapsed < 0 || elapsed >= decay) return 0;
    if (stationary()) return 0.7;
    return Math.min(1, elapsed / 105) * Math.pow(1 - elapsed / decay, 1.46);
  }
  function solarInstrument(now) {
    const { cx, cy, r } = sunGeometry(),
      pitches = Array(13).fill(0);
    for (const hit of hits) pitches[hit.note] = Math.max(pitches[hit.note], strength(hit, now));
    const level = Math.max(...pitches);
    // Send a measured halo through the printed bands only after impact.
    if (level > 0) {
      const halo = ctx.createRadialGradient(cx, cy, r * 0.69, cx, cy, r * 1.45);
      halo.addColorStop(0, 'rgba(255,177,203,' + 0.32 * level + ')');
      halo.addColorStop(0.55, 'rgba(255,107,180,' + 0.36 * level + ')');
      halo.addColorStop(1, 'rgba(255,91,172,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(cx - r * 1.45, cy - r * 1.45, r * 2.9, r * 2.9);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.035, -Math.PI * 0.91, -Math.PI * 0.09);
      ctx.strokeStyle = 'rgba(255,219,221,' + 0.62 * level + ')';
      ctx.lineWidth = 1.65;
      ctx.stroke();
    }
    const start = -Math.PI * 0.88,
      end = -Math.PI * 0.12;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.1, start, end);
    ctx.strokeStyle = 'rgba(255,196,222,.48)';
    ctx.lineWidth = 0.75;
    ctx.stroke();
    for (let i = 0; i < 13; i++) {
      const angle = start + ((end - start) * i) / 12,
        c = Math.cos(angle),
        s = Math.sin(angle);
      const size = labels[i].length > 1 ? 0.055 : 0.1,
        energy = pitches[i];
      const near = r * 1.12,
        far = r * (1.12 + size + energy * 0.055);
      const resting = r * (1.12 + size);
      line(ctx, cx + c * near, cy + s * near, cx + c * resting, cy + s * resting, '#c3a0bf', 1);
      if (energy) {
        ctx.globalAlpha = energy;
        line(ctx, cx + c * near, cy + s * near, cx + c * far, cy + s * far, colors[i], 2.5);
        const tip = r * (1.16 + size),
          x = cx + c * tip,
          y = cy + s * tip;
        ctx.globalAlpha = energy;
        ctx.fillStyle = colors[i];
        ctx.beginPath();
        ctx.arc(x, y, 2 + 1.3 * energy, 0, 2 * Math.PI);
        ctx.fill();
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 14);
        glow.addColorStop(0, colors[i] + '99');
        glow.addColorStop(1, colors[i] + '00');
        ctx.fillStyle = glow;
        ctx.fillRect(x - 14, y - 14, 28, 28);
        ctx.globalAlpha = 1;
      }
    }
  }
  function strings(now) {
    for (let note = 0; note < 13; note++) {
      const here = hits.filter((hit) => hit.note === note);
      const travelling = stationary()
        ? []
        : here.filter((hit) => now >= hit.at && now < hit.arrival);
      function vibratingPoint(depth) {
        const p = position(note, depth);
        for (const hit of travelling) {
          const age = (now - hit.at) / run,
            separation = depth - (1 - age) ** 1.36;
          p.x +=
            Math.sin(separation * 42) *
            Math.exp((-separation * separation) / 0.0075) *
            w *
            0.013 *
            Math.sin(Math.PI * age) *
            (0.18 + 0.82 * depth);
        }
        return p;
      }
      const near = position(note, 1),
        far = position(note, 0),
        strand = new Path2D();
      strand.moveTo(far.x, far.y);
      if (travelling.length) {
        for (let j = 1; j < 70; j++) {
          const p = vibratingPoint(j / 70);
          strand.lineTo(p.x, p.y);
        }
      }
      strand.lineTo(near.x, near.y);
      const sharp = labels[note].length > 1;
      ctx.strokeStyle = colors[note] + (sharp ? '22' : '35');
      ctx.lineWidth = w < 550 ? 3 : 4;
      ctx.stroke(strand);
      ctx.strokeStyle = colors[note] + (sharp ? 'b5' : 'f5');
      ctx.lineWidth = sharp ? 1 : 1.55;
      ctx.stroke(strand);
      for (const hit of here) {
        if (stationary()) {
          if (now - hit.at < 160) line(ctx, far.x, far.y, near.x, near.y, '#fff0fb', 2);
          continue;
        }
        const t = (now - hit.at) / run;
        if (t < 0 || t > 1) continue;
        const depth = (1 - t) ** 1.36,
          p = vibratingPoint(depth);
        const tail = vibratingPoint(Math.min(1, depth + 0.012 + 0.082 * depth));
        const light = ctx.createLinearGradient(p.x, p.y, tail.x, Math.max(tail.y, p.y + 0.05));
        light.addColorStop(0, '#fff5fb');
        light.addColorStop(0.3, colors[note] + 'f0');
        light.addColorStop(1, colors[note] + '00');
        line(ctx, p.x, p.y, tail.x, tail.y, light, 2 + 4 * depth);
        const radius = 5 + 17 * depth;
        const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
        halo.addColorStop(0, colors[note] + 'b9');
        halo.addColorStop(0.3, colors[note] + '64');
        halo.addColorStop(1, colors[note] + '00');
        ctx.fillStyle = halo;
        ctx.fillRect(p.x - radius, p.y - radius, 2 * radius, 2 * radius);
        ctx.fillStyle = '#fff2fc';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.05 + 2.4 * depth, 0, 2 * Math.PI);
        ctx.fill();
      }
      const started = labelStarts.get(note);
      if (started === undefined) continue;
      const progress = stationary() ? 1 : Math.min(1, Math.max(0, (now - started) / labelDuration));
      ctx.save();
      ctx.globalAlpha = progress * progress * (3 - 2 * progress);
      const label = position(note, 0.935),
        text = labels[note];
      ctx.font = (sharp ? '' : 'bold ') + (w < 590 ? '10' : '12') + 'px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const labelWidth = ctx.measureText(text).width;
      ctx.fillStyle = '#19112bcc';
      ctx.fillRect(label.x - labelWidth / 2 - 2, label.y - 7, labelWidth + 4, 14);
      ctx.fillStyle = colors[note];
      ctx.fillText(text, label.x, label.y);
      ctx.restore();
    }
  }
  function render(now) {
    if (!panorama) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.drawImage(skyPlate, 0, 0, w, h);
    solarInstrument(now);
    ctx.drawImage(panorama, -0.14 * w, 0, panoramaWidth, h);
    roadbed();
    strings(now);
  }
  function tick(now) {
    frame = 0;
    if (!stationary() && now < coastUntil && lastFrame)
      travel += Math.min(0.075, (now - lastFrame) / 1000);
    hits = hits.filter((hit) => now < hit.arrival + decay);
    render(now);
    lastFrame = now;
    if (
      !document.hidden &&
      (hits.length || (!stationary() && now < Math.max(coastUntil, revealingUntil)))
    )
      frame = requestAnimationFrame(tick);
    else lastFrame = 0;
  }
  function wake() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function strike(index) {
    if (!Number.isInteger(index) || index < 0 || index >= 13) return;
    const now = performance.now();
    if (!labelStarts.has(index)) {
      labelStarts.set(index, stationary() ? -Infinity : now);
      revealingUntil = now + labelDuration;
    }
    hits.push({ note: index, at: now, arrival: now + (stationary() ? 0 : run) });
    if (hits.length > 128) hits = hits.slice(-128);
    coastUntil = now + 1500;
    wake();
  }
  function clear() {
    hits = [];
    coastUntil = 0;
    lastFrame = 0;
    render(performance.now());
  }
  function resize() {
    const box = canvas.getBoundingClientRect();
    w = box.width;
    h = box.height;
    if (!w || !h) return;
    ratio = Math.min(1.7, devicePixelRatio || 1);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    horizon = h * (w < 650 ? 0.515 : 0.48);
    atmosphere();
    render(performance.now());
  }
  function laneAt(x, y) {
    const t = (y - horizon) / (h - horizon);
    if (t < 0.052 || t > 1.03) return null;
    return Math.max(-1, Math.min(13, Math.round((x - mouth()) / pitchSpacing(Math.min(t, 1)) + 6)));
  }
  function sample(event, contact) {
    const rect = canvas.getBoundingClientRect();
    const lane = laneAt(event.clientX - rect.left, event.clientY - rect.top),
      stamp = event.timeStamp;
    if (lane === null) {
      contact.lane = null;
      contact.time = stamp;
      return;
    }
    if (lane === contact.lane) {
      contact.time = stamp;
      return;
    }
    if (contact.lane === null) {
      if (lane >= 0 && lane <= 12) onNote(lane, stamp);
    } else {
      const from = contact.lane,
        dir = Math.sign(lane - from);
      const previous = Math.max(stamp - 140, Math.min(stamp, contact.time));
      for (let index = from + dir; index !== lane + dir; index += dir) {
        if (index < 0 || index > 12) continue;
        const fraction = Math.abs((index - from) / (lane - from));
        onNote(index, previous + (stamp - previous) * fraction);
      }
    }
    contact.lane = lane;
    contact.time = stamp;
  }
  canvas.style.touchAction = 'pan-y pinch-zoom';
  on(canvas, 'pointerdown', (event) => {
    if (event.button !== 0) return;
    const rect = canvas.getBoundingClientRect(),
      y = event.clientY - rect.top;
    if (y < horizon + (h - horizon) * 0.052) return;
    const contact = { lane: null, time: event.timeStamp };
    contacts.set(event.pointerId, contact);
    canvas.setPointerCapture(event.pointerId);
    sample(event, contact);
  });
  on(canvas, 'pointermove', (event) => {
    const contact = contacts.get(event.pointerId);
    if (!contact) return;
    for (const point of event.getCoalescedEvents?.() || []) sample(point, contact);
    sample(event, contact);
  });
  function release(event) {
    contacts.delete(event.pointerId);
  }
  on(canvas, 'pointerup', release);
  on(canvas, 'pointercancel', release);
  on(canvas, 'lostpointercapture', release);
  // Canvas touch-action leaves the sky scrollable. A gesture beginning at the
  // playable end reserves the road for that finger, even during a vertical rake.
  const roadTouches = new Set();
  on(
    canvas,
    'touchstart',
    (event) => {
      const top = canvas.getBoundingClientRect().top;
      for (const touch of event.changedTouches) {
        if (touch.clientY - top >= horizon + (h - horizon) * 0.052)
          roadTouches.add(touch.identifier);
      }
      if (roadTouches.size && event.cancelable) event.preventDefault();
    },
    { passive: false },
  );
  on(
    canvas,
    'touchmove',
    (event) => {
      if (roadTouches.size && event.cancelable) event.preventDefault();
    },
    { passive: false },
  );
  function lift(event) {
    for (const touch of event.changedTouches) roadTouches.delete(touch.identifier);
  }
  on(canvas, 'touchend', lift);
  on(canvas, 'touchcancel', lift);
  on(reduced, 'change', clear);
  on(document, 'visibilitychange', () => {
    if (!document.hidden) wake();
  });
  const layout = new ResizeObserver(resize);
  layout.observe(canvas);
  const motion = new MutationObserver(clear);
  motion.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  resize();
  return {
    strike,
    clear,
    dispose() {
      layout.disconnect();
      motion.disconnect();
      cancelAnimationFrame(frame);
      contacts.clear();
      roadTouches.clear();
    },
  };
}
