// « Couleurs et formes marquées » : chaque piège ennemi a des dents, tournées vers l'intérieur. On le reconnaît à sa forme, sans compter sur le rouge.
import type { Graphics } from 'pixi.js';
import type { Snap } from '@pw/engine';
const INK = 0x3a2010, CREAM = 0xfffbef;
/** Une dent posée en x, y, qui pointe vers l'angle a */
function dent(g: Graphics, x: number, y: number, a: number, l = 15, w = 8): void { const c = Math.cos(a), s = Math.sin(a); g.poly([x - s * w, y + c * w, x + c * l, y + s * l, x + s * w, y - c * w]); }
export function dents(g: Graphics, z: Snap['z'][number]): void {
  const [, k, x, y, r, a, w] = z; if (r < 20) return;
  if (k === 'ligne') { const c = Math.cos(a), s = Math.sin(a), n = Math.max(2, Math.round(r / 46)); for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const l = (i + .5) / n * r; dent(g, x + c * l - s * w * q, y + s * l + c * w * q, a - q * Math.PI / 2, Math.min(15, w * .7)); } }
  else if (k === 'cone') { const n = Math.max(3, Math.round(r * w * 2 / 46)); for (let i = 0; i < n; i++) { const b = a - w + (i + .5) / n * w * 2; dent(g, x + Math.cos(b) * r, y + Math.sin(b) * r, b + Math.PI); } }
  else { const n = Math.max(6, Math.min(40, Math.round(r * 6.283 / 46))); for (let i = 0; i < n; i++) { const b = i / n * 6.283; dent(g, x + Math.cos(b) * r, y + Math.sin(b) * r, b + Math.PI); } }
  g.fill({ color: CREAM, alpha: .95 }).stroke({ color: INK, width: 2.4 });
}
