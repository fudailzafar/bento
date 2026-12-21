// bento's widget shapes, by width and height on the grid.
export type TileSize = 'bar' | 'small' | 'wide' | 'tall' | 'large';

export function tileSize(w: number, h: number): TileSize {
  if (h <= 1) return 'bar';
  if (w >= 2) return h >= 4 ? 'large' : 'wide';
  return h >= 4 ? 'tall' : 'small';
}

// Width over height of a tile on bento's desktop grid (175px or 390px a side).
export function tileAspect(w: number, h: number) {
  return (w >= 2 ? 390 : 175) / (h >= 4 ? 390 : h <= 1 ? 67.5 : 175);
}
