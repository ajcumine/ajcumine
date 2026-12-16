import React, { useLayoutEffect, useRef, useState } from 'react';

interface Props {
  kind: 'code' | 'table';
  label: string;
  className?: string;
  block?: string;
}

// The viewport owns both scrolling and focus, including when the optional
// syntax highlighter replaces a plain pre or a different theme loads.
export function OverflowRegion({
  children,
  kind,
  label,
  className = '',
  block,
}: React.PropsWithChildren<Props>) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<'pending' | 'none' | 'left' | 'right' | 'both'>('pending');
  useLayoutEffect(() => {
    const box = ref.current!;
    const measure = () => {
      const range = box.scrollWidth - box.clientWidth;
      setEdge(
        range < 2
          ? 'none'
          : box.scrollLeft < 1
            ? 'right'
            : box.scrollLeft >= range - 1
              ? 'left'
              : 'both',
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    const changes = new MutationObserver(() => {
      observer.disconnect();
      observer.observe(box);
      if (box.firstElementChild) observer.observe(box.firstElementChild);
      measure();
    });
    changes.observe(box, { childList: true, subtree: true });
    box.addEventListener('scroll', measure, { passive: true });
    measure();
    return () => {
      box.removeEventListener('scroll', measure);
      observer.disconnect();
      changes.disconnect();
    };
  }, []);
  const wide = edge !== 'none';
  return (
    <div className={'reading-region ' + kind + '-region'} data-block={block}>
      {wide && edge !== 'pending' && (
        <span className="scroll-cue" aria-hidden="true">
          {edge === 'right'
            ? 'Scroll right →'
            : edge === 'left'
              ? '← Scroll left'
              : '↔ Scroll sideways'}
        </span>
      )}
      <div
        ref={ref}
        className={'reading-scroll ' + className}
        tabIndex={wide ? 0 : undefined}
        onKeyDown={(event) => {
          if (
            !wide ||
            event.target !== event.currentTarget ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            !window.getSelection()?.isCollapsed
          )
            return;
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          event.currentTarget.scrollBy({
            left: event.key === 'ArrowRight' ? 40 : -40,
            behavior: 'instant',
          });
        }}
        role={wide ? 'region' : undefined}
        aria-label={wide ? label + ' · Scroll horizontally with the arrow keys' : undefined}
      >
        {children}
      </div>
    </div>
  );
}
