import { useEffect, useRef, useState } from 'react';
import { DESKTOP_MIN_WIDTH } from '@/lib/layout';

// Which bento layout fits the window, and the grid's width (tile height
// follows it, so squares stay square). Both are unknown until measured.
export function useGridSize(mounted: boolean) {
  const [isWide, setIsWide] = useState<boolean | null>(null);
  const [width, setWidth] = useState(0);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${DESKTOP_MIN_WIDTH}px)`);
    const onChange = () => setIsWide(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    // While the window is resized the tiles follow it at once; the spring
    // returns 150ms after it stops.
    let settle: ReturnType<typeof setTimeout>;
    const follow = () => {
      wrapper.current?.setAttribute('data-resizing', '');
      clearTimeout(settle);
      settle = setTimeout(
        () => wrapper.current?.removeAttribute('data-resizing'),
        150
      );
    };
    // Only a change of width counts: the grid growing taller as tiles move
    // must not cut its own spring short.
    let lastWidth = 0;
    const observer = new ResizeObserver(([entry]) => {
      const next = entry.contentRect.width;
      setWidth(next);
      if (lastWidth && next !== lastWidth) follow();
      lastWidth = next;
    });
    if (wrapper.current) {
      // Read the width now too; the observer may not fire in a hidden tab.
      lastWidth = wrapper.current.getBoundingClientRect().width;
      setWidth(lastWidth);
      observer.observe(wrapper.current);
    }
    return () => {
      mql.removeEventListener('change', onChange);
      observer.disconnect();
      clearTimeout(settle);
    };
  }, [mounted]);

  return { wrapper, isWide, width };
}
