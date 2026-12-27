// La fluidité d'une partie, mesurée sur l'appareil : images par seconde, et part du temps passée sous 30 images par seconde. Rien d'autre ne part que la famille de l'appareil et la taille de l'écran.
import { api } from '../ui/net';
const LENT = 34, PAUSE = 1000, CHAUFFE = 3000, MIN = 20;
export function appareil(ua = navigator.userAgent, doigts = navigator.maxTouchPoints): string { return /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && doigts > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : /Linux|CrOS/.test(ua) ? 'Linux' : 'Autre'; }
export class Cadence {
  private raf = 0; private avant = 0; private debut = 0; n = 0; ms = 0; lent = 0;
  constructor() { this.raf = requestAnimationFrame(this.image); }
  image = (t: number): void => { this.raf = requestAnimationFrame(this.image); this.compte(t); };
  /** Une image de plus. L'onglet caché ou les premières secondes de chargement ne comptent pas. */
  compte(t: number): void { this.debut ||= t; const d = t - this.avant; this.avant = t; if (t - this.debut < CHAUFFE || d <= 0 || d > PAUSE) return; this.n++; this.ms += d; if (d > LENT) this.lent += d; }
  bilan(): { ips: number; lent: number; duree: number } | null { return this.ms < MIN * 1000 ? null : { ips: Math.round(this.n / this.ms * 1e4) / 10, lent: Math.round(this.lent / this.ms * 1000) / 1000, duree: Math.round(this.ms / 1000) }; }
  /** La partie est finie : la mesure part, sans déranger personne si elle se perd */
  fin(): void { cancelAnimationFrame(this.raf); const b = this.bilan(); if (b) void api('POST', '/api/mesure', { ...b, appareil: appareil(), ecran: `${innerWidth}x${innerHeight}@${Math.min(9, Math.round(devicePixelRatio * 100) / 100)}` }).catch(() => null); }
}
