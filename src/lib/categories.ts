export const categories = [
  'artists',
  'albums',
  'scene',
  'guides',
  'inside',
] as const;

export type Category = (typeof categories)[number];
