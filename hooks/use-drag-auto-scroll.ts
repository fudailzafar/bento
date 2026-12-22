import { useCallback, useEffect, useRef } from 'react';
import type { ItemCallback } from 'react-grid-layout';

// Scrolls the page while a widget is dragged near the top or bottom edge, so
// it can be carried past what is on screen. A phone needs this most: the
// drag handle stops the finger from scrolling the page itself.
//
// The drag library only moves a widget when the pointer moves, and reads
// where it is against the grid's place on screen. So after each scroll the
// last move is sent again: the same finger position over a grid that has
// moved, and the widget keeps up with the page.

// How close to an edge, in px, scrolling starts.
const EDGE = 90;
// Fastest scroll, in px a second, with the pointer at the very edge.
const MAX_SPEED = 1100;
// A slow frame counts as at most this long, in ms, so the page never jumps.
const MAX_FRAME = 100;

type MoveEvent = MouseEvent | TouchEvent;

const yOf = (event: MoveEvent) =>
  'touches' in event
    ? (event.touches[0] ?? event.changedTouches[0])?.clientY
    : event.clientY;

// The nearest box that scrolls up and down (the editor's phone preview), or
// the page itself.
function scrollerOf(el: Element | null): HTMLElement {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight
    )
      return node;
  }
  return document.scrollingElement as HTMLElement;
}

// How fast to scroll, in px a second: negative goes up. Faster closer to an
// edge.
export function edgeSpeed(y: number, top: number, bottom: number) {
  const height = bottom - top;
  const edge = Math.min(EDGE, height / 4);
  if (y < top + edge) return -MAX_SPEED * Math.min(1, (top + edge - y) / edge);
  if (y > bottom - edge)
    return MAX_SPEED * Math.min(1, (y - (bottom - edge)) / edge);
  return 0;
}

export function useDragAutoScroll() {
  const drag = useRef<{
    scroller: HTMLElement;
    // The latest real move; none until the pointer has moved.
    last: MoveEvent | null;
    y: number;
  }>(null);
  const frame = useRef(0);
  // When the last frame ran, so the speed holds however fast frames come.
  const lastFrame = useRef(0);
  // Set while a move is sent again, so it isn't taken for a new one.
  const resending = useRef(false);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    drag.current = null;
  }, []);

  const step = useCallback(function step(now: number) {
    frame.current = 0;
    const current = drag.current;
    if (!current) return;
    const elapsed = Math.min(MAX_FRAME, now - (lastFrame.current || now));
    lastFrame.current = now;
    const { scroller } = current;
    const page = scroller === document.scrollingElement;
    const box = page
      ? { top: 0, bottom: window.innerHeight }
      : scroller.getBoundingClientRect();
    const distance =
      (edgeSpeed(current.y, box.top, box.bottom) * elapsed) / 1000;
    if (distance) {
      const before = scroller.scrollTop;
      scroller.scrollTop = before + distance;
      // At the top or bottom nothing moves, and nothing needs sending.
      if (scroller.scrollTop !== before && current.last) {
        resending.current = true;
        document.dispatchEvent(current.last);
        resending.current = false;
      }
    }
    frame.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const onMove = (event: MoveEvent) => {
      const current = drag.current;
      // The moves sent above come back here too; only new ones count.
      if (!current || resending.current) return;
      const y = yOf(event);
      if (y === undefined) return;
      current.last = event;
      current.y = y;
    };
    const options = { capture: true, passive: true };
    document.addEventListener('mousemove', onMove, options);
    document.addEventListener('touchmove', onMove, options);
    return () => {
      document.removeEventListener('mousemove', onMove, options);
      document.removeEventListener('touchmove', onMove, options);
      stop();
    };
  }, [stop]);

  const onDragStart: ItemCallback = useCallback(
    (_layout, _old, _item, _placeholder, event, element) => {
      const y = yOf(event as unknown as MoveEvent);
      if (y === undefined) return;
      drag.current = {
        scroller: scrollerOf(element),
        last: null,
        y,
      };
      lastFrame.current = 0;
      if (!frame.current) frame.current = requestAnimationFrame(step);
    },
    [step]
  );

  const onDragStop: ItemCallback = useCallback(() => stop(), [stop]);

  return { onDragStart, onDragStop };
}
