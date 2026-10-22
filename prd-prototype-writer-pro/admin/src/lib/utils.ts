export function cn(...classes: (string | false | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function parseViewport(vp: string): { width: number; height: number } {
  const [w, h] = vp.split('x').map(Number);
  return { width: w || 390, height: h || 780 };
}
