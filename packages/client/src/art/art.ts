// Peinture : assemble les personnages, leurs passifs visibles et le contour de couleur (vert : à moi, bleu : alliés, rouge : ennemis).
import { FIG, PIG, P, L, G, at, circ, g, gear, glyph, K, LA, VE, OR, VT, BC, MA, PA } from './figures.js';
import { PASSIVES, type HeroId, type MobId } from '@pw/engine';
import { CADRE_D, MONSTRES_D, PIEGES, TIRS_D, obstacle, porte } from './donjons';
import { COSTAUDS, MALS, TIRS_C } from './costauds';
import { habille, tavernier } from './epiques';
import { CADRE_MAITRE, MAITRE_ART, cadreMaitre, de20 } from './maitre';
export { cadreMaitre };
import { DICO, LEG_ICONES, MARTEAU, METEORE, ULT, cheval, pattes, vache } from './ultimes';
import { CADRE_M, DECOR_M, MONSTRES_M, TIRS_M, balourdNu } from './montagne';
import { CADRE_T, DECOR_T, MONSTRES_T, ROI_ART, TIRS_TR, blocBord, pyloneArt } from './trone';
import { COIFFE, HEROS, TIRS_H, TOURNE, arme } from './heros';
import { CADRE_B, CADRE_CAT, CADRE_F, CADRE_O, DECOR_B, MONSTRES_B, OBJETS, TIRS_B, catalogue, chapitre, etagereFace, pointArt } from './archives';
import { CADRE_C as CADRE_CO, DECOR_C, MONSTRES_C, POSES_C, TIRS_C as TIRS_CV, dameArt, type PoseC } from './convoi';
import { CADRE_MAISON, CADRE_V, DECOR_V, MONSTRES_V, POSES_V, TIRS_V, TRAIT_ART, gensArt } from './village';
import { ame, spectre, stele, traine } from './tombes';
import { CHOSES, MONSTRES } from './monstres';
import { COIFFE_C, GROS_C, HEROS_C, PASS_C, TENU_C, TETE_C, TIRS_C as TIRS_CO, TOURNE_C } from './cour';
import { GLYPHES_C } from './courtenues';
import { COIFFE_O, GLYPHES_O, HERO_O, PASS_O, TENU_O, TETE_O, TIRS_O, TOURNE_O } from './ombeline';
import { HERO_BA, TETE_BA, beta } from './bande';
import { GLYPHES_DUO, POSES_DUO } from './duos';
import { COIFFE_BA, GLYPHES_BA, GROS_BA, PASS_BA, POSES_BA, TENU_BA, TIRS_BA, TOURNE_BA } from './bandetenues';
import { CADRE_BO, CADRE_BOUG, CADRE_LANT, CADRE_TORCHE, CHOSES_BO, DECOR_BO, MONSTRES_BO, cueilleur } from './bois';
import { CADRE_SO, CHOSES_SO, DECOR_SO, MONSTRES_SO, TIRS_SO } from './sommet';
import { COIFFE_R, GLYPHES_R, GROS_R, HEROS_R, PASS_R, TENU_R, TETE_R, TIRS_R, TOURNE_R } from './renfort';
import { COIFFE_T, GLYPHES, GROS_T, HEROS_T, PASS_T, TETE_T, TIRS_T, TOURNE_T, arme as armeT } from './troupe';
export { K, LA, VE, OR, VT, BC, MA, PA, glyph };
export { CADRE_BOUG, CADRE_LANT, CADRE_MAISON, CADRE_TORCHE };
Object.assign(HEROS, HEROS_T, HEROS_R, HEROS_C, HERO_O, HERO_BA, POSES_BA, POSES_DUO); Object.assign(COIFFE, COIFFE_T, COIFFE_R, COIFFE_C, COIFFE_O, COIFFE_BA); Object.assign(TOURNE, TOURNE_T, TOURNE_R, TOURNE_C, TOURNE_O, TOURNE_BA); Object.assign(glyph, GLYPHES, GLYPHES_R, GLYPHES_C, GLYPHES_O, GLYPHES_BA, GLYPHES_DUO);
const I = '#2B1840', C = { steel: '#DCE6F2', gold: '#FFC933', wood: '#A8643A', main: '#2F7BFF', pot: '#38C6B4', fire: '#FF6B2C', fire2: '#FFE05C', bone: '#FFF6E3', dark: I };
const PIGM = PIG as Record<string, string>, F = FIG as Record<string, () => string>;
export const recol = (s: string) => s.replace(/#[0-9A-Fa-f]{6}|#fff\b/g, (c) => PIGM[c] ?? c);
export type Camp = 'moi' | 'allie' | 'ennemi' | /** « Bataille de château » : le deuxième adversaire */ 'tiers' | 'neutre' | 'aucun';
export const CAMP: Record<Exclude<Camp, 'aucun'>, string> = { moi: '#4FA62E', allie: '#2F6FD6', ennemi: '#D8301C', tiers: '#8A45C4', neutre: '#FFFBEF' };
const CAMP_BASE = { ...CAMP };
/** « Couleurs et formes marquées », pour les daltoniens : une palette qui se distingue sans rouge ni vert, et un double bord autour de l'ennemi */
export const FORMES = { on: false, /** Mon équipe : son ombre, et sa barre de vie */ moi: 0x4fa62e, vie: 0x8cc152 };
export function regleFormes(v: boolean): void { if (v === FORMES.on) return; Object.assign(CAMP, v ? { moi: '#F0E442', allie: '#0072B2', ennemi: '#C44E00', tiers: '#CC79A7' } : CAMP_BASE); Object.assign(FORMES, v ? { on: v, moi: 0xf0e442, vie: 0xf0e442 } : { on: v, moi: 0x4fa62e, vie: 0x8cc152 }); document.body.classList.toggle('formes', v); }
const flat = (s: string, c: string, w: number) => `<g stroke="${c}" stroke-width="${w}" fill="${c}" stroke-linejoin="round" stroke-linecap="round">${s.replace(/<(circle|ellipse)[^>]*>/g, '').replace(/<path d="([^"]+)"([^>]*)\/>/g, (_, d, r) => `<path d="${d}"${/fill="none"/.test(r) ? ' fill="none"' : ''}/>`)}</g>`;
/** Liseré crème puis bord de couleur : lisible sur tous les fonds */
export const border = (s: string, camp: Camp, k = 1) => camp === 'aucun' ? s : camp === 'neutre' ? flat(s, CAMP.neutre, 14 * k) + s : (FORMES.on && (camp === 'ennemi' || camp === 'tiers') ? flat(s, K, 31 * k) : '') + flat(s, CAMP[camp], 21 * k) + flat(s, CAMP.neutre, 10 * k) + s;

const crown = (x: number, y: number, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${P('M-15,2L-19,-17L-8,-8L0,-22L8,-8L19,-17L15,2Z', '#FFC933')}<circle cx="0" cy="-4" r="3" fill="#FF3F5E"/><circle cx="-9" cy="-3" r="2.4" fill="#2F7BFF"/><circle cx="9" cy="-3" r="2.4" fill="#2F7BFF"/></g>`;
const TETE: Record<HeroId, [number, number]> = { chevalier: [6, -84], archere: [8, -86], mage: [-10, -108], berserk: [2, -84], pretre: [2, -78], necro: [4, -90], demoniste: [4, -84], voleuse: [2, -84], artificier: [2, -80], paladine: [2, -88], druide: [2, -88], barde: [0, -88], ...TETE_T, ...TETE_R, ...TETE_C, ...TETE_O, ...TETE_BA };
/** Arme en main : ce qu'on cherche dans le dessin, et sa version agrandie */
const GROS: Record<string, [string, string]> = { fourche: ['translate(-36 -30) scale(1 1)', 'translate(-40 -34) rotate(-8) scale(1.45)'], surin: ['translate(38 -26) scale(0.95 0.95)', 'translate(42 -26) rotate(14) scale(1.7)'], calibre: ['translate(38 -24) scale(1 1)', 'translate(44 -28) scale(1.6)'], marteau: ['translate(36 -26) scale(0.9 0.9)', 'translate(40 -30) scale(1.35)'], luth: ['translate(6 -16) scale(0.86 0.86)', 'translate(8 -18) scale(1.25)'], ...GROS_T, ...GROS_R, ...GROS_C, ...GROS_BA };
const halo = (x: number, y: number) => { const d = `M${x - 24},${y - 18}a26,8 0 1,0 52,0a26,8 0 1,0 -52,0`; return L(d, I, 11) + L(d, '#FFC933', 5); };
const fleche = (r: number) => g(`translate(35 -28) rotate(${r})`, L('M-6,0H28', I, 6) + L('M-6,0H26', '#FFF6E3', 2.5) + P('M24,-6L37,0L24,6Z', C.steel, { w: 3 }));
const COUVRE = new Set<string>(Object.entries(PASSIVES).filter(([, p]) => p.slot === 'tete').map(([k]) => k));
/** Corps d'un héros avec ses passifs visibles sur la tête et dans la main */
export function heroBody(id: HeroId, vis: string[] = []): string {
  if (vis.includes('ult')) vis = vis.filter((v) => !COUVRE.has(v)); // sa coiffure ultime prend toute la place
  const has = (v: string) => vis.includes(v), [tx, ty] = TETE[id]; let s = id === 'beta' ? beta(has('ult') ? 5 : Number(vis.find((v) => /^trait\d$/.test(v))?.[5] ?? 2)) : (has('nu') ? HEROS.moutonnu : F[id] ?? HEROS[id])(); if (has('epi')) s = habille(id, s); if (has('ult')) s = `<g>${ULT[id].dos()}</g>${s}`;
  for (const v of vis) if (GROS[v]) s = s.replaceAll(...GROS[v]); if (has('gland')) s += at(-33, -72, 1, arme.gland()); if (has('fleurmime')) s += at(54, -64, .95, g('rotate(14)', armeT.fleur()));
  if (has('epee')) s = s.replaceAll('translate(37 -26) scale(0.92 0.92)', 'translate(39 -30) rotate(16) scale(1.62)');
  if (has('hache')) s = s.replaceAll('translate(38 -22) scale(0.95 0.95)', 'translate(40 -24) scale(1.35 1.35)').replaceAll('#DCE6F2', '#8FD8F0');
  if (has('baton')) s = s.replaceAll('translate(-36 -30) scale(1 1)', 'translate(-40 -34) rotate(-8) scale(1.45)');
  if (has('cranegeant')) s = s.replaceAll('translate(-36 -28) scale(1 1)', 'translate(-40 -32) rotate(-8) scale(1.5)');
  if (has('theiere')) s = s.replaceAll('translate(40 -32) scale(0.95 0.95)', 'translate(46 -36) scale(1.42 1.42)');
  for (const v of vis) s += (TENU_R[v] ?? TENU_C[v] ?? TENU_O[v] ?? TENU_BA[v])?.() ?? '';
  if (has('fleches')) s += fleche(-26) + fleche(26);
  if (has('couronne')) s += crown(tx, ty, 1, -6);
  if (has('chapeau')) s += at(tx - 2, ty - 6, 1.05, gear.flame(P, C));
  if (has('aureole')) s += halo(tx, ty);
  for (const v of vis) if (COIFFE[v]) s += COIFFE[v](tx, ty);
  if (has('ult')) s += ULT[id].tete(tx, ty);
  return recol(s);
}
/** L'ours, et ce que les héros posent sur le terrain */
export const autreBody = (k: string) => recol(k === 'gerard' ? F.squelette() + at(2, -96, .95, `${crown(0, 0, 1, -8)}`) : k === 'tourelle1' || k === 'tourelle2' ? pattes(k === 'tourelle2' ? 1 : 0) + g('translate(0 -14)', HEROS.tourelle()) : k === 'cheval' ? cheval() : k === 'meteore' ? METEORE() : k === 'marteau' ? MARTEAU() : k === 'dico' ? DICO() : k === 'vache' ? vache() : HEROS[k]());
/** Couleur des rayons d'une forme ultime */
export const rayonsUlt = (id: HeroId): number => ULT[id].c;
/** Cadre des modèles plus grands que la normale */
export const CADRE: Partial<Record<MobId, [number, number, number, number]>> = { dragon: [-142, -180, 284, 194], dragonne: [-142, -186, 284, 200], belze: [-136, -206, 276, 226], demonmoyen: [-84, -128, 168, 146], geolier: [-76, -128, 152, 142], tresorier: [-70, -116, 146, 130], pelerin: [-66, -106, 142, 118], lion: [-76, -124, 154, 140], dragonneau: [-76, -118, 162, 134], pigeon: [-76, -106, 148, 122], maitre: CADRE_MAITRE, dragobert: [-88, -146, 184, 160], ...CADRE_D, ...CADRE_M, ...CADRE_T, ...CADRE_V, ...CADRE_CO, ...CADRE_B, ...CADRE_BO, ...CADRE_SO };
/** Le fantôme d'un héros : ses couleurs passées, ses jambes en moins */
export const fantomeBody = (h: HeroId) => spectre(heroBody(h)) + traine(), steleBody = (st: number) => stele(st);
export const mobBody = (id: MobId): string => {
  if (id === 'fantome') return fantomeBody('chevalier'); if (id === 'dragobert') return heroBody('prince'); // le même que celui de la taverne : on le reconnaît
  const f = MONSTRES[id] ?? MONSTRES_D[id] ?? COSTAUDS[id] ?? MONSTRES_M[id] ?? MONSTRES_T[id] ?? MONSTRES_V[id] ?? MONSTRES_C[id] ?? MONSTRES_B[id] ?? MONSTRES_BO[id] ?? MONSTRES_SO[id] ?? MAITRE_ART[id]; if (f) return recol(f());
  if (id === 'roiescargot') return recol(F.escargot() + crown(-9, -62, .8, -8));
  if (id === 'roilapin') return recol(F.lapin().replace('scale(0.66 0.66)', 'scale(1.15 1.15)') + crown(4, -62, .72, 0));
  if (id === 'geleeroyale') return recol(F.gelee()).replaceAll('#A9BF4E', '#E0AC34') + recol(crown(1, -50, 1.15, -5));
  if (id === 'noir') return recol(F.chevalier().replaceAll('#AEBCD2', '#454348').replaceAll('#2F7BFF', '#232126').replaceAll('#7D8CA6', '#5B595F').replaceAll('#FFC933', '#C5341F'));
  return recol(F[id]());
};
export const chef = (id: MobId) => recol(crown({ escargot: -9, poule: 16, belier: 13, gargouille: 0 }[id as string] ?? 2, { escargot: -62, gelee: -52, lapin: -64, squelette: -92, gobelin: -72, coffre: -88, poule: -76, belier: -84, gargouille: -66, troll: 0, geleeroyale: 0, noir: 0, roiescargot: 0, roilapin: 0, dragon: 0, bonhomme: -98, tete: -62, manchot: -100, glacon: -80, sapin: -116, loup: -98, nain: -92, chauvesouris: -76, wagonnet: -84, goule: -100, banshee: -100, citrouille: -70, corbeau: -84, cane: -94, louveteau: -96, petiteombre: -74, timide: -76, carton: -74, limace: -74, douanier: -100, percepteur: -102, rat: -80, avion: -64, chut: -112, papillon: -84, penombre: -96, hibou: -100, luciole: -90, kobold: -88, piecette: -74, salamandre: -98 }[id as string] ?? -80, .8, -6));
const W = (d: string, c: string, w = 4) => P(d, c, { w });
const icons: Record<string, () => string> = {
  ecu: () => at(0, 0, .95, gear.shield(P, C)), theiere: () => at(-5, 3, .95, gear.teapot(P, C)), epee: () => g('rotate(35)', at(0, 20, .78, gear.sword(P, C))), hache: () => g('rotate(20)', at(0, 16, .82, gear.axe(P, C))), couronne: () => crown(0, 10, 1.15), crane: () => at(0, 5, 1.35, gear.skull(P, C)), flamme: () => at(0, 5, 1.35, gear.flame(P, C)), escargot: () => at(-2, 24, .56, F.escargot()),
  carotte: () => g('rotate(35)', W('M-10,-14C-8,8 -3,22 0,28C3,22 8,8 10,-14C4,-19 -4,-19 -10,-14Z', '#FF6B2C') + W('M-2,-16C-12,-22 -10,-30 -8,-32C-3,-28 0,-24 0,-18C1,-26 5,-32 9,-32C11,-26 8,-19 2,-16Z', '#33B86B', 3.5) + L('M-7,-4H1M-3,6H4', I, 3)),
  chaussette: () => W('M-12,-26H8V2C8,6 22,10 22,18C22,26 8,27 -2,25C-12,22 -12,12 -12,4Z', '#2F7BFF') + W('M-14,-28H10V-18H-14Z', '#FFC933', 3.5) + L('M-10,-8H6M-10,0H6', '#FFF6E3', 4),
  fromage: () => W('M-26,14V-2L14,-20C22,-16 26,-8 26,-2V14Z', '#FFC933') + L('M-26,-2H26', I, 3.5) + `<circle cx="-10" cy="7" r="4" fill="#FF9A3D"/><circle cx="8" cy="5" r="3" fill="#FF9A3D"/><circle cx="17" cy="9" r="2.5" fill="#FF9A3D"/>`,
  clochette: () => W('M-18,14C-12,8 -14,-4 -11,-12C-8,-22 8,-22 11,-12C14,-4 12,8 18,14Z', '#FFC933') + W(circ(0, 19, 5), '#FF9A3D', 3.5) + L('M-5,-22C-5,-30 5,-30 5,-22', I, 4),
  livre: () => W('M-22,-20H16C20,-20 22,-17 22,-14V20H-16C-20,20 -22,17 -22,14Z', '#E2703A') + W('M-18,12H22V20H-16C-20,20 -20,13 -18,12Z', '#fff', 3) + W('M0,-14L4,-5L13,-4L6,2L8,10L0,5L-8,10L-6,2L-13,-4L-4,-5Z', '#FFC933', 2.5),
  dent: () => W('M-14,-20C-2,-26 6,-24 14,-20C16,0 8,20 -8,28C-4,14 -14,2 -14,-20Z', '#FFF6E3') + L('M-6,-14C-2,-16 3,-16 7,-14', '#C9B48C', 3),
  oreiller: () => W('M-24,-14C-14,-19 14,-19 24,-14C20,-5 20,7 24,16C14,20 -14,20 -24,16C-20,7 -20,-5 -24,-14Z', '#fff') + L('M-13,-4C-8,0 -2,0 2,-3M4,6q3,-4 7,-3', '#2F7BFF', 3),
  lunettes: () => W(circ(-13, 2, 11), '#DCE6F2') + W(circ(13, 2, 11), '#DCE6F2') + L('M-2,0Q0,-4 2,0M-24,0L-28,-8M24,0L28,-8', I, 4) + L('M-17,-2l5,-5M9,-2l5,-5', '#fff', 3),
};
Object.assign(icons, LEG_ICONES);
export const itemIcon = (k: string) => recol(icons[k]?.() ?? '');
const PASS: Record<string, () => string> = {
  ...PASS_T, ...PASS_R, ...PASS_C, ...PASS_O, ...PASS_BA,
  couronne: icons.couronne, chapeau: icons.flamme, aureole: () => at(-2, 74, 1, halo(0, -60)), epee: icons.epee, hache: icons.hache, fleches: () => at(-24, 26, 1, g('rotate(-20) translate(-4 -4)', fleche(-26) + fleche(0) + fleche(26))), baton: () => g('rotate(25)', W('M-3,30V-8H3V30Z', C.wood) + at(0, -16, .9, gear.flame(P, C))), theiere: icons.theiere, cranegeant: icons.crane,
  ronces: () => [[-16, 0], [0, 6], [15, 0]].map(([x, y]) => at(x, y + 12, 1.1, W('M-9,3Q-6,-12 4,-20Q3,-8 9,3Z', '#249455', 3.5))).join(''), braises: () => [[-15, 4], [15, 4], [0, 10]].map(([x, y]) => at(x, y, .8, gear.flame(P, C))).join(''), vapeur: () => L('M-14,18C-24,6 -4,0 -14,-16M2,18C-8,6 12,0 2,-16M18,18C8,6 28,0 18,-16', '#38C6B4', 6), brume: () => L('M-24,-8H12M-14,4H26M-22,16H14', '#6A4FA0', 7),
  gobelin: () => at(0, 26, .62, F.gobelin()), ecus: () => at(-10, -4, .7, gear.shield(P, C)) + at(12, 6, .7, gear.shield(P, C)), cranes: () => at(-12, 0, .9, gear.skull(P, C)) + at(13, 10, .9, gear.skull(P, C)), theieres: () => at(-8, -8, .6, gear.teapot(P, C)) + at(6, 14, .6, gear.teapot(P, C)),
  bandeau: () => COIFFE.bandeau(4, -18), couronneos: () => at(0, 10, 1.1, COIFFE.couronneos(0, 0)), cornes: () => at(0, 12, .82, COIFFE.cornes(0, 0)), capuche: () => at(4, -2, .66, COIFFE.capuche(0, 0)), casque: () => at(-2, 0, .82, COIFFE.casque(0, 0)), bois: () => at(0, 14, .68, COIFFE.bois(0, 0)), plumet: () => at(2, 8, .64, COIFFE.plumet(0, 0)),
  fourche: () => g('rotate(30)', at(0, 10, .62, arme.fourche())), surin: () => g('rotate(35)', at(0, 18, 1.1, arme.dague())), calibre: () => at(-4, 8, 1.15, arme.bombe()), marteau: () => g('rotate(28)', at(0, 12, .72, arme.marteau())), gland: () => g('rotate(20)', at(0, 0, 1.2, arme.gland())), luth: () => at(5, 4, .74, arme.luth()),
  rebond: () => at(0, 0, 1.1, TOURNE.rebond()), flammeches: () => at(-12, 2, .95, TOURNE.flammeches()) + at(13, 12, .8, TOURNE.flammeches()), couverts: () => at(0, 0, 1.15, TOURNE.couverts()), boulons: () => at(-9, -6, .95, TOURNE.boulons()) + at(12, 12, .7, TOURNE.boulons()), abeilles: () => at(-8, -6, .9, TOURNE.abeilles()) + at(12, 14, .7, TOURNE.abeilles()), notes: () => at(0, 2, 1.1, TOURNE.notes()),
  chaussons: () => W('M-24,8C-24,-10 -14,-14 -8,-12C-2,-2 10,-2 20,2C28,6 28,16 24,18H-20Q-24,18 -24,8Z', '#C5341F') + W('M-25,16H26V22H-22Z', '#fff', 3) + L('M-2,-3L4,-10M5,0L11,-6', '#fff', 3) + L('M-34,-2H-28M-36,6H-28', '#8A5230', 3.5), clous: () => [[-16, 12, -20], [2, 2, 8], [16, 14, 30]].map(([x, y, r]) => g(`translate(${x} ${y}) rotate(${r})`, W('M-3,-16H3L1.500,12L0,16L-1.500,12Z', '#B9BDC4', 3) + W('M-9,-20H9V-14H-9Z', '#8E938F', 3))).join(''),
  lumiere: () => L('M0,-26V-14M0,14V26M-26,0H-14M14,0H26M-18,-18L-10,-10M18,-18L10,-10M-18,18L-10,10M18,18L10,10', '#E0AC34', 5) + W(circ(0, 0, 11), '#FFE05C'), tempo: () => W('M-10,-24H6V4C14,6 24,8 24,18H-14C-16,6 -10,-6 -10,-24Z', '#8E2418') + L('M-26,24Q0,14 28,24', '#2F5AAE', 4) + L('M-22,-10L-28,-14M-22,0H-29', '#2F5AAE', 3.5),
  grimoire: () => icons.livre().replaceAll('#E2703A', '#7A4E9C'), clause: () => W('M-16,-24H16V18C16,26 6,26 6,18H-16Z', '#FFF6E3') + L('M-9,-16H9M-9,-9H9M-9,-2H5M-9,5H8M-9,11H2', '#9B8556', 2) + W(circ(10, 10, 6), '#C5341F', 2.8), outils: () => W('M-24,-8H24V18H-24Z', '#C5341F') + W('M-24,-8H24V0H-24Z', '#8E2418', 3) + L('M-10,-8V-18H10V-8', I, 5) + W('M-5,-3H5V6H-5Z', '#FFC933', 2.6), fourrure: () => W('M-22,-20L-14,-14L-8,-22L0,-14L8,-22L14,-14L22,-20L20,-6L26,2L18,8L20,20L8,16L0,24L-8,16L-20,20L-18,8L-26,2L-20,-6Z', '#7E5230') + L('M-8,-4v6M4,-6v6M-2,6v6M10,4v5', '#B98A56', 3),
  os: icons.crane, biceps: () => W('M-22,18C-26,-2 -16,-20 -4,-24C4,-26 8,-18 2,-14L-6,-10C-6,-4 -4,0 0,0C10,-10 26,-2 24,12C22,24 -10,26 -22,18Z', '#FFD3A8') + L('M2,0C-2,4 -2,8 0,10', I, 3), cafe: () => W('M-16,-6H12V8C12,16 6,20 -2,20C-10,20 -16,16 -16,8Z', '#fff') + L('M12,-2C22,-4 22,12 12,10', I, 4) + L('M-8,-12q5,-5 0,-11M3,-12q5,-5 0,-11', '#8A5230', 4), oeil: () => W('M-26,0C-14,-20 14,-20 26,0C14,20 -14,20 -26,0Z', '#fff') + W(circ(0, 0, 10), '#33B86B', 3.5) + `<circle r="4.500" fill="${I}"/>`, cotte: () => W('M-22,-16L-10,-24C-6,-16 6,-16 10,-24L22,-16L16,-4L13,-7V24H-13V-7L-16,-4Z', '#AEBCD2') + L('M-8,0h3M2,0h3M-3,8h3M6,8h3M-8,16h3M2,16h3', I, 3),
  bottes: () => W('M-8,-26H8V6C16,8 24,12 24,20H-10C-12,6 -8,-6 -8,-26Z', '#A8643A') + L('M-8,-16H8', '#FFC933', 4), aimant: () => W('M-22,-8C-24,20 24,20 22,-8Z', '#A8643A') + W('M-24,-14H24V-4H-24Z', '#8A5230', 3.5) + W(circ(0, -18, 7), '#FFC933', 3.5), reveil: () => W('M-20,16C-26,-4 -10,-8 -2,-8C-2,-20 8,-26 14,-20C20,-14 18,8 6,18Z', '#fff') + W('M6,-22C4,-32 12,-30 12,-26C16,-32 20,-26 16,-20Z', '#FF3F5E', 3) + W('M17,-16L27,-12L17,-9Z', '#FFC933', 3) + `<circle cx="11" cy="-15" r="2.500" fill="${I}"/>` + L('M-6,18V26M4,18V26', '#FF9A3D', 4),
};
export const passiveIcon = (k: string) => recol(PASS[k]?.() ?? '');
export const orb = { gobelin: () => recol(at(0, 0, 1, F.gobelin())), cranes: () => recol(gear.skull(P, C)), theieres: () => recol(gear.teapot(P, C)), ecus: () => recol(gear.shield(P, C)), ...Object.fromEntries(Object.entries(TOURNE).map(([k, f]) => [k, () => recol(f())])) } as Record<string, () => string>;
export const shotArt: Record<string, () => string> = {
  fleche: () => recol(L('M-20,0H12', I, 7) + L('M-20,0H12', '#FFF6E3', 3) + W('M10,-6L24,0L10,6Z', C.steel, 3) + L('M-20,0l-5,-5M-20,0l-5,5M-15,0l-5,-5M-15,0l-5,5', '#FF3F5E', 3)),
  flamme: () => recol(g('rotate(-90)', at(0, 0, .62, gear.flame(P, C)))), boule: () => recol(g('rotate(-90)', at(0, 0, 1.25, gear.flame(P, C)))),
  os: () => recol(L('M-11,0H11', I, 13) + `<path d="${circ(-12, -5, 6) + circ(-12, 5, 6) + circ(12, -5, 6) + circ(12, 5, 6)}" fill="${I}" stroke="${I}" stroke-width="5"/>` + L('M-11,0H11', '#FFF6E3', 7) + `<path d="${circ(-12, -5, 5) + circ(-12, 5, 5) + circ(12, -5, 5) + circ(12, 5, 5)}" fill="#FFF6E3"/>`),
  goutte: () => recol(g('rotate(90)', W('M0,-15C6,-6 9,-2 9,4C9,14 -9,14 -9,4C-9,-2 -6,-6 0,-15Z', '#38C6B4', 3.5))), crane: () => recol(at(0, 0, .8, gear.skull(P, C))),
};
const T = (d: string, f: string, w = 3.2) => `<path d="${d}" fill="${f}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, Li = (d: string, w = 2.2, c: string = K) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const decor: Record<string, () => string> = {
  ...DECOR_M, ...DECOR_T, ...DECOR_V, ...DECOR_C, ...DECOR_B, ...DECOR_BO, ...DECOR_SO, chateauN: () => decor.chateau() + DECOR_M.surChateau(), tenteN: () => decor.tente() + DECOR_M.surTente(), sourceN: () => decor.source() + DECOR_M.surSource(), autelN: () => decor.autel() + DECOR_M.surAutel(),
  chateau: () => T('M-46,0V-44H-30V-34H30V-44H46V0Z', '#E8DDC0') + T('M-48,-44V-54H-41V-49H-35V-54H-28V-44ZM28,-44V-54H35V-49H41V-54H48V-44Z', '#E8DDC0') + T('M-16,-34V-74H16V-34Z', '#E8DDC0') + T('M-22,-74L0,-108L22,-74Z', LA) + T('M0,-108V-124L18,-118L0,-111', VE) + T('M-10,0V-16C-10,-30 10,-30 10,0Z', VE) + T('M-4,-52V-62C-4,-67 4,-67 4,-62V-52Z', VE),
  tente: () => T('M-34,0L0,-46L34,0Z', BC) + T('M-14,0L0,-46L12,0Z', VE) + T('M0,-46V-60L14,-55L0,-50', VE),
  arbre0: () => lolly(VT), arbre1: () => lolly('#6E9A4C'), arbre2: () => lolly('#5C8F4A'), arbre3: () => T('M-4,0V-20H4V0Z', MA) + T('M0,-88L24,-46H14L28,-16H-28L-14,-46H-24Z', '#4C7A3D'),
  colline: () => T('M-44,0C-40,-30 -22,-44 0,-44C22,-44 40,-30 44,0Z', '#A5B76B') + Li('M-26,-16q6,-8 11,0M-4,-26q6,-8 11,0M12,-10q6,-8 11,0'),
  rocher: () => T('M-20,0C-26,-14 -14,-28 0,-27C16,-28 26,-12 20,0Z', '#C3BCA4') + Li('M-6,-18L2,-10L-2,-2M10,-16L12,-8'),
  coffre: () => recol(W('M-30,0V-26H30V0Z', '#B5622E') + W('M-30,-26C-30,-48 30,-48 30,-26Z', '#B5622E') + W('M-30,-28H30V-21H-30Z', '#FFC933', 3.5) + W('M-6,-28H6V-14H-6Z', '#FFC933', 3)),
  coffreOuvert: () => recol(W('M-30,0V-26H30V0Z', '#B5622E') + W('M-30,-30C-32,-54 32,-54 30,-30L26,-26H-26Z', '#5A1030') + W('M-30,-28H30V-21H-30Z', '#FFC933', 3.5)),
  source: () => T('M-34,-2C-34,-14 34,-14 34,-2C34,10 -34,10 -34,-2Z', '#C3BCA4') + T('M-25,-4C-25,-11 25,-11 25,-4C25,3 -25,3 -25,-4Z', '#7DB7AE', 2.5) + T('M-5,-6V-34H5V-6Z', '#C3BCA4') + recol(at(-3, -46, .72, gear.teapot(P, C))),
  sourceVide: () => T('M-34,-2C-34,-14 34,-14 34,-2C34,10 -34,10 -34,-2Z', '#C3BCA4') + T('M-25,-4C-25,-11 25,-11 25,-4C25,3 -25,3 -25,-4Z', '#A99C7C', 2.5) + T('M-5,-6V-34H5V-6Z', '#C3BCA4'),
  autel: () => T('M-26,4V-10H-20V-30H20V-10H26V4Z', '#E8DDC0') + T('M-28,-30H28V-39H-28Z', '#E8DDC0') + T('M-3,-48V-62H-9V-68H-3V-76H3V-68H9V-62H3V-39H-3Z', OR, 2.6),
  tombe: () => recol(F.tombe()),
  fleur0: () => flower(LA), fleur1: () => flower(VE), fleur2: () => flower('#E2A48F'), fleur3: () => flower(BC),
  gemme: () => `<path d="M0,-12L8,0L0,12L-8,0Z" fill="#39A9E0" stroke="${K}" stroke-width="3.200" stroke-linejoin="round"/><path d="M-3,-3L0,-7" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>`,
  gemme2: () => `<path d="M0,-15L10,0L0,15L-10,0Z" fill="#7B4DB8" stroke="${K}" stroke-width="3.200" stroke-linejoin="round"/><path d="M-4,-3L0,-9" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>`,
  piece: () => `<circle r="9.500" fill="#F2C54B" stroke="${K}" stroke-width="3.200"/><path d="M0,-4V4" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`,
  dinde: () => recol(W('M-4,-4C-10,-20 14,-26 20,-10C24,4 8,14 -2,4L-12,12C-16,18 -24,12 -20,7C-26,4 -20,-4 -14,0Z', '#E2703A')),
};
const lolly = (c: string) => T('M-4,0V-34H4V0Z', MA, 2.6) + T('M0,-84C26,-84 30,-56 22,-46C30,-34 14,-24 0,-28C-14,-24 -30,-34 -22,-46C-30,-56 -26,-84 0,-84Z', c, 2.6) + [[-10, -64], [8, -68], [0, -52], [-14, -44], [13, -46]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.500" fill="${VE}" stroke="${K}" stroke-width="1"/>`).join('');
const flower = (c: string) => Li('M0,14C-2,8 2,4 0,0M0,10C-6,10 -8,6 -8,4M0,8C6,8 8,4 8,2', 1.6, VT) + [0, 72, 144, 216, 288].map((a) => `<circle cx="${(5 * Math.sin(a / 57.3)).toFixed(1)}" cy="${(-5 * Math.cos(a / 57.3)).toFixed(1)}" r="3.200" fill="${c}" stroke="${K}" stroke-width=".8"/>`).join('') + `<circle r="2.400" fill="${OR}"/>`;
// ---------- ornements des menus
export const band = (w: number, h = 14) => { let s = `<rect width="${w}" height="${h}" fill="${LA}" stroke="${K}" stroke-width="2"/>`; const n = Math.round(w / 16), q = w / n; for (let i = 0; i < n; i++) s += `<path d="M${i * q + q / 2},2L${(i + 1) * q - 2},${h / 2}L${i * q + q / 2},${h - 2}L${i * q + 2},${h / 2}Z" fill="${i % 2 ? VE : '#F0C84F'}" stroke="${K}" stroke-width=".8"/>`; return s; };
export const vine = (h: number) => { let d = 'M14,0', s = '', k = 1; for (let y = 0; y < h; y += 44) { d += `c${14 * k},14 ${14 * k},30 0,44`; const x = 14, cx = x + 17 * k, cy = y + 22; s += T(`M${x + 10 * k},${cy}C${cx},${cy - 14} ${cx + 16 * k},${cy - 10} ${cx + 14 * k},${cy}C${cx + 16 * k},${cy + 10} ${cx},${cy + 12} ${x + 10 * k},${cy}Z`, [LA, VE, VT][(y / 44 | 0) % 3], 1.5) + `<circle cx="${x - 7 * k}" cy="${cy}" r="4" fill="#F0C84F" stroke="${K}" stroke-width="1.200"/>`; k = -k; } return Li(d, 2.6, VT) + s; };
export const pic = (k: string, c: string = K) => `<svg viewBox="-13 -13 26 26" aria-hidden="true">${G(k, 1, c)}</svg>`;
export const svgWrap = (body: string, vb: string, cls = '') => `<svg viewBox="${vb}" aria-hidden="true" class="${cls}">${body}</svg>`;
export const portrait = (id: HeroId, vis: string[] = []) => svgWrap(heroBody(id, vis), vis.includes('ult') ? '-46 -114 98 102' : id === 'mage' ? '-46 -106 92 92' : id === 'druide' || id === 'paladine' ? '-42 -104 90 92' : '-38 -98 80 84', 'port');
/** Cadre du dessin d'un héros : les huit derniers tiennent des armes plus larges */
export const large = (id: HeroId): boolean => id in HEROS_R || id in HEROS_C || id in HERO_O || id in HERO_BA, cadreHero = (id: HeroId): [number, number, number, number] => large(id) ? [-88, -146, 184, 160] : [-84, -132, 168, 146];
export const heroFull = (id: HeroId, vis: string[] = [], camp: Camp = 'neutre') => svgWrap(border(heroBody(id, vis), camp), vis.includes('ult') ? '-124 -182 250 202' : cadreHero(id).join(' '), 'full');
export const tavernierFull = () => svgWrap(border(recol(tavernier()), 'neutre', .7), '-54 -118 146 130', 'full');
export const mobFull = (id: MobId, camp: Camp = 'neutre') => svgWrap(border(mobBody(id), camp), CADRE[id]?.join(' ') ?? '-66 -120 132 130', 'full');
/** Le Maître du Donjon quand son paravent est tombé, et son dé */
/** Le Roi Lichen assis, endormi, genou bloqué ou en toupie */
/** Sainte-Méfiance : un villageois, ce qui est posé sur la place, un trait du coupable, et Jean-Loup qui mâche */
export const gensBody = (i: number) => recol(gensArt(i)), poseBody = (k: string) => recol(POSES_V[k]()), traitBody = (k: string) => recol(TRAIT_ART[k]()), garouCroque = () => recol(MONSTRES_V.garoucroque());
/** Le Grand Déménagement : Dame Coquille, ce qui est posé sur la route, et Dame Barrière les bras en l'air */
export const dameBody = (p: PoseC) => recol(dameArt(p)), routeBody = (k: string) => recol(POSES_C[k]()), barriereLevee = () => recol(MONSTRES_C.barrierelevee());
/** Les Archives sans fin : le catalogue, les chapitres, les étagères et ce qui dort dessus, l'Auteur devant sa page blanche */
export const catalogueBody = (n: number, ouvert: boolean) => recol(catalogue(n, ouvert)), chapitreBody = (k: number) => recol(chapitre(k)), pointBody = () => recol(pointArt()), auteurASec = () => recol(MONSTRES_B.auteurasec()), etagereBody = (r: number, v: number, f = false, lue = false) => recol(etagereFace(r, v, f, lue)), objetBody = (o: number) => recol(OBJETS[o]());
export { CADRE_CAT, CADRE_F, CADRE_O };
/** Le Bois Éteint : lanterne et bougie (éteintes ou allumées), torche, et l'Éteignoir qui cligne des yeux */
export const boisBody = (k: string) => recol(CHOSES_BO[k]()), eteignoirEbloui = () => recol(MONSTRES_BO.eteignoirebloui()), timideRouge = () => recol(cueilleur(true));
/** La montagne du Dragon : éboulements, braseros, dentier, or posé, et Papy Romane sans dents, en vol, par terre ou endormi */
export const sommetBody = (k: string) => recol(CHOSES_SO[k]()), papyBody = (k: 'papy' | 'papysans' | 'papyvol' | 'papychute' | 'papydort') => recol(MONSTRES_SO[k]());
/** Pylône brisé */
export const ruineBody = () => recol(pyloneArt(true));
export const roiBody = (k: string) => recol(ROI_ART[k]());
/** Le bloc de glace : on voit le héros à travers */
export const blocBody = (camp: Exclude<Camp, 'aucun'>) => blocBord(CAMP[camp]) + mobBody('bloc');
export const maitreChute = (t?: string) => recol(MAITRE_ART.maitrechute(t)), /** Le Maître, dans la tenue choisie par celui qui le joue */ maitreBody = (t?: string) => recol(MAITRE_ART.maitre(t)), paraventBody = (t?: string) => recol(MAITRE_ART.paravent(t)), maitreFull = (t: string) => svgWrap(border(maitreBody(t), 'ennemi', .6), cadreMaitre(t).join(' ')), de = (r: number, c?: string, c2?: string) => recol(de20(r, c, c2));
export const choseBody = (k: string, hero = '') => recol(k === 'paravent' ? MAITRE_ART.paravent(hero || undefined) : CHOSES[k](hero ? heroBody(hero as HeroId) : ''));
/** Donjons : porte, obstacle, piège */
export const balourdSansCasque = () => recol(balourdNu()), porteBody = (d: string, ouverte: boolean) => recol(porte(d, ouverte)), obstBody = (d: string, v: number) => recol(obstacle(d, v)), piegeBody = (k: string) => recol(PIEGES[k]());
for (const [k, f] of Object.entries({ ...TIRS_D, ...TIRS_H, ...TIRS_C, ...TIRS_M, ...TIRS_TR, ...TIRS_T, ...TIRS_R, ...TIRS_CO, ...TIRS_V, ...TIRS_CV, ...TIRS_B, ...TIRS_O, ...TIRS_BA, ...TIRS_SO, vache, ame })) shotArt[k] = () => recol(f());
export const malIcon = (k: string) => recol(MALS[k]?.() ?? '');
/** Petit paysage d'une région, pour la choisir au salon */
export const paysage = (r: string) => {
  const M = r === 'montagne', F = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`, mob = (id: MobId, x: number, y: number, s: number) => at(x, y, s, border(mobBody(id), 'neutre', .6));
  return `<svg viewBox="0 0 220 104" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${r === 'sommet'
    ? F('M0,0H220V104H0Z', '#F0B878') + F('M0,0H220V34C160,48 60,22 0,40Z', '#E89A62') + '<circle cx="110" cy="34" r="30" fill="#FFE9B0"/>' + T('M-10,108L18,80L52,76L64,58L88,54L98,38H124L134,54L158,58L170,76L204,80L230,108Z', '#A98C7A', 3) + F('M64,58L88,54L98,38H108L98,60L84,84L60,104H4L20,82L52,77Z', '#CDB4A0') + Li('M52,76C80,84 140,84 170,76M88,54C100,60 124,60 134,54M100,108L104,84L94,70L108,56L112,40', 2.6, '#7F6459') + F('M-4,96C40,88 90,98 130,92C170,88 200,96 226,90V108H-4Z', '#8FA862') + Li('M-4,96C40,88 90,98 130,92C170,88 200,96 226,90', 2.6) + at(110, 40, .2, border(papyBody('papydort'), 'neutre', .5)) + at(24, 100, .42, DECOR_SO.pin0()) + at(200, 100, .42, DECOR_SO.pin1()) + at(58, 101, .34, DECOR_SO.abri1()) + mob('kobold', 90, 101, .4) + mob('piecette', 146, 101, .4) + `<text x="150" y="20" font-size="13" font-weight="700" fill="${K}">z z z</text>` : r === 'bois'
    ? F('M0,0H220V104H0Z', '#141226') + F('M-4,84C40,74 90,80 130,76C170,72 200,80 226,76V108H-4Z', '#1F2436') + [[18, 88, .42, 0], [50, 82, .32, 1], [196, 88, .46, 3], [168, 82, .32, 2]].map(([x, y, s, v]) => `<g opacity=".5">${at(x, y, s, DECOR_BO[`vieux${v}`]())}</g>`).join('') + '<circle cx="110" cy="62" r="50" fill="#2E3A3A"/><circle cx="110" cy="64" r="40" fill="#5E7A54"/><circle cx="110" cy="66" r="29" fill="#A8B06A"/>' + at(110, 92, .36, border(recol(CHOSES_BO.lanterne1()), 'neutre', .6)) + at(84, 96, .36, border(heroBody('ombeline'), 'neutre', .6)) + mob('papillon', 138, 82, .32) + mob('hibou', 146, 98, .32) + [[24, 40], [64, 26], [190, 34], [206, 58], [12, 64], [160, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#FFE05C"/><circle cx="${x + 8}" cy="${y}" r="2.6" fill="#FFE05C"/>`).join('') : r === 'archives'
    ? F('M0,0H220V104H0Z', '#5A3A2A') + F('M-4,66H226V108H-4Z', '#D9B47C') + Li('M-4,66H226', 3) + Li('M20,66L-6,104M64,66L46,104M156,66L174,104M200,66L226,104M110,66V104', 1.6) + [[38, 20, 0, 0], [110, 20, 2, 1], [182, 20, 4, 2], [2, 58, 1, 1], [218, 58, 5, 0]].map(([x, y, k, v]) => at(x, y, .27, etagereFace(k, v))).join('') + at(74, 58, .27, etagereFace(3, 2)) + at(146, 58, .27, etagereFace(0, 1)) + at(74, 46, .34, recol(OBJETS[0]())) + at(146, 46, .34, recol(OBJETS[2]())) + at(110, 94, .48, border(recol(catalogue(3, true)), 'neutre', .6)) + at(26, 98, .5, DECOR_B.pile1()) + mob('auteur', 176, 100, .24) + mob('rat', 60, 100, .36) + mob('avion', 142, 44, .3) : r === 'convoi'
    ? F('M0,0H220V104H0Z', '#BFE0E8') + `<circle cx="34" cy="22" r="12" fill="#FFF1C2"/>` + T('M-8,58C26,38 66,46 100,54C140,36 188,42 232,56V120H-8Z', '#8FB55C', 3) + F('M-4,76C40,66 90,74 130,70C170,66 200,72 226,68V108H-4Z', '#B4CC72') + Li('M-4,76C40,66 90,74 130,70C170,66 200,72 226,68', 3) + [18, 46, 196].map((x, i) => at(x, 78 - i, .34, DECOR_C[`peuplier${i}`]())).join('') + F('M-4,90C60,82 150,94 226,84V108H-4Z', '#F0DEB2') + Li('M-4,90C60,82 150,94 226,84', 2.4) + at(104, 100, .27, border(dameBody('marche'), 'neutre', .5)) + at(186, 98, .44, DECOR_C.guerite()) + mob('percepteur', 34, 100, .3) : r === 'village'
    ? F('M0,0H220V104H0Z', '#E9B872') + `<circle cx="176" cy="26" r="15" fill="#FFF1C2"/><path d="M182,14C172,18 172,34 182,38C172,40 162,34 162,26C162,18 172,12 182,14Z" fill="#E9B872" opacity=".7"/>` + T('M-8,66C30,42 70,46 104,60C140,40 190,44 232,62V120H-8Z', '#C9853E', 3) + F('M-4,84C40,72 90,80 130,76C170,72 200,80 226,76V108H-4Z', '#DCC489') + Li('M-4,84C40,72 90,80 130,76C170,72 200,80 226,76', 3) + at(112, 86, .36, DECOR_V.maison3()) + at(62, 88, .32, DECOR_V.maison0()) + at(166, 88, .32, DECOR_V.maison1()) + at(20, 94, .46, DECOR_V.automne1()) + at(206, 94, .46, DECOR_V.automne0()) + mob('garou', 134, 101, .26) + mob('citrouille', 86, 101, .26) : r === 'trone'
    ? F('M0,0H220V104H0Z', '#51688A') + `<path d="M-4,34C40,8 70,40 112,20C150,2 184,30 228,10V26C186,46 150,20 114,38C72,58 40,26 -4,52Z" fill="#8FD8C8" opacity=".42"/>` + T('M-8,84L26,34L48,60L78,24L110,64L146,20L176,56L200,36L232,90V120H-8Z', '#3B4F70', 3) + F('M-4,86C40,70 90,80 130,76C170,72 200,80 226,74V108H-4Z', '#93A5BE') + Li('M-4,86C40,70 90,80 130,76C170,72 200,80 226,74', 3) + at(110, 88, .36, recol(DECOR_T.trone())) + at(28, 94, .5, DECOR_T.cristal0()) + at(60, 86, .36, DECOR_T.colonne0()) + at(198, 92, .46, DECOR_T.cristal1()) + mob('goule', 160, 98, .42) + mob('banshee', 78, 101, .36) : M
    ? F('M0,0H220V104H0Z', '#BCD0DA') + T('M-8,84L32,22L58,58L92,6L132,60L160,30L232,96V120H-8Z', '#8FA3B4', 3) + T('M92,6L112,33L103,30L96,38L88,29L76,30ZM32,22L46,41L36,37L28,43L20,41ZM160,30L176,46L166,44L158,50L149,42Z', '#FBFDFC', 2.4) + F('M-4,86C40,70 90,80 130,76C170,72 200,80 226,74V108H-4Z', '#EEF2F0') + Li('M-4,86C40,70 90,80 130,76C170,72 200,80 226,74', 3) + at(112, 84, .42, decor.chateauN()) + at(26, 94, .46, decor.sapin0()) + at(56, 84, .34, decor.sapin1()) + at(196, 92, .5, decor.sapin2()) + mob('bonhomme', 158, 98, .4) + mob('manchot', 82, 100, .34)
    : F('M0,0H220V104H0Z', '#F1DFB0') + T('M-8,70C30,40 70,42 104,62C140,36 190,40 232,64V120H-8Z', '#B9C27C', 3) + F('M-4,84C40,70 90,80 130,76C170,72 200,80 226,76V108H-4Z', '#D9CB8C') + Li('M-4,84C40,70 90,80 130,76C170,72 200,80 226,76', 3) + at(112, 82, .42, decor.chateau()) + at(24, 92, .46, decor.arbre0()) + at(54, 82, .34, decor.arbre1()) + at(198, 90, .46, decor.arbre3()) + mob('escargot', 160, 98, .4) + mob('lapin', 80, 100, .34)}</svg>`;
};
export const icon = (body: string) => svgWrap(body, '-34 -34 68 68', 'ic');
