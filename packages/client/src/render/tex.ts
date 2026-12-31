// Textures : chaque dessin SVG est peint une fois, à la taille de l'écran, puis gardé.
import { Texture } from 'pixi.js';
import { FORMES } from '../art/art';
export interface Tx { tex: Texture; ax: number; ay: number; w: number; h: number; ready: boolean; res: number }
const cache = new Map<string, Tx>(), jobs = new Set<Promise<void>>();
let RES = 2;
export const setRes = (r: number) => { RES = Math.max(1, Math.min(2.4, r)); };
/** vb : cadre du dessin [x, y, largeur, hauteur], l'origine (0,0) est le point au sol */
export function tx(key: string, body: () => string, vb: [number, number, number, number], k = 1, /** Un grand dessin que la caméra survole : des copies plus petites évitent que ses traits fins scintillent */ mip = false): Tx {
  const id = `${key}@${RES * k}${FORMES.on ? '!' : ''}`, old = cache.get(id); if (old) return old;
  const [x, y, w, h] = vb, res = RES * k, t: Tx = { tex: Texture.EMPTY, ax: -x / w, ay: -y / h, w, h, ready: false, res };
  cache.set(id, t);
  const job = (async () => {
    const img = new Image(), url = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${Math.ceil(w * res)}" height="${Math.ceil(h * res)}">${body()}</svg>`], { type: 'image/svg+xml' }));
    try { await new Promise<void>((ok, ko) => { img.onload = () => ok(); img.onerror = () => ko(new Error(`dessin ${key}`)); img.src = url; }); const c = document.createElement('canvas'); c.width = Math.ceil(w * res); c.height = Math.ceil(h * res); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); t.tex = Texture.from({ resource: c, alphaMode: 'premultiply-alpha-on-upload', ...(mip ? { autoGenerateMipmaps: true, mipmapFilter: 'linear' } : {}) } as never); t.ready = true; }
    catch (e) { console.error(e); } finally { URL.revokeObjectURL(url); }
  })();
  jobs.add(job); void job.finally(() => jobs.delete(job));
  return t;
}
export const ready = () => Promise.all([...jobs]);
