// Les petits effets des tombes : les fantômes sortent, puis la paix.
import type { Outils } from './talents';
export function petitTombe(o: Outils, k: string, x: number, y: number): boolean {
  if (k === 'fantomes') { o.secoue(.6); o.ring(x, y, 120, 0x7fb4d8, .8, 11); o.ring(x, y, 74, 0xe6f4ff, .6, 7); o.pop(x, y - 118, 'Bouuuh !', 'pwK', 28, 1.3, 26); for (let i = 0; i < 12; i++) o.bit('gemme', x + Math.cos(i * .52) * 30, y - 10, 0xbfe3ff, .45, .8, Math.cos(i * .52) * 130, -60 - Math.abs(Math.sin(i)) * 90, -40); return true; }
  if (k === 'venge') { o.ring(x, y, 150, 0xf2c54b, 1, 12); o.ring(x, y, 90, 0x8cc152, .8, 8); o.pop(x, y - 118, 'Vengés !', 'pwG', 32, 1.5, 34); for (let i = 0; i < 14; i++) o.bit(i % 2 ? 'feuille' : 'piece', x, y - 30, 0xffffff, .5, 1, Math.cos(i * .45) * 170, -120 - Math.random() * 110, 420); return true; }
  return false;
}
