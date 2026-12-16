export const choices = [
  ['side-by-side', 'Side by side · simple view'],
  ['windows-98', 'Windows 98'],
  ['bauhaus', 'Bauhaus'],
  ['cyberpunk', 'Cyberpunk'],
  ['geocities', 'The Swap Sheet'],
  ['solarized-dark', 'Solarized'],
  ['synthwave', 'Synthwave'],
] as const;
export type World = (typeof choices)[number][0];
export type Choice = (typeof choices)[number][0];
export const simple = choices[0][0],
  windows = choices[1][0],
  bauhaus = choices[2][0],
  cyberpunk = choices[3][0],
  swap = choices[4][0],
  solar = choices[5][0],
  synth = choices[6][0];
export const connected: readonly World[] = choices.map(([id]) => id);
export const isConnected = (id: Choice): id is World => connected.some((world) => world === id);

// Self-contained so exactly the same resolver can run before CSS and React.
export function resolveWorld(value: string | null, available: readonly string[]) {
  const slug = value === 'windows98' ? 'windows-98' : value;
  return (slug && available.includes(slug) ? slug : available[0]) as World;
}

export const fonts = [
  'Arial',
  'Times New Roman',
  'Courier New',
  'Verdana',
  'Georgia',
  'Trebuchet MS',
  'Comic Sans MS',
];
export const sizes = [10, 11, 12, 13, 14, 16, 18, 20, 24];
export const defaults = {
  size: 100,
  colours: 'original',
  spacing: false,
  narrow: false,
  font: 'Arial',
  points: 13,
  motion: true,
  monitor: false,
};
export type Settings = typeof defaults;

function bootstrap(
  resolve: typeof resolveWorld,
  active: string[],
  initial: Settings,
  families: string[],
  points: number[],
) {
  // The Pages Router can replace a fragment entry before later listeners
  // run. Register first and let the hydrated app handle its own entries.
  window.addEventListener('popstate', (event) =>
    (window as Window & { pairPop?: (event: PopStateEvent) => void }).pairPop?.(event),
  );
  const root = document.documentElement;
  root.dataset.boot = 'true';
  window.addEventListener(
    'load',
    () => {
      // A load event can arrive just before hydration. Keep SSR geometry
      // intact in that case, and expose ordinary links on script failure.
      window.setTimeout(() => {
        if (!root.dataset.ready) root.dataset.fallback = 'true';
      }, 600);
    },
    { once: true },
  );
  const query = new URLSearchParams(location.search);
  const read = (key: string, tab = false) => {
    try {
      return (tab ? sessionStorage : localStorage).getItem(key);
    } catch {
      return null;
    }
  };
  const saved = read('site-theme');
  const theme = resolve(query.get('world') ?? history.state?.pair?.world ?? saved, active);
  const prefs = {
    ...initial,
    motion: read('site-motion') !== 'off',
    monitor: read('site-monitor-effect') === 'on',
  };
  try {
    const r = JSON.parse(read('pair-reading') || '{}');
    if ([100, 125, 150, 200].includes(r.size)) prefs.size = r.size;
    if (['dark', 'light'].includes(r.colours)) prefs.colours = r.colours;
    prefs.spacing = !!r.spacing;
    prefs.narrow = !!r.narrow;
    const w = JSON.parse(read('pair-wordpad', true) || '{}');
    if (families.includes(w.font)) prefs.font = w.font;
    if (points.includes(w.points)) prefs.points = w.points;
  } catch {
    /* Safe defaults for corrupt optional settings. */
  }
  // Load the diagonal titles before first paint without charging other worlds for them.
  if (theme === 'cyberpunk' || theme === 'synthwave') {
    const font = document.createElement('link');
    font.rel = 'preload';
    font.as = 'font';
    font.type = 'font/woff2';
    font.crossOrigin = 'anonymous';
    font.href = '/pair/signal/barlow-800.woff2';
    document.head.append(font);
  }
  root.dataset.theme = theme;
  root.dataset.motion = prefs.motion ? 'on' : 'off';
  root.dataset.monitor = String(prefs.monitor);
  if (prefs.colours !== 'original') root.dataset.colours = prefs.colours;
  root.toggleAttribute('data-spacing', prefs.spacing);
  root.toggleAttribute('data-narrow', prefs.narrow);
  root.toggleAttribute('data-large', prefs.size >= 150);
  root.style.setProperty('--pair-size', prefs.size + '%');
  root.style.setProperty('--w98-reading-font', '"' + prefs.font + '", Arial, sans-serif');
  root.style.setProperty('--w98-reading-size', prefs.points + 'pt');
  Object.assign(window, {
    pairBoot: { theme, prefs, saved, entry: history.state?.pair, override: query.has('world') },
  });
}

export const earlyScript = () =>
  '(' +
  bootstrap.toString() +
  ')(' +
  resolveWorld.toString() +
  ',' +
  [connected, defaults, fonts, sizes].map((x) => JSON.stringify(x)).join(',') +
  ');';
