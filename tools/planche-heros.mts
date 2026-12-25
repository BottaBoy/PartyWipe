// Planche des six héros de la 1.5 : corps, accessoires, renforts, icônes. npx tsx tools/planche-heros.mts sortie.html
import * as A from '../packages/client/src/art/art.ts';
import { HEROES, PASSIVES, type HeroId } from '../packages/engine/src/index.ts';
import fs from 'node:fs';
const N = ['demoniste', 'voleuse', 'artificier', 'paladine', 'druide', 'barde'] as HeroId[], cell = (h: string, t: string, w = 150) => `<div style="width:${w}px;text-align:center;font:12px sans-serif">${h}<br>${t}</div>`;
let o = '<body style="background:#E3CB96;margin:8px"><style>.full{width:150px;height:140px}.ic{width:56px;height:56px}.row{display:flex;flex-wrap:wrap;gap:4px}svg{overflow:visible}</style>';
o += '<div class=row>' + N.map((h) => cell(A.heroFull(h, [], 'moi'), h)).join('') + '</div><div class=row>' + N.map((h) => cell(A.heroFull(h, HEROES[h].visibles, 'allie'), h + ' +')).join('') + '</div>';
o += '<div class=row>' + ['ours', 'demon', 'diablotin', 'tourelle', 'baril'].map((k) => cell(A.svgWrap(A.border(A.autreBody(k), 'moi'), k === 'ours' || k === 'demon' ? '-80 -130 160 145' : '-60 -100 120 110', 'full'), k)).join('') + '</div>';
const P = [...new Set(N.flatMap((h) => [...HEROES[h].visibles, ...HEROES[h].stats]).concat(['bandeau', 'couronneos', 'chaussons', 'rebond', 'flammeches']))];
o += '<div class=row>' + P.map((i) => cell(A.icon(A.passiveIcon(i)), i, 70)).join('') + '</div><div class=row>' + N.flatMap((h) => HEROES[h].skills).map((s) => cell(`<div style="width:44px;height:44px;margin:auto;background:#FBF3DF">${A.pic(s)}</div>`, s, 62)).join('') + ['malefice', 'bombe', 'dague', 'boulon', 'feuille', 'note'].map((s) => cell(A.icon(A.shotArt[s]()), s, 62)).join('') + ['archere', 'necro'].map((h) => cell(A.heroFull(h as HeroId, HEROES[h as HeroId].visibles, 'moi'), h + ' +')).join('') + '</div>';
void PASSIVES; fs.writeFileSync(process.argv[2], o);
