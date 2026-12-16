// Wooden mount geometry and timing from The Swap Sheet visit 06.
const duration = 940;
const contact = 0.4;

// Keeping all three parts on one clock ties the ink transfer to physical contact,
// even when a browser skips one of the frames on the approach.
export const parkedPose =
  'translate(-18px,-127px) rotateZ(-8deg) rotateY(-16deg) rotateX(35deg) scale3d(.85,.85,.85)';
const landingPose = 'translate(0,0) rotateZ(0deg) rotateY(0deg) rotateX(28deg) scale3d(1,1,1)';
const blockMotion = [
  { offset: 0, transform: parkedPose },
  {
    offset: 0.17,
    transform:
      'translate(-9px,-114px) rotateZ(-10deg) rotateY(-21deg) rotateX(40deg) scale3d(.93,.93,.93)',
    easing: 'ease-out',
  },
  {
    offset: 0.28,
    transform: 'translate(0,-53px) rotateZ(-3deg) rotateY(-9deg) rotateX(34deg) scale3d(1,1,1)',
    easing: 'ease-in',
  },
  { offset: contact, transform: landingPose },
  {
    offset: 0.425,
    transform: 'translate(0,2px) rotateZ(0deg) rotateY(0deg) rotateX(28deg) scale3d(1,1,.95)',
  },
  {
    offset: 0.57,
    transform: 'translate(0,2px) rotateZ(0deg) rotateY(0deg) rotateX(28deg) scale3d(1,1,.95)',
  },
  { offset: 0.64, transform: landingPose, easing: 'ease-out' },
  {
    offset: 0.83,
    transform:
      'translate(8px,-102px) rotateZ(6deg) rotateY(14deg) rotateX(37deg) scale3d(.96,.96,.96)',
    easing: 'ease-in-out',
  },
  { offset: 1, transform: parkedPose },
];
export const parkedShadow = 'translate(-14px,-123px) rotate(-8deg) scale(.82,.72)';
const shadowMotion = [
  { offset: 0, opacity: 0.3, filter: 'blur(2px)', transform: parkedShadow },
  {
    offset: 0.22,
    opacity: 0.18,
    filter: 'blur(9px)',
    transform: 'translate(6px,-66px) scale(.94)',
  },
  { offset: contact, opacity: 0.38, filter: 'blur(1px)', transform: 'translate(1px,2px)' },
  { offset: 0.6, opacity: 0.38, filter: 'blur(1px)', transform: 'translate(1px,2px)' },
  {
    offset: 0.82,
    opacity: 0.18,
    filter: 'blur(9px)',
    transform: 'translate(15px,-70px) scale(.91)',
  },
  { offset: 1, opacity: 0.3, filter: 'blur(2px)', transform: parkedShadow },
];
const paperMotion = [
  { offset: 0, transform: 'translateY(0)' },
  { offset: contact, transform: 'translateY(0)' },
  { offset: 0.425, transform: 'translateY(2px)' },
  { offset: 0.57, transform: 'translateY(2px)' },
  { offset: 0.66, transform: 'translateY(0)' },
  { offset: 1, transform: 'translateY(0)' },
];

// Cross-section of the wooden mount, from the foam cushion to the indexing face.
// The two long sides are scooped inward for the fingertips.
const section = [
  [6, 2],
  [8, 0],
  [11, 0],
  [14, 2.4],
  [18, 5.4],
  [22, 6.5],
  [25, 6.5],
  [29, 5.6],
  [33, 3.6],
  [36, 1.3],
  [39, 0],
  [42, 0],
  [44, 1],
  [45, 2],
];
export function shapeMount(block) {
  if (block.querySelector('.die-flute')) return;
  const width = block.offsetWidth || 174;
  const height = 45;
  const depth = 142;
  const bevel = 4;
  const endOutline = [];
  for (const [z, inset] of section) endOutline.push(inset + bevel + 'px ' + (height - z) + 'px');
  for (const [z, inset] of [...section].reverse())
    endOutline.push(width - inset - bevel + 'px ' + (height - z) + 'px');
  block.style.setProperty('--end-profile', 'polygon(' + endOutline.join(',') + ')');

  for (const side of ['left', 'right']) {
    for (let i = 1; i < section.length; i++) {
      const [low, loInset] = section[i - 1];
      const [high, hiInset] = section[i];
      const left = side === 'left';
      const x = left ? hiInset : width - hiInset;
      const dx = left ? loInset - hiInset : hiInset - loInset;
      const dz = high - low;
      const strip = document.createElement('span');
      strip.className = 'die-flute';
      // A fraction of a pixel of overlap covers the seams between tangent planes.
      strip.style.width = Math.hypot(dx, dz) + 0.25 + 'px';
      strip.style.transform =
        'translate3d(' +
        x +
        'px,' +
        bevel +
        'px,' +
        high +
        'px) rotateY(' +
        Math.atan2(dz, dx) +
        'rad)';
      strip.style.backgroundPositionX = -high + 'px';
      strip.style.setProperty(
        '--light',
        String(Math.max(0.58, 0.84 + (0.3 * (hiInset - loInset)) / dz + (left ? 0.06 : 0))),
      );
      block.append(strip);

      // Join the sloping grip to each end with a narrow, eased corner.
      const length = Math.hypot(dx, dz);
      const alongX = (left ? 1 : -1) / Math.SQRT2;
      for (const front of [false, true]) {
        const alongY = (front ? 1 : -1) / Math.SQRT2;
        const y = front ? depth - bevel : bevel;
        const corner = document.createElement('span');
        corner.className = 'die-corner';
        corner.style.width = bevel * Math.SQRT2 + 0.2 + 'px';
        corner.style.height = length + 0.2 + 'px';
        corner.style.transform =
          'matrix3d(' +
          [
            alongX,
            alongY,
            0,
            0,
            dx / length,
            0,
            -dz / length,
            0,
            (-alongY * dz) / length,
            (alongX * dz) / length,
            (-alongY * dx) / length,
            0,
            x,
            y,
            high,
            1,
          ].join(',') +
          ')';
        block.append(corner);
      }
    }
  }
}

export function pressBlock(block, shadow, paper, onContact, onFinish) {
  const timing = { duration, fill: 'both' };
  const effects = [
    block.animate(blockMotion, timing),
    shadow.animate(shadowMotion, timing),
    paper.animate(paperMotion, timing),
  ];
  for (const effect of effects) {
    effect.pause();
    effect.currentTime = 0;
  }
  let frame,
    printed = false;
  const start = performance.now();
  function stop() {
    cancelAnimationFrame(frame);
    effects.forEach((effect) => effect.cancel());
  }
  function draw(now) {
    const elapsed = Math.min(duration, Math.max(now - start, 0));
    for (const effect of effects) effect.currentTime = elapsed;
    if (!printed && elapsed >= duration * contact) {
      printed = true;
      onContact();
    }
    if (elapsed === duration) {
      stop();
      onFinish();
    } else frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return stop;
}
