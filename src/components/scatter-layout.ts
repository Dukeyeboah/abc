export type Anchor = { x: number; y: number; z: number; phase: number };
export const slots = [
  [0.16, 0.21],
  [0.49, 0.19],
  [0.81, 0.2],
  [0.105, 0.47],
  [0.365, 0.46],
  [0.635, 0.48],
  [0.885, 0.49],
  [0.19, 0.8],
  [0.5, 0.79],
  [0.8, 0.81],
] as const;

/** Shuffle slots, not reading order: the keyboard order always stays predictable. */
export function makeLayout(random: () => number = Math.random): Anchor[] {
  const order = slots.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order.map((index) => ({
    x: slots[index][0],
    y: slots[index][1],
    z: (random() - 0.5) * 0.85,
    phase: random() * Math.PI * 2,
  }));
}

export function exchangeNeighbours(
  layout: Anchor[],
  random: () => number = Math.random,
): Anchor[] {
  const a = Math.floor(random() * layout.length);
  const near = layout
    .map((anchor, i) => ({
      i,
      distance: Math.hypot(anchor.x - layout[a].x, anchor.y - layout[a].y),
    }))
    .filter((item) => item.i !== a)
    .sort((x, y) => x.distance - y.distance);
  const b = near[Math.floor(random() * Math.min(2, near.length))].i;
  return layout.map((anchor, i) =>
    i === a
      ? { ...anchor, x: layout[b].x, y: layout[b].y }
      : i === b
        ? { ...anchor, x: layout[a].x, y: layout[a].y }
        : anchor,
  );
}
