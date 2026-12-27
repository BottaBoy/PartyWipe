// Un calque de dessin, avec un raccourci pour ce qui revient à chaque image : ombres au sol et barres de vie.
// Un dessin libre est redécoupé en triangles à chaque image ; ici, une petite image est simplement posée au bon endroit, à la bonne taille.
import { Graphics, Particle, ParticleContainer, Rectangle, Texture } from 'pixi.js';
const INK = 0x3a2010;
let planche: { rond: Texture; barre: Texture; plein: Texture } | null = null;
function dessins() {
  if (planche) return planche; const c = document.createElement('canvas'); c.width = 256; c.height = 96; const q = c.getContext('2d')!; q.fillStyle = '#fff'; q.beginPath(); q.arc(47, 47, 45, 0, 7); q.fill(); q.beginPath(); q.roundRect(100, 4, 144, 30, 14); q.fill(); q.fillRect(100, 48, 40, 40);
  const s = Texture.from(c).source, t = (x: number, y: number, w: number, h: number) => new Texture({ source: s, frame: new Rectangle(x, y, w, h) }); return planche = { rond: t(2, 2, 90, 90), barre: t(100, 4, 144, 30), plein: t(104, 52, 32, 32) };
}
class Grains extends ParticleContainer {
  private n = 0; constructor(private quoi: ('rond' | 'barre' | 'plein')[]) { super({ dynamicProperties: { position: true, vertex: true, rotation: false, color: true, uvs: false }, texture: dessins().rond }); }
  vide(): void { this.n = 0; }
  /** Les grains en trop attendent, sans taille : rien n'est créé ni détruit d'une image à l'autre */
  fin(): void { const l = this.particleChildren; for (let i = this.n; i < l.length; i++) l[i].scaleX = 0; }
  pose(x: number, y: number, w: number, h: number, couleur: number, alpha: number): void {
    const k = this.quoi[this.n % this.quoi.length], t = dessins()[k]; let p = this.particleChildren[this.n] as Particle | undefined; if (!p) this.addParticle(p = new Particle({ texture: t })); this.n++; p.x = x; p.y = y; p.scaleX = w / t.orig.width; p.scaleY = h / t.orig.height; if (p.tint !== couleur) p.tint = couleur; if (p.alpha !== alpha) p.alpha = alpha;
  }
}
export class Calque extends Graphics {
  readonly ombres = new Grains(['rond']); readonly barres = new Grains(['barre', 'plein']);
  vide(): this { this.ombres.vide(); this.barres.vide(); return this.clear(); }
  fin(): void { this.ombres.fin(); this.barres.fin(); }
  /** Une ellipse pleine, posée au sol */
  ombre(x: number, y: number, rx: number, ry: number, couleur = INK, alpha = .26): void { this.ombres.pose(x - rx, y - ry, rx * 2, ry * 2, couleur, alpha); }
  /** Une barre de vie centrée sur x : le fond à l'encre, puis la part remplie */
  barre(x: number, y: number, w: number, h: number, part: number, couleur: number): void { const m = h * .27; this.barres.pose(x - w / 2, y, w, h, INK, 1); this.barres.pose(x - w / 2 + m, y + m, Math.max(0, (w - 2 * m) * Math.min(1, part)), h - 2 * m, couleur, 1); }
}
