export type Anchor = {
  x: number;
  y: number;
  z: number;
  phase: number;
  width: number;
  ratio: number;
};
// Stable positions and varied proportions follow the supplied Figma layout.
export const slots = [
  [0.157, 0.16, 0.114, 1.5],
  [0.408, 0.17, 0.084, 1.375],
  [0.8, 0.15, 0.129, 1.77],
  [0.06, 0.47, 0.076, 1.43],
  [0.23, 0.6, 0.084, 1.49],
  [0.47, 0.57, 0.091, 1.5],
  [0.665, 0.43, 0.106, 1.4],
  [0.895, 0.65, 0.091, 1.5],
  [0.6, 0.8, 0.099, 1.55],
  [0.32, 0.85, 0.084, 1.57],
] as const;
export function makeLayout(random: () => number = Math.random): Anchor[] {
  return slots.map(([x, y, width, ratio]) => ({
    x,
    y,
    width,
    ratio,
    z: 0,
    phase: random() * Math.PI * 2,
  }));
}
