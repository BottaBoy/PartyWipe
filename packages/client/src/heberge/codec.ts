// Les images d'une partie hébergée par un joueur, serrées avant de partir. Deux images de suite se ressemblent beaucoup : la précédente sert de dictionnaire, et la suivante tient dans quelques centaines d'octets.
import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
/** Ce qu'un dictionnaire peut contenir */
const FENETRE = 32768;
const fin = (b: Uint8Array): Uint8Array => b.length > FENETRE ? b.slice(b.length - FENETRE) : b;
/** Un par destinataire et par chemin. Le premier octet dit si l'image a besoin de la précédente, le deuxième la numérote. */
export class Encodeur {
  private avant: Uint8Array | null = null; private n = 0;
  code(o: unknown): Uint8Array { const b = strToU8(JSON.stringify(o)), z = deflateSync(b, { level: 5, ...(this.avant ? { dictionary: this.avant } : {}) }), out = new Uint8Array(z.length + 2); out[0] = this.avant ? 1 : 0; out[1] = this.n = (this.n + 1) & 255; out.set(z, 2); this.avant = fin(b); return out; }
  /** La prochaine image se lira toute seule : le destinataire a changé de chemin, ou il en a raté une */
  neuf(): void { this.avant = null; }
}
/** Le texte vient de l'appareil d'un autre joueur : rien là-dedans ne doit pouvoir devenir une balise ni sortir d'un attribut */
const propre = (v: unknown): unknown => typeof v === 'string' ? v.replace(/[<>"&]/g, '') : Array.isArray(v) ? v.map(propre) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [propre(k) as string, propre(x)])) : v;
export const sain = (texte: string): unknown => { const o = JSON.parse(texte) as unknown; return /[<>&\\]/.test(texte) ? propre(o) : o; };
export class Decodeur {
  private avant: Uint8Array | null = null; private n = -1;
  /** L'image, ou rien : il en manque une, il faut en redemander une entière */
  lit(b: Uint8Array): unknown {
    if (b.length < 3 || (b[0] === 1 && (!this.avant || b[1] !== ((this.n + 1) & 255)))) { this.avant = null; return null; }
    try { const t = inflateSync(b.subarray(2), b[0] === 1 ? { dictionary: this.avant! } : {}), o = sain(strFromU8(t)); this.avant = fin(t); this.n = b[1]; return o; } catch { this.avant = null; return null; }
  }
}
/** La partie entière : elle se garde chez nous et peut repartir ailleurs */
export const serre = (s: string): Uint8Array => deflateSync(strToU8(s), { level: 6 });
export const desserre = (b: Uint8Array): string => strFromU8(inflateSync(b));
