import { describe, expect, it } from 'vitest';
import { edgeSpeed } from '@/hooks/use-drag-auto-scroll';

describe('edgeSpeed', () => {
  it('stays still in the middle of the screen', () => {
    expect(edgeSpeed(400, 0, 800)).toBe(0);
  });
  it('scrolls down near the bottom, faster closer to the edge', () => {
    const near = edgeSpeed(760, 0, 800);
    const edge = edgeSpeed(800, 0, 800);
    expect(near).toBeGreaterThan(0);
    expect(edge).toBeGreaterThan(near);
    expect(edgeSpeed(900, 0, 800)).toBe(edge);
  });
  it('scrolls up near the top', () => {
    expect(edgeSpeed(10, 0, 800)).toBeLessThan(0);
  });
  it('measures from a scrolling box, not the window', () => {
    expect(edgeSpeed(110, 100, 700)).toBeLessThan(0);
    expect(edgeSpeed(400, 100, 700)).toBe(0);
  });
  it('keeps a middle on a short box', () => {
    expect(edgeSpeed(100, 0, 200)).toBe(0);
  });
});
