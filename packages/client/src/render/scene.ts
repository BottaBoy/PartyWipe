// Affichage du combat (PixiJS) : la page de parchemin, les personnages, les effets.
import { dents } from './dents';
import { Application, BitmapFont, BitmapText, Container, Graphics, Sprite, Texture, TilingSprite } from 'pixi.js';
import { chez, planB, AU_SOL, SOUS, HERO_IDS, ABRI, ABRI_C, ARENE_A, ARENE_C, F, GENS, HEROES, HF, MOBS, PASSIVES, PRES, PRES_BOUG, PRES_CLOCHE, PRES_GENS, PRES_PANNEAU, PRES_ROI, PRES_TRACE, SAUTE, SIZE, orbCount, orbPos, rand, worldOf, type Ev, type HeroId, type MobId, type Seeded, type Snap, type World } from '@pw/engine';
import { tr } from '../i18n/tr';
import * as A from '../art/art';
import { CADRE_TOUPIE, cadreTrone } from '../art/trone';
import { CADRE_M } from '../art/montagne';
import { DonjonVue } from './donjon';
import { marqueSalle, petitS, type Enfle } from './salle';
import { coupTalent, etatTalent, zoneTalent, type Outils } from './talents';
import { Coffres } from './coffres';
import { Trepas, arc } from './trepas';
import { Gonfle } from './gonfle';
import { petitMaitre } from './maitre';
import { petitTombe } from './tombes';
import { areneGel, boumGel, petitTrone, zoneGel } from './trone';
import { abriD, areneD, chaine, grandRoute, parvis, petitD, zoneD } from './convoi';
import { CADRE_DAME, type PoseC } from '../art/convoi';
import { Rayonnage, areneB, crue, parquet, petitB, rondCat, rondPoint } from './archives';
import { CADRE_B } from '../art/archives';
import { Nuit, TERRES, areneV, barrePorte, cadran, champ, petitV, place } from './village';
import { estoc, petitUltime, rayonsSol, transforme } from './ultimes';
import { coupTroupe, etagere, etatMonstre, etatTroupe, petitTroupe, rayon, zoneTroupe } from './troupe';
import { LISSE_C, auraC, coupC, etatC, humeurC, jaugeC, monstreC, petitC, pisteC, posesC, vassalC, zoneC } from './cour';
import { LISSE, auraR, coupR, etatR, jaugeR, petitR, posesR, zoneR } from './renfort';
import { LISSE_BA, auraBA, coupBA, filsBA, jaugeBA, petitBA, posesBA, zoneBA } from './bande';
import { criDuo, departDuo, estDuo, lisse, petitDuo, posesDuo, secondes, zoneDuoR } from './duos';
import { LISSE_O, auraO, coupO, jaugeO2, perduO, petitO, posesO, zoneO } from './ombeline';
import { Noirceur, areneN, petitN, rondBoug, rondLant } from './bois';
import { CADRE_BO } from '../art/bois';
import { CADRE_SO } from '../art/sommet';
import { BOSS_P, HEROS_P, ample, prend, type Pose } from '../art/poses';
import { Cimes, areneS, choseS, decorS, escaliers, papyTx, petitS2, solChose, terrasses, terreDe, zoneS } from './sommet';
import { ready, setRes, tx, type Tx } from './tex';
import { Calque } from './calque';
import { CAMP_B, LISERE_B, LieuxB, MursB, TOMBE_B, VIE_B, petitRap, eclatB, rangM, solB, surRoute } from './bataille';
import { Noms, bouclier, couleurDe, impact, lien, teinte } from './liens';

/** Le cadre des grands objets des duos */
const BD: [number, number, number, number] = [-140, -170, 280, 196];
const HS = .58, BOX: [number, number, number, number] = [-92, -142, 184, 158], BU: [number, number, number, number] = [-124, -182, 250, 202], BV: [number, number, number, number] = [-68, -60, 144, 106], MB: [number, number, number, number] = [-70, -124, 140, 138], MG: [number, number, number, number] = [-84, -136, 178, 152];
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GOLD = 0xf2c54b, LEAF = 0x9ccb5a, BLUE = 0x5f9be0;
interface Ent { /** Hauteur au-dessus du sol : il vole, ou une soucoupe le soulève */ vol?: number; /** Hauteur de la bulle, si ce n'est pas la tête : le Maître parle derrière son paravent */ haut?: number; root: Container; sp: Sprite; key: string; ph: number; sw: number; sx: number; sy: number; x: number; y: number; seen: number; face: number; extra: Sprite[]; pv?: BitmapText; /** Ses autres images, le pas et la frappe, et de quel dessin elles viennent */ po?: Partial<Record<Pose, Tx>>; pk?: string; /** Temps qu'il reste à montrer la frappe ; négatif : il reprend son souffle */ cp?: number; /** Il préparait un coup */ arme?: boolean }
interface Fx { t: number; d: number; f: (g: Graphics, k: number) => void; low?: boolean }
interface Pop { t: number; d: number; o: BitmapText; x: number; y: number; vy: number; busy: boolean; n: number; /** Expérience affichée */ j?: number; c: boolean }
interface Bit { /** Reste visible jusqu'au bout */ plein?: boolean; s: Sprite; t: number; d: number; vx: number; vy: number; g: number; r: number }

/** Ceux qui volent : ils battent des ailes au-dessus du sol */
const AILES = new Set<string>(['chauvesouris', 'corbeau', 'avion', 'papillon', 'hibou', 'luciole']);
/** Ceux qui jouent voient un quart plus loin qu'avant la 1.44 ; en « Bataille de château », où les tours portent loin, encore un peu plus */
export const LOUPE_JEU = .8, LOUPE_BAT = .68, /** Plus loin, on verrait le bord de ce que le serveur envoie */ LOUPE_LOIN = .52;
export class Scene {
  /** « Bataille de château » : les équipes d'en face, les tours et les châteaux */ private foes = new Map<string, 1 | 2>(); private mursB: MursB | null = null; private lieuxB: LieuxB | null = null;
  /** Les répliques s'affichent en bulles */ bulles = true; app = new Application(); world = new Container(); zoom = 1; /** 1 : la taille des maquettes. Plus petit : on voit plus loin. */ loupe = 1; cx = SIZE / 2; cy = SIZE / 2; w = 0; h = 0; reduced = false; bobbing = true; /** Force de la tempête, de 0 à 1 */ private fort = 0; /** Malédiction « Nuit noire » */ nuit = false; /** « Contre le Maître » : la tenue choisie par celui qui le joue */ private tenue = ''; private voileNuit: Sprite | null = null; /** Montagne : flocons, voile de tempête, force du vent de 0 à 1 */ private flocons: { s: Sprite; x: number; y: number; z: number; r: number }[] = []; private voileN: Sprite | null = null; private vent = 0; private oeil0 = { x: 0, y: 0 }; private flammes: { s: Sprite; x: number; y: number; r: number; k: number }[] = [];
  private map!: World; private ground = new Container(); private low = new Calque(); private flat = new Container(); private ents = new Container(); private bars = new Calque(); private nums = new Container(); private shots = new Container(); private high = new Graphics(); private texts = new Container(); private noms = new Noms();
  private heroes = new Map<string, Ent>(); private mobs = new Map<number, Ent>(); private minis = new Map<number, Ent>(); private shotM = new Map<number, Sprite>(); private pickM = new Map<number, Sprite & { ty?: number; /** Il jaillit d'un boss : d'où, et depuis quand */ vol?: [number, number, number] }>(); private placeM = new Map<number, Sprite>(); private choseM = new Map<number, Ent>(); private dj: DonjonVue | null = null; /** Le trône au milieu de la carte */ private trone: { s: Sprite; x: number; y: number } | null = null; private boite = new Container(); /** Le village : la nuit, les maisons, les ailes du moulin, et l'élan de la cloche */ private noir: Nuit | null = null; private toits: { s: Sprite; x: number; y: number; v: number }[] = []; private ailes: Sprite | null = null; /** Les peupliers : hauts, donc transparents quand un héros passe derrière */ private hauts: { s: Sprite; x: number; y: number; h: number }[] = []; private branle = 0; /** Dame Coquille : où elle est, et le temps qu'il lui reste à mâcher ou à klaxonner */ private dame = { x: 0, y: 0, miam: 0, pouet: 0, e: null as Ent | null, s: null as Sprite | null }; /** Les Archives : les étagères, la hauteur de l'eau et l'obscurité, de 0 à 1 */ private rayons: Rayonnage | null = null; private eau = 0; private noirci = 0; /** Le Bois Éteint : le noir et ses trous ; ailleurs, de combien Ombeline et Claire écartent la nuit */ private ombres: Noirceur | null = null; /** La montagne du Dragon : parois, or posé, souffle de feu */ private cimes: Cimes | null = null; private large = 1;
  private still: { o: Container; x: number; y: number; r: number }[] = []; private fx: Fx[] = []; private pops: Pop[] = []; private bits: Bit[] = []; private shake = 0; private tick = 0; private ringQ = new Map<string, number>();
  constructor(private host: HTMLElement, public seed: number, public me: string, private tint: Record<string, number> = {}) {}

  async init(): Promise<void> {
    await this.app.init({ background: 0x4a2e1a, antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, resizeTo: this.host, preference: 'webgl', powerPreference: 'high-performance' });
    this.app.ticker.stop(); this.host.append(this.app.canvas); this.app.canvas.setAttribute('aria-hidden', 'true');
    this.resize(); setRes(Math.min(2, window.devicePixelRatio || 1) * this.zoom / this.loupe * .62);
    await Promise.all([document.fonts.load("700 40px Alegreya"), document.fonts.load("700 40px 'Alegreya Chiffres'", '0123456789')]).catch(() => []);
    for (const [name, fill] of [['pwK', '#3A2010'], ['pwR', '#C5341F'], ['pwG', '#2F6B1E'], ['pwO', '#A8660F'], ['pwJ', '#FFD21F']] as const) if (!Scene.fonts) BitmapFont.install({ name, style: { fontFamily: "'Alegreya Chiffres', Alegreya, serif", fontWeight: '700', fontSize: 46, fill, stroke: { color: name === 'pwJ' ? '#3A2010' : '#FFFDF5', width: 9, join: 'round' } }, chars: [['0', '9'], ['a', 'z'], ['A', 'Z'], '+-−%!?,. ’“”éèàêçùûîïôœÉÈÀÊÇÔŒäöüßÄÖÜ:…'], resolution: 1, padding: 8 });
    await document.fonts.load("800 30px 'Grenze Gotisch'").catch(() => []);
    if (!Scene.fonts) BitmapFont.install({ name: 'pwN', style: { fontFamily: "'Grenze Gotisch', serif", fontWeight: '800', fontSize: 34, fill: '#FFFDF5', stroke: { color: '#3A2010', width: 9, join: 'round' } }, chars: [['0', '9'], '/'], resolution: 1, padding: 6 });
    Scene.fonts = true;
    this.map = worldOf(this.seed); this.buildGround();
    this.world.addChild(this.ground, this.boite, this.low, this.low.ombres, this.flat, this.ents, ...(this.noir ? [this.noir.root] : []), ...(this.ombres ? [this.ombres.root] : []), this.bars.barres, this.bars, this.nums, ...(this.lieuxB ? [this.lieuxB.root] : []), this.noms.root, this.shots, this.high, this.texts); this.ents.sortableChildren = true; this.ents.isRenderGroup = this.ground.isRenderGroup = true; this.app.stage.addChild(this.world);
    for (const id of ['geolier', 'tombeau', 'pelerin', ...(this.map.fal ? ['dragobert', 'kobold', 'piecette', 'salamandre', 'notaire'] : this.map.trone ? ['pilone', 'goule', 'banshee', 'recousu', 'glacon', 'manchot', 'loup', 'yeti'] : this.map.lant ? ['papillon', 'penombre', 'timide', 'hibou', 'luciole', 'croquemitaine', 'citrouille'] : this.map.arch ? ['rat', 'avion', 'chut', 'dico', 'livre', 'encrier', 'plume', 'gelee', 'censeur'] : this.map.route ? ['carton', 'limace', 'douanier', 'jardinier', 'petiteombre', 'percepteur', 'escargot', 'poule', 'lapin'] : this.map.village ? ['citrouille', 'corbeau', 'cane', 'louveteau', 'epouvantard', 'ombre', 'petiteombre', 'escargot', 'poule'] : this.map.glace ? ['bonhomme', 'tete', 'manchot', 'loup', 'glacon', 'sapin', 'yeti'] : ['escargot', 'gelee', 'lapin', 'poule', 'geleeroyale']), 'belier', 'squelette', 'gargouille', 'gobelin', 'coffre', 'taupe', 'troll', 'noir', 'lion', 'dragonneau', 'pigeon'] as MobId[]) this.mobTx(id, false);
    for (const s of Object.keys(A.shotArt)) this.shotTx(s); for (const s of ['ours', 'demon', 'tourelle', 'diablotin', 'baril', 'sire', 'sireassis']) this.autreTx(s, 'moi');
    await ready();
  }
  private static fonts = false;
  resize(): void {
    this.app.resize(); this.w = this.host.clientWidth; this.h = this.host.clientHeight;
    // téléphone debout : 390 unités de large comme sur les maquettes ; grand écran : 760 de haut, 1350 de large au plus
    this.zoom = (this.w < this.h ? Math.max(this.w / 400, this.h / 1000) : Math.max(this.h / 760, this.w / 1350)) * this.loupe;
  }
  /** Hauteur de l'équipe à l'écran, en proportion */
  /** Hauteur de l'équipe à l'écran, sur 1. Devant Papy Romane, elle descend : il est grand, et les bandeaux du haut lui cachaient la tête */
  private bas = 0; get fy(): number { return (this.w < this.h ? .47 : .52) + this.bas; }
  destroy(): void { this.app.destroy({ removeView: true }, { children: true }); }

  // ---------- la page
  private buildGround(): void {
    const M = !!this.map.glace, N = !!this.map.trone, V = !!this.map.village, B = !!this.map.arch, O = !!this.map.lant, Fa = this.map.fal, R = this.map.route, s: Seeded = { rs: this.seed ^ 99 }, page = new Graphics().rect(-14, -14, SIZE + 28, SIZE + 28).fill(0x2e1808).rect(0, 0, SIZE, SIZE).fill(O ? 0x668058 : B ? 0x5a3a26 : N ? 0x9aacc4 : M ? 0xe8ecea : V ? 0xdcc489 : R ? 0xcfd08c : 0xe3cb96); this.ground.addChild(page);
    if (B) this.ground.addChild(parquet(this.map, s)); if (Fa) this.ground.addChild(terrasses(s)); const st = new Graphics(); for (let i = 0; i < (B || Fa ? 0 : 70); i++) st.ellipse(rand(s) * SIZE, rand(s) * SIZE, 80 + rand(s) * 170, 50 + rand(s) * 120).fill({ color: O ? i % 3 ? 0x50704f : 0x849a62 : N ? i % 3 ? 0x8396b2 : 0xb4c4d8 : M ? 0xcddbe3 : V ? i % 3 ? 0xcf9f57 : 0xb3b56c : R ? i % 3 ? 0xb9c678 : 0xe2d79c : 0xd3b67c, alpha: O ? .5 : N ? .5 : M ? .4 : V ? .3 : .28 }); this.ground.addChild(st);
    const Ch = !!this.map.champ; if (Ch) { const P = planB(this.seed); this.ground.addChild(solB(s, P)); this.mursB = new MursB((sp, t, k) => this.bind(sp, t, k), this.ents, this.seed); this.lieuxB = new LieuxB(P); }
    for (const b of this.map.blobs) {
      const g = new Graphics(), n = b.pts.length / 2, P = (i: number) => [b.pts[(i % n) * 2], b.pts[(i % n) * 2 + 1]], mid = (i: number) => { const a = P(i), c = P(i + 1); return [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; };
      const sd: Seeded = { rs: Math.round(b.x) * 31 + Math.round(b.y) }, sorte = V ? Math.floor(rand(sd) * 3) : 0, m0 = mid(0); g.moveTo(m0[0], m0[1]); for (let i = 1; i <= n; i++) { const c = P(i), m = mid(i); g.quadraticCurveTo(c[0], c[1], m[0], m[1]); } g.fill(Fa ? terreDe(b) : O ? 0x4e7560 : N ? 0x74abcb : M ? 0xb7dbe8 : V ? TERRES[sorte] : R ? 0xaac46e : 0xb9c27c);
      let carry = 0; for (let i = 1; i <= n; i++) { const a = mid(i - 1), c = P(i), m = mid(i); let px = a[0], py = a[1]; for (let k = 1; k <= 12; k++) { const t = k / 12, u = 1 - t, x = u * u * a[0] + 2 * u * t * c[0] + t * t * m[0], y = u * u * a[1] + 2 * u * t * c[1] + t * t * m[1]; carry += Math.hypot(x - px, y - py); px = x; py = y; if (carry > 11) { g.rect(x - 1.7, y - 1.7, 3.4, 3.4).fill(Fa ? 0x7d6a34 : O ? 0x355446 : N ? 0x44708f : M ? 0x6fa5bb : V ? 0x7d6a34 : R ? 0x7c9a4c : 0x8c9a56); carry = 0; } } }
      if (M) { for (let i = 0; i < 7; i++) { const a = rand(s) * 6.283, q = Math.sqrt(rand(s)) * b.r * .62, x = b.x + Math.cos(a) * q, y = b.y + Math.sin(a) * q * .8, l = 26 + rand(s) * 46; g.moveTo(x - l, y + l * .3).lineTo(x + l, y - l * .3).moveTo(x - l * .3, y + l * .34).lineTo(x + l * .7, y - l * .04); } g.stroke({ color: 0xffffff, width: 5, alpha: .55, cap: 'round' }); for (let i = 0; i < 3; i++) { const a = rand(s) * 6.283, q = rand(s) * b.r * .5; let x = b.x + Math.cos(a) * q, y = b.y + Math.sin(a) * q * .8; g.moveTo(x, y); for (let e = 0; e < 4; e++) { x += (rand(s) - .5) * 70; y += (rand(s) - .5) * 50; g.lineTo(x, y); } g.stroke({ color: 0x7fb3cb, width: 3, alpha: .9 }); } } // reflets et fissures : c'est de la glace
      if (V) champ(g, b, sd, sorte); this.ground.addChild(g); this.still.push({ o: g, x: b.x, y: b.y, r: b.r * 1.15 });
    }
    if (R) { this.ground.addChild(grandRoute(R, s)); const f = R.t[3]; this.ground.addChild(parvis(f[f.length - 2], f[f.length - 1], ARENE_C - 6, s)); } else for (const p of Ch ? [] : this.map.paths) { const g = new Graphics().moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); if (M) g.stroke({ color: N ? 0x7f8fa8 : 0xc9bda4, width: 58, cap: 'round', join: 'round', alpha: .55 }); g.stroke({ color: Fa ? 0xf0dcb4 : O ? 0xb9a57c : N ? 0xb9c4d4 : M ? 0xe2d6be : 0xf4e6c2, width: M ? 46 : 50, cap: 'round', join: 'round' }); this.ground.addChild(g); }
    if (V) this.ground.addChild(place(SIZE / 2, SIZE / 2, s)); if (Fa) this.ground.addChild(escaliers(Fa));
    const band = tx('bande', () => A.band(320, 20), [0, 0, 320, 20]);
    void ready().then(() => { for (const [x, y, w, r] of [[0, 0, SIZE, 0], [0, SIZE - 20, SIZE, 0], [20, 0, SIZE, Math.PI / 2], [SIZE, 0, SIZE, Math.PI / 2]]) { const t = new TilingSprite({ texture: band.tex, width: w, height: 20 }); t.tileScale.set(1 / band.res); t.position.set(x, y); t.rotation = r; this.ground.addChild(t); } });
    const put = (key: string, body: () => string, x: number, y: number, k: number, to: Container, vb: [number, number, number, number] = [-52, -128, 104, 142]) => { const t = tx(key, body, vb, 1.1), sp = new Sprite(); this.bind(sp, t, k); sp.position.set(x, y); sp.zIndex = y; to.addChild(sp); this.still.push({ o: sp, x, y: y - 40 * k, r: 80 * k }); return sp; };
    for (let i = 0; i < 520; i++) { const v = Math.floor(rand(s) * 4), x = 30 + rand(s) * (SIZE - 60), y = 40 + rand(s) * (SIZE - 70); if (B && i % 3) continue; if (Ch && surRoute(planB(this.seed), x, y)) continue; if (V && Math.hypot(x - SIZE / 2, y - SIZE / 2) < 350) continue; if (R) { const f = R.t[3]; if (Math.hypot(x - f[f.length - 2], y - f[f.length - 1]) < ARENE_C + 8) continue; } if (Fa && Math.hypot(x - SIZE / 2, y - SIZE / 2) < 420) continue; const k = Fa ? `braise${v}` : O ? `fougere${v}` : B ? `page${v}` : N ? `mousse${v}` : M ? `touffe${v}` : V ? `feuille${v}` : R ? `brin${v}` : `fleur${v}`; put(k, A.decor[k], x, y, .7 + rand(s) * .3, this.ground, [-12, -12, 24, 28]).alpha = .75; }
    for (const r of this.map.rocks) { if (r.k === 'maison') { const sp = put(`maison${r.v}`, A.decor[`maison${r.v}`], r.x, r.y + 52, .92, this.ents, A.CADRE_MAISON); this.still[this.still.length - 1].r = 190; this.toits.push({ s: sp, x: r.x, y: r.y + 52, v: r.v }); continue; } if (Fa && r.k === 'abri') continue; const cb = Ch ? chez(planB(this.seed), r.x, r.y) : 0, k = Ch ? r.k === 'arbre' ? [`arbre${r.v}`, `automne${r.v}`, `vieux${r.v}`][cb] : r.k === 'colline' ? ['meule', 'colline', 'talus'][cb] : [`souche${r.v}`, 'rocher', `champ${r.v}`][cb] : Fa ? decorS(r) : O ? r.k === 'arbre' ? `vieux${r.v}` : r.k === 'colline' ? 'talus' : `champ${r.v}` : B ? r.k === 'arbre' ? `lampe${r.v}` : r.k === 'colline' ? `table${r.v}` : `pile${r.v}` : R ? r.k === 'arbre' ? `peuplier${r.v}` : r.k === 'colline' ? `tas${r.v}` : `borne${r.v}` : V ? r.k === 'arbre' ? `automne${r.v}` : r.k === 'colline' ? 'meule' : `souche${r.v}` : N ? r.k === 'arbre' ? ['cristal0', 'cristal1', 'colonne0', 'cristal2'][r.v] ?? 'cristal0' : r.k === 'colline' ? 'pic' : ['crocs', 'eboulis', 'colonne1', 'statue'][r.v] ?? 'eboulis' : M ? r.k === 'arbre' ? `sapin${r.v}` : r.k === 'colline' ? 'pic' : `bloc${r.v}` : r.k === 'arbre' ? `arbre${r.v}` : r.k; put(k, A.decor[k], r.x, r.y, r.s * (r.k === 'arbre' ? .8 : r.k === 'colline' ? .85 : .8), this.ents, R && r.k === 'arbre' ? [-34, -152, 68, 162] : undefined); if (R && r.k === 'arbre') this.hauts.push({ s: this.still[this.still.length - 1].o as Sprite, x: r.x, y: r.y, h: 118 * r.s }); }
    for (const p of this.map.places) {
      if (Ch) continue; if ((V || B) && p.k === 'camp') continue; // au milieu du village, c'est la cloche ; au milieu des Archives, le catalogue
      if (Fa && p.k === 'chateau') { put('cabane', A.decor.cabane, p.x, p.y + 16, 1.7, this.ents, [-100, -120, 170, 132]); continue; } // la cabane du gardien
      if (O && p.k === 'chateau') { put('chezlui', A.decor.chezlui, p.x, p.y + 16, 1.7, this.ents, [-66, -146, 132, 156]); continue; } // chez l'Éteignoir
      if (B && p.k === 'chateau') { put('cabinet', A.decor.cabinet, p.x, p.y - 22, 1.7, this.ents, [-70, -150, 150, 162]); continue; }
      if (V && p.k === 'chateau') { put('moulin', A.decor.moulin, p.x, p.y + 16, 1.7, this.ents); const a = put('ailes', A.decor.ailes, p.x, p.y + 16, 1.7, this.ents, [-64, -64, 128, 128]); a.position.y -= 88 * 1.7; a.zIndex = p.y + 17; this.ailes = a; continue; }
      if (p.k === 'camp' || p.k === 'feu') {
        if (p.k === 'camp') put(M ? 'tenteN' : 'tente', M ? A.decor.tenteN : A.decor.tente, p.x, p.y, 1.1, this.ents); if (!M) continue; const x = p.x - (p.k === 'camp' ? 82 : 0), y = p.y + (p.k === 'camp' ? 40 : 0);
        put('feu', A.decor.feu, x, y, .86, this.ground, [-62, -24, 124, 48]); this.flammes.push({ s: put('flammeF', A.decor.flamme, x, y - 2, .8, this.ents, [-34, -62, 68, 74]), x: p.x, y: p.y, r: Math.random() * 6, k: .8 }); continue;
      }
      if (R && p.k === 'chateau') { put('guerite', A.decor.guerite, p.x, p.y + 16, 1.7, this.ents, [-62, -148, 124, 160]); continue; } // le péage
      if (N && p.k === 'chateau') { const sp = put('trone', () => A.recol(A.decor.trone()), p.x, p.y + 42, 1.16, this.ents, cadreTrone); sp.zIndex = p.y + 8; this.trone = { s: sp, x: p.x, y: p.y }; continue; } // le château du coin, c'est un fauteuil
      const k = p.k === 'mimique' ? 'coffre' : M && ['chateau', 'source', 'autel'].includes(p.k) ? `${p.k}N` : p.k, sp = put(k, A.decor[k], p.x, p.y + (p.k === 'chateau' ? 16 : 0), p.k === 'chateau' ? 1.9 : p.k === 'coffre' || p.k === 'mimique' ? .72 : .95, this.ents, k === 'chateauN' ? [-66, -128, 132, 142] : undefined); this.placeM.set(p.id, sp);
    }
    if (V) this.noir = new Nuit([...this.toits.map((t) => ({ x: t.x, y: t.y - 46, v: t.v, r: 128 })), { x: SIZE / 2, y: SIZE / 2 - 60, v: -1, r: 200 }]);
    if (O) this.ombres = new Noirceur(); if (Fa) this.cimes = new Cimes(Fa, (sp, t, k) => this.bind(sp, t, k), this.ents, this.ground);
    if (B) this.rayons = new Rayonnage(this.map, this.seed, (sp, t, k) => this.bind(sp, t, k), this.ents, this.ground, this.enfle);
    this.gonfle = new Gonfle(this.texts, this.outils); this.coffres = new Coffres((sp, t, k) => this.bind(sp, t, k), (k) => k.startsWith('malle') ? tx(k === 'malle' ? 'c:malle0' : 'c:malle1', () => A.border(A.routeBody(k === 'malle' ? 'malle0' : 'malle1'), 'neutre', .8), [-50, -70, 100, 86], 1.3) : this.decoTx(k), this.ents, this.texts, this.outils); this.trepas = new Trepas((sp, t, k) => this.bind(sp, t, k), this.ents, this.texts, this.outils);
    for (const k of ['coffreOuvert', 'sourceVide', 'gemme', 'gemme2', 'piece', 'dinde', 'tombe']) this.decoTx(k);
  }
  private decoTx = (k: string) => k === 'tombe' ? tx('tombe', () => A.border(A.decor.tombe(), 'neutre'), MB) : tx(k, A.decor[k], k.startsWith('gemme') || k === 'piece' || k === 'dinde' ? [-26, -26, 52, 52] : [-52, -128, 104, 142], 1.1);
  private bind(sp: Sprite, t: Tx, k: number): void {
    const set = () => { if (sp.destroyed) return; sp.texture = t.tex; sp.anchor.set(t.ax, t.ay); sp.scale.set(k / t.res); };
    if (t.ready) set(); else { sp.visible = false; void ready().then(() => { set(); if (!sp.destroyed) sp.visible = true; }); }
  }
  private camp = (id: string): A.Camp => id === this.me ? 'moi' : this.foes.has(id) ? LISERE_B[this.foes.get(id)!] : 'allie';
  heroTx(id: HeroId, vis: string, camp: A.Camp, pose?: Pose): Tx { const v = vis.split(',').map((x) => x.split(':')[0]).filter((x) => { const s = PASSIVES[x as never] as { slot?: string } | undefined; return x === 'epi' || x === 'ult' || x === 'nu' || /^trait\d$/.test(x) || s?.slot === 'tete' || s?.slot === 'main'; }).sort(); const ult = v.includes('ult'), c = ult ? BU : A.large(id) ? A.cadreHero(id) : BOX, cle = `h:${id}:${v.join('+')}:${camp}`; return pose ? tx(`${cle}:${pose}`, () => A.border(prend(A.heroBody(id, v), pose, HEROS_P[id]), camp), ample(c), (ult ? 1.15 : 1) * (camp === 'moi' ? 1 : .8)) : tx(cle, () => A.border(A.heroBody(id, v), camp), c, ult ? 1.15 : 1); }
  private mobTx(id: MobId, chef: boolean, camp: A.Camp = 'ennemi'): Tx { const big = MOBS[id].boss; if (id === 'maitre' && this.tenue) { const t = this.tenue; return tx(`m:maitre:${t}`, () => A.border(A.maitreBody(t), camp, .6), A.cadreMaitre(t), 2); } return tx(`m:${id}:${chef ? 1 : 0}:${camp}`, () => { if (id === 'bloc') return A.blocBody('ennemi'); const b = A.mobBody(id) + (chef ? A.chef(id) : ''); return A.border(b, camp, big ? .6 : MOBS[id].semi || id === 'pilone' || id === 'ombre' ? .8 : 1); }, A.CADRE[id] ?? (MOBS[id].semi || MOBS[id].coup ? MG : MB), big ? 2 : MOBS[id].semi || id === 'pilone' || id === 'ombre' ? 1.5 : 1); }
  /** Le pas et la frappe d'un boss, d'après son dessin au repos */
  private bossTx(id: MobId, pose: Pose, camp: A.Camp, chef: boolean, sorte: string): Tx {
    const c = id === 'maitre' && this.tenue ? A.cadreMaitre(this.tenue) : id === 'papy' ? CADRE_SO.papy : A.CADRE[id] ?? MG, corps = () => sorte === 'nu' ? A.balourdSansCasque() : id === 'papy' ? A.papyBody(sorte as 'papy') : id === 'maitre' && this.tenue ? A.maitreBody(this.tenue) : A.mobBody(id) + (chef ? A.chef(id) : '');
    return tx(`m:${id}:${sorte}:${chef ? 1 : 0}:${id === 'maitre' ? this.tenue : ''}:${camp}:${pose}`, () => A.border(prend(corps(), pose, BOSS_P[id]), camp, MOBS[id].boss ? .6 : .8), ample(c, 1.4), MOBS[id].boss ? 1.7 : 1.3);
  }
  private peint = 0;
  /** L'image à montrer : au repos, au pas ou en train de frapper. Les images de plus sont peintes une par une, seulement si on en a besoin ; en attendant, il garde celle du repos. */
  private anime(e: Ent, t: Tx, cle: string, veut: Pose | null, fait: (p: Pose) => Tx): Tx {
    if (e.pk !== cle) { e.pk = cle; e.po = {}; } let T = t;
    if (veut && t.ready) { let q = e.po![veut]; if (!q && this.tick - this.peint > .1) { this.peint = this.tick; q = e.po![veut] = fait(veut); } if (q?.ready) T = q; }
    if (T.ready && e.sp.texture !== T.tex) { e.sp.texture = T.tex; e.sp.anchor.set(T.ax, T.ay); } return T;
  }
  /** Un héros vient de frapper : à qui joue les sons */ coupDe: (id: string, moi: boolean) => void = () => {};
  /** Il frappe : l'image reste un quart de seconde, puis il reprend un instant sa place, même s'il tape très vite. 2 : ça commence tout de suite. */
  private frappe(e: Ent, dt: number, coup: boolean, d = .24): 0 | 1 | 2 { e.cp = Math.max(-.09, (e.cp ?? 0) - dt); if (coup && e.cp <= -.09) { e.cp = d; return 2; } return e.cp > 0 ? 1 : 0; }
  private fantomeTx = (h: HeroId): Tx => tx(`m:fantome:${h}`, () => A.border(A.fantomeBody(h), 'ennemi', 1), BOX, 1.2);
  private shotTx = (k: string) => tx(`s:${k}`, () => A.border(A.shotArt[k] ? A.shotArt[k]() : '', k === 'os' || k === 'flammeche' || k === 'cri' ? 'ennemi' : 'neutre', .5), k === 'vache' ? BV : [-40, -32, 80, 64]);

  /** Ours, démon, tourelle, diablotin, baril */
  private autreTx = (k: string, camp: A.Camp, pose?: Pose): Tx => pose ? tx(`w:${k}:${camp}:${pose}`, () => A.border(prend(A.autreBody(k), pose, HEROS_P[k]), camp), ample(BOX)) : tx(`w:${k}:${camp}`, () => A.border(A.autreBody(k), camp), BOX);

  // ---------- une image
  frame(a: Snap, b: Snap, k: number, dt: number, off: { x: number; y: number }, cam: { x: number; y: number }): void {
    this.tick += dt; const now = this.tick, L = (p: number, q: number) => p + (q - p) * k, t = L(a.t, b.t);
    this.shake = Math.max(0, this.shake - dt * 3); this.cx = cam.x; this.cy = cam.y;
    this.bas += (((b.som?.p ?? 0) >= 2 ? .13 : 0) - this.bas) * Math.min(1, dt * 1.6); const sh = this.reduced ? 0 : this.shake * 5, z = this.zoom, fy = this.fy;
    this.world.scale.set(z); this.world.position.set(this.w / 2 - this.cx * z + (Math.random() - .5) * sh, this.h * fy - this.cy * z + (Math.random() - .5) * sh);
    const vw = this.w / z / 2 + 40, vh = this.h / z * Math.max(.55, fy) + 40, inV = (x: number, y: number, r: number) => Math.abs(x - this.cx) < vw + r && Math.abs(y - this.cy) < vh + r;
    if (b.bat) this.foes = new Map(b.pl.flatMap((p): [string, 1 | 2][] => p.en ? [[p.id, p.en]] : [])); if (b.mj) this.tenue = b.mj[6] ?? ''; this.lieu(b); for (const s of this.still) s.o.visible = !this.dj && inV(s.x, s.y, s.r);
    const low = this.low.vide(), high = this.high.clear(), bars = this.bars.vide(), step = (ph: number, fast: boolean) => this.bobbing && !this.reduced ? ((now * (fast ? 1.9 : 1.1) + ph) % 1 < .5 ? 0 : -3.6) : 0;
    if (this.map.arch) { const W = b.arch?.w && !b.lieu ? 1 : 0; this.eau = Math.max(0, Math.min(1, this.eau + (W ? dt : -dt) * 1.6)); if (this.eau > 0 && !this.dj) crue(low, this.cx, this.cy, vw, vh, now, this.eau, this.reduced); this.rayons!.frame(b, this.me, low, high, now, dt, (x, y, r) => !this.dj && inV(x, y, r), this.reduced); }
    const O = this.ombres && b.bois && !this.dj ? this.ombres : null; if (this.ombres) { this.ombres.root.visible = !!O; O?.allume(a, b, k, this.me, off, dt, this.reduced); }
    this.cimes?.frame(a, b, k, this.me, low, high, now, dt, !this.dj, this.cx, this.cy + (.5 - fy) * this.h / z, vw, vh, this.reduced, this.outils); const used = new Set(b.u);
    for (const p of this.map.places) { // lieux : cercle doré quand ils servent encore
      if (this.dj || p.k === 'camp' || p.k === 'chateau' || p.k === 'feu' || !inV(p.x, p.y, 90)) continue; const sp = this.placeM.get(p.id)!, u = used.has(p.id);
      if (p.k === 'mimique') { sp.visible &&= !u; if (!u && now % 3.1 < .25) sp.x = p.x + Math.sin(now * 60) * 2; else sp.x = p.x; }
      if (p.k === 'coffre') sp.visible &&= !u; /* vidé, il s'en va */ if (p.k === 'source') this.bind(sp, u ? this.decoTx('sourceVide') : this.decoTx(this.map.glace ? 'sourceN' : 'source'), .95);
      if (p.k === 'autel') sp.alpha = u ? .55 : 1;
      if (!u) O?.reflet(p.id, p.k, p.x, p.y, this.reduced); if (!u) { const r = 46 + Math.sin(now * 2.4) * 3; low.ellipse(p.x, p.y, r, r * .55).stroke({ color: p.k === 'source' ? 0x4f8f86 : 0xd99a1c, width: 3, alpha: .8 }); }
    }
    this.moiPi = b.pl.findIndex((p) => p.id === this.me); this.feux(b, low, now, inV); this.zones(b, low, high, now, a, k); if (b.lieu?.[0] === 'arene') this.arene(b.lieu, low, now, b); if (this.dj) { this.dj.moi = this.moiPi; this.dj.frame(a, b, k, now, low, high, inV); } this.choses(a, b, k, dt, low, high, off, inV);
    // ramassage
    const pk = new Map(a.k.map((q) => [q[0], q])), live = new Set<number>();
    for (const q of b.k) { live.add(q[0]); let sp = this.pickM.get(q[0]); const key = q[1] === 1 ? 'piece' : q[1] === 2 ? 'dinde' : q[4] >= 8 ? 'gemme2' : 'gemme'; if (!sp) { sp = new Sprite(); this.bind(sp, this.decoTx(key), q[1] === 2 ? .95 : .62); this.flat.addChild(sp); this.pickM.set(q[0], sp); const S = this.trepas.source(q[2], q[3]); if (S) sp.vol = [S.x, S.y, -Math.random() * .12]; } const o = pk.get(q[0]); if (sp.vol && (sp.vol[2] += dt / .6) < 1) { const u = Math.max(0, sp.vol[2]); sp.position.set(sp.vol[0] + (q[2] - sp.vol[0]) * u, sp.vol[1] + (q[3] - sp.vol[1]) * u - arc(u) * 92); continue; } delete sp.vol; sp.position.set(o ? L(o[2], q[2]) : q[2], (o ? L(o[3], q[3]) : q[3]) + Math.sin(now * 4 + q[0]) * 1.5); }
    for (const [id, sp] of this.pickM) if (!live.has(id)) { sp.destroy(); this.pickM.delete(id); }
    if (b.bat) { this.mursB?.frame(b, b.pl.find((p) => p.id === this.me), low, bars, high, now, this.reduced, inV); this.lieuxB?.frame(b, b.pl.find((p) => p.id === this.me), low, now, z, Math.min(2, window.devicePixelRatio || 1), this.reduced, inV); } this.drawMobs(a, b, k, dt, step, low, bars, inV); this.drawParties(a, b, k, t, dt, step, low, bars, high, off); this.drawMinions(a, b, k, dt, step, low, bars); if (b.pl.length > 1 || !b.pl.some((p) => p.id === this.me)) this.noms.frame(b.pl, this.me, this.heros(b), this.zoom, Math.min(2, window.devicePixelRatio || 1));
    // tirs
    const so = new Map(a.s.map((q) => [q[0], q])), sl = new Set<number>();
    for (const q of b.s) { sl.add(q[0]); let sp = this.shotM.get(q[0]); if (!sp) { sp = new Sprite(); this.bind(sp, this.shotTx(q[1]), q[1] === 'vache' ? .86 : q[5] ? 1.05 : .62); this.shots.addChild(sp); this.shotM.set(q[0], sp); } const o = so.get(q[0]); sp.position.set(o ? L(o[2], q[2]) : q[2], o ? L(o[3], q[3]) : q[3]); sp.rotation = q[1] === 'vache' ? Math.sin(now * 15) * .13 : q[1] === 'os' ? now * 9 : q[1] === 'bombe' ? now * 7 : ['amende', 'tampon', 'chut', 'coeur'].includes(q[1]) ? Math.sin(now * 8 + q[0]) * .45 : ['chope', 'godasse', 'buste', 'commode', 'boulette', 'piece'].includes(q[1]) ? now * 11 + q[0] : q[1] === 'tomate' ? now * 9 + q[0] : q[1] === 'rumeur' ? Math.sin(now * 7 + q[0]) * .16 : q[1] === 'poils' ? now * 5 + q[0] : q[1] === 'note' ? Math.sin(now * 9 + q[0]) * .35 : q[1] === 'crane' ? 0 : q[4]; if (q[1] === 'vache') { if (sp.scale.x > 0 && Math.cos(q[4]) < 0) sp.scale.x *= -1; if (Math.random() < dt * 9 && !this.reduced) this.bit('gemme', sp.x - Math.cos(q[4]) * 34, sp.y + 26, 0xc9b48c, .4, .5, 0, -30); } else if (q[5] && Math.random() < .5 && !this.reduced) this.bit('gemme', sp.x, sp.y, 0xffa040, .25, .3); }
    for (const [id, sp] of this.shotM) if (!sl.has(id)) { sp.destroy(); this.shotM.delete(id); }
    // effets, textes, éclats
    { const i = this.moiPi, p = b.pl[i], q = a.pl[i] ?? p, d = Math.max(0, Math.min(.1, t - this.tJeu)); this.tJeu = t; this.eqs = b.pl; this.der = b; this.gonfle.frame(Math.min(.1, dt), low, high, this.reduced); this.coffres.frame(d, Math.min(.1, dt), low, high, this.reduced, p && { x: L(q.x, p.x) + off.x, y: L(q.y, p.y) + off.y }); this.trepas.frame(Math.min(.1, dt), low, high, this.reduced, p && { x: L(q.x, p.x) + off.x, y: L(q.y, p.y) + off.y }); }
    this.fx = this.fx.filter((f) => { f.t += dt; if (f.t >= f.d) return false; f.f(f.low ? low : high, f.t / f.d); return true; });
    for (const p of this.pops) if (p.busy) { p.t += dt; const u = p.t / p.d; if (u >= 1) { p.busy = false; p.o.visible = false; continue; } p.o.position.set(p.x, p.y - p.vy * (1 - (1 - u) ** 2)); p.o.alpha = u > .7 ? (1 - u) / .3 : 1; }
    this.bits = this.bits.filter((q) => { q.t += dt; if (q.t >= q.d) { q.s.destroy(); return false; } q.vy += q.g * dt; q.s.x += q.vx * dt; q.s.y += q.vy * dt; q.s.rotation += q.r * dt; q.s.alpha = q.plein ? 1 : Math.min(1, (1 - q.t / q.d) * 2); return true; });
    O?.peint(this.cx, this.cy + (.5 - fy) * this.h / z, this.w / z + 60, this.h / z + 60); this.obscur(dt, b); this.temps(b, dt); low.fin(); bars.fin(); this.app.render();
  }
  /** Les feux de camp dansent ; pendant une tempête, un cercle montre jusqu'où on est à l'abri */
  private feux(b: Snap, low: Graphics, t: number, inV: (x: number, y: number, r: number) => boolean): void {
    if (this.dj) return; const ph = b.met?.[0] ?? 0;
    for (const f of this.flammes) {
      if (!inV(f.x, f.y, 190)) continue; const k = this.reduced ? 1 : 1 + Math.sin(t * 9 + f.r) * .07 + Math.sin(t * 23 + f.r) * .04, o = f.s.scale.x; if (f.s.visible && o) { const z = (f.s as Sprite & { z?: number }).z ??= o; f.s.scale.set(z * (2 - k), z * k); }
      if (!ph) continue; const r = ABRI + Math.sin(t * 2.4) * 3; low.circle(f.x, f.y, r).fill({ color: 0xffc85a, alpha: .2 }).stroke({ color: 0xe98a3a, width: 5, alpha: .9 });
    }
    const me = ph === 2 ? b.pl.find((p) => p.id === this.me) : null, fr = b.met?.[4] ?? 0; if (me && fr > 4) { const x = this.cx, y = this.cy - 4, a = -Math.PI / 2; low.circle(x, y, 92).stroke({ color: 0xffffff, width: 9, alpha: .75 }); low.moveTo(x + Math.cos(a) * 92, y + Math.sin(a) * 92).arc(x, y, 92, a, a + 6.283 * fr / 100).stroke({ color: fr >= 100 ? 0x2f6fd6 : 0x6fb7dd, width: 7 }); } // le froid qui monte autour de mon équipe
  }
  /** Neige, vent et brouillard blanc de la montagne */
  private temps(b: Snap, dt: number): void {
    if (!this.map.glace) return; const dehors = !this.dj && (this.map.trone || b.lieu?.[0] !== 'arene'), ph = dehors && !this.map.trone ? b.met?.[0] ?? 0 : 0; this.vent += ((ph === 2 ? 1 : ph === 1 ? .28 : 0) - this.vent) * Math.min(1, dt * 1.7); if (!dehors) this.vent = 0;
    if (!this.flocons.length) {
      const c = document.createElement('canvas'); c.width = c.height = 24; const q = c.getContext('2d')!, d = q.createRadialGradient(12, 12, 2, 12, 12, 11); d.addColorStop(0, '#fff'); d.addColorStop(.6, 'rgba(255,255,255,.95)'); d.addColorStop(1, 'rgba(190,212,226,0)'); q.fillStyle = d; q.fillRect(0, 0, 24, 24); const t = Texture.from(c);
      const v = document.createElement('canvas'), n = v.width = v.height = 1024, u = v.getContext('2d')!, e = u.createRadialGradient(n / 2, n / 2, n * .07, n / 2, n / 2, n * .27); e.addColorStop(0, 'rgba(232,240,246,0)'); e.addColorStop(.45, 'rgba(232,240,246,.42)'); e.addColorStop(1, 'rgba(232,240,246,.93)'); u.fillStyle = e; u.fillRect(0, 0, n, n); this.voileN = new Sprite(Texture.from(v)); this.voileN.anchor.set(.5); this.app.stage.addChild(this.voileN);
      for (let i = 0; i < 84; i++) { const s = new Sprite(t); s.anchor.set(.5); this.app.stage.addChild(s); this.flocons.push({ s, x: Math.random() * this.w, y: Math.random() * this.h, z: .5 + Math.random() * .9, r: Math.random() * 6 }); }
    }
    const V = this.voileN!, k = Math.max(0, (this.vent - .28) / .72); V.visible = k > .01; V.alpha = k * (b.met?.[3] ? .78 : 1); this.fort += ((ph === 2 ? (b.met?.[5] ?? 0) / 100 : 0) - this.fort) * Math.min(1, dt * 1.5); const FO = this.fort; /* plus on reste dehors, plus le blanc se referme et plus la neige file */ V.position.set(this.w / 2, this.h * this.fy); V.scale.set(this.zoom * 1900 / 1024 * (1 - .3 * FO));
    const a = b.met?.[2] ?? 1.2, n = this.reduced ? 0 : Math.round(32 + 38 * k + 14 * k * FO), dx = (this.cx - this.oeil0.x) * this.zoom, dy = (this.cy - this.oeil0.y) * this.zoom, saut = Math.abs(dx) + Math.abs(dy) > 200, vx = 14 * (1 - k) + Math.cos(a) * 980 * k * (1 + .7 * FO), vy = 46 * (1 - k) + Math.sin(a) * 980 * k * (1 + .7 * FO); if (FO > .3 && !this.reduced) this.shake = Math.max(this.shake, FO * .22); this.oeil0 = { x: this.cx, y: this.cy };
    this.flocons.forEach((f, i) => {
      f.s.visible = dehors && i < n; if (!f.s.visible) return; f.x += (vx * f.z + Math.sin(this.tick * 1.3 + f.r) * 12 * (1 - k)) * dt - (saut ? 0 : dx * f.z); f.y += vy * f.z * dt - (saut ? 0 : dy * f.z); const W = this.w + 80, H = this.h + 80; f.x = ((f.x + 40) % W + W) % W - 40; f.y = ((f.y + 40) % H + H) % H - 40;
      f.s.position.set(f.x, f.y); f.s.rotation = a; f.s.scale.set(f.z * .42 * (1 + k * 5.5), f.z * .42 * (1 - k * .45)); f.s.alpha = .55 + f.z * .3;
    });
  }
  /** Nuit noire : on ne voit bien que quelques pas autour de l'équipe */
  private obscur(dt: number, b: Snap): void {
    this.large += ((b.vb ?? 1) - this.large) * Math.min(1, dt * 3); if (this.ombres && !this.dj) { if (this.voileNuit) this.voileNuit.visible = false; return; } // au Bois, le noir est déjà là
    const noir = !!b.arch?.n && !this.dj; this.noirci = this.nuit ? 1 : Math.max(0, Math.min(1, this.noirci + (noir ? dt * 2.2 : -dt * 1.2))); if (!this.nuit && this.noirci <= 0) { if (this.voileNuit) this.voileNuit.visible = false; return; }
    if (!this.voileNuit) { const c = document.createElement('canvas'), n = c.width = c.height = 1024, q = c.getContext('2d')!, d = q.createRadialGradient(n / 2, n / 2, n * .053, n / 2, n / 2, n * .118); d.addColorStop(0, 'rgba(22,14,30,0)'); d.addColorStop(.55, 'rgba(22,14,30,.5)'); d.addColorStop(1, 'rgba(22,14,30,.93)'); q.fillStyle = d; q.fillRect(0, 0, n, n); this.voileNuit = new Sprite(Texture.from(c)); this.voileNuit.anchor.set(.5); this.voileNuit.alpha = 0; this.app.stage.addChild(this.voileNuit); }
    const v = this.voileNuit; v.visible = true; v.alpha = this.nuit ? Math.min(1, v.alpha + dt * .5) : this.noirci * (b.lieu ? .8 : .97); v.position.set(this.w / 2, this.h * this.fy); v.scale.set(this.zoom * 1900 / 1024 * this.large * (this.nuit ? 1 : b.lieu ? 1.7 : 1.3) * (this.reduced ? 1 : 1 + Math.sin(this.tick * 5) * .012 + Math.sin(this.tick * 13) * .008)); // la bougie tremble un peu
  }
  /** Où se trouve, à l'écran, le dessus de la tête d'un héros (« compte/rang ») ou d'un monstre (« m12 ») */
  ouEst(k: string): { x: number; y: number } | null {
    if (k === 'c') { const D = this.dame, z = this.zoom; return D.e ? { x: (D.x + 62 * D.e.face - this.cx) * z + this.w / 2, y: (D.y - 176 - this.cy) * z + this.h * this.fy } : null; } // Dame Coquille
    const m = k[0] === 'm', e = m ? this.mobs.get(Number(k.slice(1))) : this.heroes.get(k); if (!e) return null; const z = this.zoom;
    return { x: (e.x - this.cx) * z + this.w / 2, y: (e.y - (m ? e.haut ?? 88 : e.key === 'tombe' ? 52 : 66) - this.cy) * z + this.h * this.fy };
  }
  /** Où est dessiné un héros, d'après la place de son équipe et la sienne */
  private heros = (b: Snap) => (pi: number, hi: number): { x: number; y: number } | null => { const e = this.heroes.get(`${b.pl[pi]?.id}/${hi}`); return e && e.key !== 'tombe' ? e : null; };
  /** On entre dans un donjon ou on en sort : la carte laisse la place aux salles */
  private lieu(b: Snap): void {
    const L = b.lieu?.[0] === 'donjon' ? b.lieu : null; if (L ? this.dj?.graine === L[1] && this.dj.d === L[2] : !this.dj) return;
    this.dj?.destroy(); this.dj = null; if (L) { this.dj = new DonjonVue(L[1], L[2], (s, t, k) => this.bind(s, t, k), this.ents, this.enfle); this.boite.addChild(this.dj.root); } this.ground.visible = !L; this.fx = []; this.coffres.vide(); this.trepas.vide(); this.gonfle.vide();
  }
  /** Arène : le dehors s'assombrit, un cercle de feu violet ferme le passage */
  private arene([, x, y, r, ph]: ['arene', number, number, number, number], g: Graphics, t: number, b: Snap): void {
    if (this.ombres) { areneN(this.ombres.g, x, y, r, ph, b, t, this.reduced); return; }
    if (this.cimes) { areneS(g, x, y, r, ph, b.som?.f ?? 0, t, this.reduced); return; }
    if (r === ARENE_A && this.map.arch) { areneB(g, x, y, r, ph, t, this.reduced); return; }
    if (r === ARENE_C && this.map.route) { areneD(g, x, y, r, ph, t, this.reduced); return; }
    if (this.map.village && Math.hypot(x - SIZE / 2, y - SIZE / 2) < 3) { areneV(g, x, y, r, ph, t, this.reduced); return; }
    if (this.trone && Math.hypot(x - this.trone.x, y - this.trone.y) < 3) { areneGel(g, x, y, r, ph, t, this.reduced); return; } const V = 0x73607c, al = ph === 2 ? .5 : 1; g.rect(x - 1500, y - 1500, 3000, 3000).fill({ color: 0x241a1e, alpha: .5 * al }).circle(x, y, r).cut();
    g.circle(x, y, r).fill({ color: 0x73607c, alpha: .16 }); g.circle(x, y, r - 16).stroke({ color: V, width: 2.5, alpha: .55 * al }); g.circle(x, y, 74).stroke({ color: V, width: 2.5, alpha: .4 * al });
    const s: number[] = []; for (let i = 0; i < 5; i++) { const a = i * 4 * Math.PI / 5 - Math.PI / 2; s.push(x + Math.cos(a) * (r - 16), y + Math.sin(a) * (r - 16)); } g.poly(s).stroke({ color: V, width: 2.5, alpha: .3 * al }); // étoile à cinq branches
    for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, h = (19 + Math.sin(t * 8 + i * 2.3) * 5) * (ph === 2 ? .5 : 1), w = 11; g.moveTo(px - w, py + 4).quadraticCurveTo(px - w - 1, py - h * .5, px, py - h * 1.5).quadraticCurveTo(px + w + 1, py - h * .5, px + w, py + 4).closePath().fill({ color: 0x8a5bc0, alpha: al }).stroke({ color: INK, width: 2, alpha: al }); g.moveTo(px - 4, py + 2).quadraticCurveTo(px - 4, py - h * .3, px, py - h * .7).quadraticCurveTo(px + 4, py - h * .3, px + 4, py + 2).closePath().fill({ color: 0xd9b0f0, alpha: al }); }
  }
  /** L'œuf dans les bras, on ne cherche pas le nid : des flèches courent au sol jusqu'à lui, une colonne de lumière le montre de loin, une grande flèche saute au-dessus */
  private versLeNid(a: Snap, b: Snap, k: number, i: number, nx: number, ny: number, low: Calque, high: Graphics, off: { x: number; y: number }, inV: (x: number, y: number, r: number) => boolean): void {
    const now = this.tick, p = b.pl[i], o = a.pl[i] ?? p; if (!p) return; const mien = p.id === this.me, x = o.x + (p.x - o.x) * k + (mien ? off.x : 0), y = o.y + (p.y - o.y) * k + (mien ? off.y : 0), D = Math.hypot(nx - x, ny - y), ux = (nx - x) / (D || 1), uy = (ny - y) / (D || 1), PAS = 66, N = 9;
    for (let j = 0; j < N; j++) { // la file part de ses pieds et avance vers le nid
      const d = 58 + (j * PAS + now * 120) % (N * PAS), al = Math.min(1, (d - 58) / 30, (N * PAS + 58 - d) / 160); if (d > D - 84 || al <= 0) continue; const cx = x + ux * d, cy = y + uy * d; if (!inV(cx, cy, 30)) continue; const q = (f: number, c: number) => [cx + ux * f - uy * c, cy + uy * f + ux * c];
      low.poly([...q(24, 0), ...q(-8, 24), ...q(-20, 24), ...q(-4, 0), ...q(-20, -24), ...q(-8, -24)]).fill({ color: GOLD, alpha: al }).stroke({ color: INK, width: 3.5, alpha: al, join: 'round' });
    }
    if (!inV(nx, ny, 460)) return; const b1 = .5 + .5 * Math.sin(now * 5); for (let j = 0; j < 2; j++) { const u = (now * .8 + j * .5) % 1; low.circle(nx, ny, 62 + u * 70).stroke({ color: GOLD, width: 6 * (1 - u) + 1, alpha: 1 - u }); }
    for (const [l, al] of [[58, .16], [36, .2], [16, .26]]) high.poly([nx - l, ny, nx + l, ny, nx + l * .8, ny - 440, nx - l * .8, ny - 440]).fill({ color: 0xffd75e, alpha: al + b1 * .06 });
    const g = Math.max(1, .75 / this.zoom), h = ny - 78 - Math.abs(Math.sin(now * 5)) * 26, f = [[0, 0], [-34, -36], [-15, -36], [-15, -76], [15, -76], [15, -36], [34, -36]].flatMap(([u, v]) => [nx + u * g, h + v * g]); high.poly(f).fill(0xffd75e).stroke({ color: INK, width: 5 * g, join: 'round' });
  }
  /** Objets d'événement : cage, œuf, nid, autel maudit */
  private choses(a: Snap, b: Snap, k: number, dt: number, low: Calque, high: Graphics, off: { x: number; y: number }, inV: (x: number, y: number, r: number) => boolean): void {
    const now = this.tick;
    if (this.trone && this.trone.s.visible) { const q = this.trone, der = b.pl.some((p) => p.id === this.me && p.h.some((h) => !h[3] && Math.abs(h[0] - q.x) < 110 && h[1] < q.y + 6 && h[1] > q.y - 250)); q.s.alpha += ((der ? .4 : 1) - q.s.alpha) * Math.min(1, dt * 8); } // le dossier est haut : on voit ses héros derrière
    if (this.map.village) this.maisonnee(b, dt, now);
    if (this.map.route) this.portees(a, b, k, dt, off, inV); if (b.arch) this.chapitres(a, b, k, dt, low, off, inV);
    const oeuf = b.c.find((c) => c[1] === 'oeuf' && c[4] > 0), nid = oeuf && b.c.find((c) => c[1] === 'nid'); if (oeuf && nid) this.versLeNid(a, b, k, oeuf[4] - 1, nid[2], nid[3], low, high, off, inV);
    for (const [id, kind, cx, cy, st, pr, nom] of b.c) {
      const hero = kind === 'paravent' ? this.tenue : nom; if (kind === 'coquille' || kind === 'salade' || kind === 'panneau' || kind === 'malle') { this.convoi([id, kind, cx, cy, st, pr, hero], a, b, k, dt, low, high, inV); continue; }
      if (kind === 'lanterne' || kind === 'bougie' || kind === 'torche') { this.veilleuse([id, kind, cx, cy, st, pr, hero], b, dt, low, high, inV); continue; }
      if (kind === 'amas' || kind === 'brasero' || kind === 'dentier' || kind === 'ancien') { this.butin([id, kind, cx, cy, st, pr, hero], a, b, k, dt, low, high, off, inV); continue; }
      if (kind === 'catalogue' || kind === 'point') { this.lutrin([id, kind, cx, cy, st, pr, hero], b, dt, low, high, inV); continue; }
      if (kind === 'cloche' || kind === 'gens' || kind === 'maison' || kind === 'trace' || kind === 'baton') { this.bourg([id, kind, cx, cy, st, pr, hero], a, b, k, dt, low, high, inV); continue; }
      if (kind === 'pilone') { // debout, c'est un monstre comme un autre ; brisé, ou pendant une arène, c'est du décor
        const la = !st; if (!inV(cx, cy, 270)) { const v = this.choseM.get(id as never); if (v) { v.root.visible = false; v.seen = now; } continue; }
        if (la) { const q = 1 + Math.sin(now * 2.1 + id) * .08; low.ellipse(cx, cy, 92 * q, 40 * q).fill({ color: 0x2a86e4, alpha: .2 }).stroke({ color: 0x8fe4ff, width: 3, alpha: .6 }); if (b.m.some((m) => m[1] === 'pilone' && Math.abs(m[2] - cx) < 4 && Math.abs(m[3] - cy) < 4)) continue; }
        const t = la ? this.mobTx('pilone', false) : tx('c:ruine', () => A.border(A.ruineBody(), 'neutre', .7), [-96, -112, 260, 146], 1.4), e = this.ent(this.choseM as never, id, t, `pilone${st}`, 1); e.root.visible = true; this.pose(e, cx, cy, 1, 0, dt, false, 0, 0, 1, t); if (!la) low.ellipse(cx, cy + 4, 62, 20).fill({ color: INK, alpha: .22 }); continue;
      }
      if (kind === 'roi') { // il dort. Pour l'instant.
        const t = tx('c:roi', () => A.border(A.roiBody('dort'), 'ennemi', .6), A.CADRE.lichen!, 1.6), e = this.ent(this.choseM as never, id, t, 'roi', .94); e.root.visible = inV(cx, cy, 260); if (!e.root.visible) continue; this.pose(e, cx, cy, 1, 0, dt, false, 0, 0, .94, t); if (!this.reduced && t.ready) e.sp.scale.y *= 1 + Math.sin(now * 1.6) * .008; e.sp.alpha = this.trone && this.trone.s.alpha < .7 ? .55 : 1;
        if (st < 0) { // gardé : une bulle bleue, et au-dessus de lui les pylônes qui restent
          const n = b.c.filter((c) => c[1] === 'pilone' && !c[4]).length, q = 128 + Math.sin(now * 1.6) * 3; low.circle(cx, cy - 30, q).fill({ color: 0x2a86e4, alpha: .16 }).stroke({ color: 0x2a86e4, width: 5, alpha: .9 }); high.ellipse(cx, cy - 96, 104, 134).fill({ color: 0x8fe4ff, alpha: .13 }).stroke({ color: 0x8fe4ff, width: 3.5, alpha: .6 });
          for (let i = 0; i < 3; i++) { const u = cx - 30 + i * 30, v = cy - 262; high.poly([u, v - 15, u + 10, v, u, v + 15, u - 10, v]).fill(i < n ? 0x2a86e4 : CREAM).stroke({ color: INK, width: 3.5, join: 'round' }); }
          if (Math.random() < dt * .7) this.pop(cx + 44, cy - 178, 'z z z', 'pwK', 18, 1.6, 30); continue; }
        const q = PRES_ROI + Math.sin(now * 2.2) * 3; low.circle(cx, cy - 30, q).fill({ color: 0x2b3f66, alpha: .1 }).stroke({ color: st ? RED : 0x35557f, width: 4, alpha: .85 }); if (pr > 0) { low.circle(cx, cy - 30, PRES_ROI * pr / 100).fill({ color: RED, alpha: .24 }); high.circle(cx, cy - 266, 19).fill(CREAM); high.moveTo(cx, cy - 266).arc(cx, cy - 266, 19, -Math.PI / 2, -Math.PI / 2 + pr / 100 * 6.283).closePath().fill(RED); high.circle(cx, cy - 266, 19).stroke({ color: INK, width: 3.5 }); }
        if (Math.random() < dt * .7) this.pop(cx + 44, cy - 178, pr > 50 ? 'Hmm ?' : 'z z z', 'pwK', pr > 50 ? 22 : 18, 1.6, 30); continue;
      }
      const pte = kind === 'porte', S = { stele: .74, cage: .74, oeuf: .8, nid: 1, autelm: .95, porte: 1.12 }[kind] ?? 1, t = kind === 'stele' ? tx(`c:stele:${st}`, () => A.border(A.steleBody(st), 'neutre', .8), [-84, -146, 168, 166], 1.1) : pte ? tx(`c:porte:${hero}:${st}`, () => A.border(A.porteBody(hero, !!st), 'neutre', .8), [-96, -176, 192, 194], 1.3) : tx(`c:${kind}:${hero}`, () => A.border(A.choseBody(kind, hero), 'neutre', .8), kind === 'paravent' ? [-98, -152, 196, 180] : [-84, -146, 168, 166], 1.1), e = this.ent(this.choseM as never, id, t, kind + hero + (pte || kind === 'stele' ? st : ''), S); let x = cx, y = cy, haut = 0;
      if (kind === 'oeuf' && st > 0) { const p = b.pl[st - 1], o = a.pl[st - 1] ?? p, mine = p?.id === this.me; if (p) { x = o.x + (p.x - o.x) * k + (mine ? off.x : 0); y = o.y + (p.y - o.y) * k + (mine ? off.y : 0) + 40; haut = -128 + Math.sin(now * 9) * 3; } }
      e.root.visible = inV(x, y, pte ? 230 : 150); if (!e.root.visible) continue; this.pose(e, x, y, 1, haut, dt, false, 0, 0, S, t); if (!haut) low.ellipse(x, y + 1, kind === 'nid' ? 50 : 34, kind === 'nid' ? 16 : 12).fill({ color: INK, alpha: .25 });
      const R = kind === 'autelm' ? 88 : kind === 'nid' ? 62 : 0;
      if (R) { const c = kind === 'nid' ? 0xd99a1c : 0x8a5bc0, q = R + Math.sin(now * 2.6) * 3; low.circle(x, y, q).fill({ color: c, alpha: .13 }).stroke({ color: c, width: 3.5, alpha: .85 }); }
      if (kind === 'autelm' && pr > 0) { low.circle(x, y, R * pr / 100).fill({ color: 0x8a5bc0, alpha: .35 }); high.moveTo(x, y - 128).arc(x, y - 128, 17, -Math.PI / 2, -Math.PI / 2 + pr / 100 * 6.283).closePath().fill(0x8a5bc0); high.circle(x, y - 128, 17).stroke({ color: INK, width: 3.5 }); }
      if (pte) { // ouverte : le cercle où toute l'équipe doit se tenir. Son dessin suffit : pas d'écriteau
        if (st) {
          const q = PRES + Math.sin(now * 2.6) * 3; low.circle(x, y, q).fill({ color: GOLD, alpha: .13 }).stroke({ color: 0xd99a1c, width: 4, alpha: .9 }); if (pr > 0) low.circle(x, y, PRES * pr / 100).fill({ color: GOLD, alpha: .34 }); }
        const moi = b.pl.find((p) => p.id === this.me), der = !!moi?.h.some((h) => !h[3] && Math.abs(h[0] - x) < 84 && h[1] < y + 2 && h[1] > y - 180); e.sp.alpha += ((der ? .5 : 1) - e.sp.alpha) * Math.min(1, dt * 8); // on voit toujours ses héros
        low.ellipse(x, y + 4, 86, 20).fill({ color: INK, alpha: .25 });
      }
      if (kind === 'stele' && !st) { const q = 105 + Math.sin(now * 2.6) * 3; low.circle(x, y, q).fill({ color: 0x7fb4d8, alpha: .16 }).stroke({ color: 0x4f86ad, width: 4, alpha: .9 }); } // en approchant, on les réveille
      if (kind === 'oeuf' && !st) { const q = 32 + Math.sin(now * 3) * 3; low.ellipse(x, y, q, q * .55).stroke({ color: GOLD, width: 3.5 }); }
      if (kind === 'cage' && Math.random() < dt * .35) this.pop(x, y - 104, ['Au secours !', 'Par ici !', 'C’est humide !', 'J’ai un avocat !'][Math.floor(Math.random() * 4)], 'pwK', 19, 1.6, 22);
    }
    for (const [id, kind, cx, cy, , pr] of b.c) { // ceux près desquels on doit rester : ils gonflent, comme un coffre
      const e = this.choseM.get(id); if (!e?.root.visible) continue; const v = this.gonfle.allure(id, kind, cx, cy, kind === 'roi' && pr < 0 ? 0 : pr / 100, dt, this.reduced); e.root.scale.set(v.g); e.root.rotation = v.r; e.root.position.y -= v.z;
    }
    for (const [id, e] of this.choseM) if (e.seen !== this.tick) { e.pv?.destroy(); e.root.destroy({ children: true }); this.choseM.delete(id); }
  }
  /** Les maisons deviennent transparentes quand on passe derrière ; le moulin tourne ; la nuit tombe */
  private maisonnee(b: Snap, dt: number, now: number): void {
    const moi = b.pl.find((p) => p.id === this.me), vide = new Set(b.c.filter((c) => c[1] === 'maison' && c[4] === 2).map((c) => Number(c[6]))), v = b.vil, nuit = !!v && v[0] === 1 && b.lieu?.[0] !== 'arene';
    for (const t of this.toits) { const der = !!moi?.h.some((h) => !h[3] && Math.abs(h[0] - t.x) < 88 && h[1] < t.y - 4 && h[1] > t.y - 210); t.s.alpha += ((der ? .42 : 1) - t.s.alpha) * Math.min(1, dt * 8); t.s.tint = vide.has(t.v) ? 0xb9b0a6 : 0xffffff; }
    if (this.ailes && !this.reduced) this.ailes.rotation = now * .5; this.branle = Math.max(0, this.branle - dt * .42); if (this.dj) { this.noir!.root.visible = false; return; }
    this.noir!.pas(nuit ? 1 : v && !v[0] && v[1] <= 15 && b.lieu?.[0] !== 'arene' ? (15 - v[1]) / 40 : 0, dt, this.cx, this.cy, Math.max(this.w, this.h) / this.zoom * this.large, now, vide, this.reduced, this.large);
  }
  private bruitV(e: Extract<Ev, { e: 'x' }>): boolean { if (e.k === 'dong') this.branle = 1; return this.map.village ? petitV(this.outils, e.k, e.x, e.y, e.p) : false; }
  /** Sainte-Méfiance : la cloche, les gens, les portes, les traces, le bâton */
  private bourg([id, kind, cx, cy, st, pr, nom]: Snap['c'][number], a: Snap, b: Snap, k: number, dt: number, low: Calque, high: Graphics, inV: (x: number, y: number, r: number) => boolean): void {
    const now = this.tick, m = this.choseM as never, u = pr / 100, moi = b.pl.find((p) => p.id === this.me), der = (l: number, h: number) => !!moi?.h.some((q) => !q[3] && Math.abs(q[0] - cx) < l && q[1] < cy - 2 && q[1] > cy - h);
    const mot = (e: Ent, t: string, y: number, al: number) => { if (!e.pv) { e.pv = new BitmapText({ text: '', style: { fontFamily: 'pwK', fontSize: 17 } }); e.pv.anchor.set(.5, 1); this.nums.addChild(e.pv); } { const d = tr(t); if (e.pv.text !== d) e.pv.text = d; } e.pv.position.set(e.x, y); e.pv.alpha = al; e.pv.visible = al > .02 && e.root.visible; };
    if (kind === 'cloche') {
      const S = 1, t = tx('c:cloche', () => A.border(A.poseBody('cloche'), 'neutre', .8), [-66, -146, 132, 170], 1.2), e = this.ent(m, id, t, 'cloche', S); e.root.visible = inV(cx, cy, 170); if (!e.root.visible) return; if (!e.extra.length) { const s = new Sprite(); this.bind(s, tx('c:bourdon', () => A.poseBody('bourdon'), [-34, -14, 68, 82], 1.2), S); s.position.y = -90; e.root.addChild(s); this.setExtra(e, [s]); }
      this.pose(e, cx, cy, 1, 0, dt, false, 0, 0, S, t); const am = Math.max(this.branle, u) * (this.reduced ? .15 : .62); e.extra[0].rotation = Math.sin(now * 8) * am; const cache = der(56, 140); e.sp.alpha += ((cache ? .5 : 1) - e.sp.alpha) * Math.min(1, dt * 8); e.extra[0].alpha = e.sp.alpha; low.ellipse(cx, cy + 6, 58, 17).fill({ color: INK, alpha: .24 });
      if (st < -1 || b.lieu) return; const pret = st >= 0, sait = !!b.vil && b.vil.slice(2, 5).every((x) => x >= 0), q = PRES_CLOCHE + Math.sin(now * (sait ? 5 : 2.4)) * (sait ? 5 : 3); low.circle(cx, cy, q).fill({ color: GOLD, alpha: pret ? sait ? .24 : .12 : .05 }).stroke({ color: pret ? 0xd99a1c : 0xb7a47a, width: sait ? 6 : 4, alpha: pret ? .9 : .5 }); if (u > 0) { low.circle(cx, cy, PRES_CLOCHE * u).fill({ color: GOLD, alpha: .36 }); cadran(high, cx, cy - 158, 18, u, 0xe39a1c); } return;
    }
    if (kind === 'gens') { // ils vont et viennent devant chez eux ; au procès, ils font cercle
      const i = Number(nom), o = a.c.find((c) => c[0] === id), saut = o ? Math.hypot(o[2] - cx, o[3] - cy) > 60 : true, x = o && !saut ? o[2] + (cx - o[2]) * k : cx, y = o && !saut ? o[3] + (cy - o[3]) * k : cy, t = tx(`c:gens${i}`, () => A.border(A.gensBody(i), 'neutre', .8), [-78, -142, 156, 156], 1.15), S = .6, e = this.ent(m, id, t, `gens${i}`, S), vx = o && !saut ? cx - o[2] : 0;
      e.root.visible = st !== 1 && inV(x, y, 100); if (e.pv) e.pv.visible = false; if (!e.root.visible) { e.x = x; e.y = y; return; } const f = st >= 2 && b.lieu?.[0] === 'arene' ? (b.lieu[1] > x ? 1 : -1) : Math.abs(vx) > .4 ? Math.sign(vx) : e.face || 1, saute = st === 3 && !this.reduced ? -Math.abs(Math.sin(now * 5 + i * 1.7)) * 9 : st === 2 ? 0 : Math.abs(vx) > .4 && this.bobbing && !this.reduced && (now * 1.1 + i * .37) % 1 > .5 ? -3 : 0;
      this.pose(e, x, y, f, saute, dt, false, 0, 0, S, t); low.ombre(x, y + 1, 21, 8, INK, .24); const d = Math.hypot(x - this.cx, y - this.cy);
      if (st === 2) { const mien = u > 0, q = PRES_GENS + Math.sin(now * 2.6 + i) * 2; low.circle(x, y, q).fill({ color: mien ? RED : GOLD, alpha: mien ? .2 : .12 }).stroke({ color: mien ? RED : 0xd99a1c, width: 3.5, alpha: .9 }); if (mien) { low.circle(x, y, PRES_GENS * u).fill({ color: RED, alpha: .3 }); cadran(high, x, y - 118, 15, u, RED); } }
      mot(e, GENS[i].nom, y - (st === 2 ? 84 : 86) + saute, st === 2 ? 1 : st === 3 ? 0 : Math.max(0, Math.min(1, (190 - d) / 50))); return;
    }
    if (kind === 'maison') { // 1 : l'Ombre gratte ; 2 : plus personne
      const p = st === 2 ? 'partie' : 'griffures', by = cy + 52, t = tx(`c:${p}`, () => A.poseBody(p), [-40, -76, 80, 84], 1.1), e = this.ent(m, id, t, p, .92); e.root.visible = inV(cx, by, 200); if (e.pv) e.pv.visible = false; if (!e.root.visible) return; this.pose(e, cx, by, 1, 0, dt, false, 0, 0, .92, t); e.root.zIndex = by + 1; const toit = this.toits.find((q) => q.v === Number(nom)); e.sp.alpha = toit?.s.alpha ?? 1;
      if (st === 1) { if (toit && !this.reduced) toit.s.x = cx + (Math.sin(now * 40) > .4 ? 1.6 : 0); const h = this.cy + (150 - this.h * this.fy) / this.zoom, al = by - 206 > h ? 1 : 0; if (al) barrePorte(high, cx, by - 178, u, now); mot(e, `Porte de ${GENS[Number(nom)].nom}`, by - 182, al); } else if (toit) toit.s.x = cx; return;
    }
    if (kind === 'trace') {
      const t = tx('c:trace', () => A.poseBody('trace'), [-40, -26, 80, 52], 1.3), e = this.ent(m, id, t, 'trace', 1.15); e.root.visible = inV(cx, cy, 110); if (!e.root.visible) return; this.pose(e, cx, cy, 1, 0, dt, false, 0, 0, 1.15, t); e.root.zIndex = cy - 40; if (!e.extra.length) { const s = new Sprite(); this.bind(s, tx('c:loupe', () => A.border(A.poseBody('loupe'), 'neutre', .6), [-30, -30, 62, 62], 1.2), .95); e.root.addChild(s); this.setExtra(e, [s]); }
      e.extra[0].position.set(Math.sin(now * (st ? 5 : 1.8)) * 13, -44 + Math.cos(now * (st ? 4 : 1.5)) * 5); const q = PRES_TRACE + Math.sin(now * 2.6) * 3; low.circle(cx, cy, q).fill({ color: GOLD, alpha: .14 }).stroke({ color: 0xd99a1c, width: 4, alpha: .9 }); if (u > 0) { low.circle(cx, cy, PRES_TRACE * u).fill({ color: GOLD, alpha: .34 }); cadran(high, cx, cy - 92, 15, u, 0xe39a1c); } return;
    }
    const t = tx('c:baton', () => A.border(A.poseBody('baton'), 'neutre', .7), [-40, -40, 80, 62], 1.2), e = this.ent(m, id, t, 'baton', 1.05); e.root.visible = inV(cx, cy, 80) && !b.m.some((q) => q[1] === 'garou' && q[5] & F.chute); if (!e.root.visible) return; this.pose(e, cx, cy, 1, -5 - Math.abs(Math.sin(now * 4)) * 6, dt, false, 0, 0, 1.05, t); low.ellipse(cx, cy + 2, 26 + Math.sin(now * 6) * 4, 11).stroke({ color: GOLD, width: 4 });
  }
  /** Le Bois Éteint : les grandes lanternes, les torches à ramasser, les bougies de l'arène */
  private veilleuse([id, kind, cx, cy, st, pr]: Snap['c'][number], b: Snap, dt: number, low: Graphics, high: Graphics, inV: (x: number, y: number, r: number) => boolean): void {
    const now = this.tick, m = this.choseM as never, u = pr / 100, moi = b.pl.find((p) => p.id === this.me), feu = (b.bois?.t[this.moiPi] ?? 0) > 0, L = kind === 'lanterne', n = `${kind}${kind === 'torche' ? '' : st === 2 ? 1 : 0}`, S = L ? 1.16 : kind === 'bougie' ? 1.02 : .72;
    const t = tx(`c:${n}`, () => A.border(A.boisBody(n), 'neutre', .8), L ? A.CADRE_LANT : kind === 'bougie' ? A.CADRE_BOUG : A.CADRE_TORCHE, 1.3), e = this.ent(m, id, t, n, S); e.root.visible = inV(cx, cy, L ? 240 : 170); if (!e.root.visible) return;
    this.pose(e, cx, cy, 1, 0, dt, false, 0, 0, S, t); low.ellipse(cx, cy + 3, L ? 46 : kind === 'bougie' ? 44 : 16, L ? 15 : kind === 'bougie' ? 15 : 7).fill({ color: INK, alpha: .24 }); if (!this.reduced && t.ready && (kind === 'torche' || st === 2)) e.sp.scale.y *= 1 + Math.sin(now * 8 + id) * .012;
    const der = !!moi?.h.some((h) => !h[3] && Math.abs(h[0] - cx) < 44 && h[1] < cy - 2 && h[1] > cy - 150); if (kind !== 'torche') e.sp.alpha += ((der ? .5 : 1) - e.sp.alpha) * Math.min(1, dt * 8);
    if (L) { rondLant(low, high, cx, cy, st, b.lieu ? 0 : u, feu, now, this.reduced); if (st !== 2 && !b.lieu) this.ombres?.reflet(id, 'source', cx, cy - 70, this.reduced); if (st === 3 && !feu) { const s = Math.sin(now * 6) * 3; high.roundRect(cx - 17, cy - 238 + s, 34, 42, 9).fill(CREAM).stroke({ color: INK, width: 3.4 }); high.moveTo(cx - 2, cy - 203 + s).lineTo(cx + 1, cy - 217 + s).stroke({ color: 0x8a5230, width: 6, cap: 'round' }); high.moveTo(cx - 7, cy - 217 + s).quadraticCurveTo(cx - 9, cy - 226 + s, cx + 1, cy - 234 + s).quadraticCurveTo(cx + 10, cy - 225 + s, cx + 8, cy - 217 + s).closePath().fill(0xff9a2c).stroke({ color: INK, width: 2 }); } }
    else if (kind === 'bougie') rondBoug(low, high, PRES_BOUG, cx, cy, st, u, now, this.reduced); else { const q = 34 + Math.sin(now * 3 + id) * 2.5; low.ellipse(cx, cy, q, q * .55).stroke({ color: 0xff9a2c, width: 3.5, alpha: .95 }); }
  }
  private bruitN(e: Extract<Ev, { e: 'x' }>): boolean { return !!this.ombres && petitN(this.outils, e.k, e.x, e.y, e.p); }
  /** La montagne du Dragon : l'éboulement d'or, les braseros, le dentier de Papy, et les anciens venus aider */
  private butin([id, kind, cx, cy, st, pr, nom]: Snap['c'][number], a: Snap, b: Snap, k: number, dt: number, low: Graphics, high: Graphics, off: { x: number; y: number }, inV: (x: number, y: number, r: number) => boolean): void {
    const now = this.tick, c = choseS(kind, st, nom), par = kind === 'dentier' && st ? b.pl[st - 1] : null, o = par ? a.pl[st - 1] ?? par : null, m = par?.id === this.me ? off : { x: 0, y: 0 }, x = par ? o!.x + (par.x - o!.x) * k + m.x : cx, y = par ? o!.y + (par.y - o!.y) * k + m.y : cy, e = this.ent(this.choseM as never, id, c.t, c.k, c.z); e.root.visible = inV(x, y, c.r); if (!e.root.visible) return;
    const saut = kind === 'dentier' ? (this.reduced ? 0 : -Math.abs(Math.sin(now * 9)) * 12) - (par ? 104 : 6) : kind === 'ancien' && !this.reduced ? -Math.abs(Math.sin(now * 5)) * 7 : 0; this.pose(e, x, y, kind === 'ancien' && st ? -1 : 1, saut, dt, false, 0, 0, c.z, c.t); if (par) e.root.zIndex = y + 30; if (kind === 'amas' && st > 3 && !this.reduced) e.sp.x += Math.sin(now * 40) * 2.4; if (kind === 'dentier' && c.t.ready && !this.reduced) e.sp.scale.y *= .82 + Math.abs(Math.sin(now * 13)) * .2; if (kind === 'brasero' && st === 2 && c.t.ready && !this.reduced) e.sp.scale.y *= 1 + Math.sin(now * 9 + id) * .014;
    if (kind === 'amas' || kind === 'brasero') { const der = !!b.pl.find((p) => p.id === this.me)?.h.some((h) => !h[3] && Math.abs(h[0] - x) < (kind === 'amas' ? 100 : 44) && h[1] < y - 4 && h[1] > y - 130); e.sp.alpha += ((der ? .5 : 1) - e.sp.alpha) * Math.min(1, dt * 8); } if (!par) solChose(low, high, kind, x, y, st, pr / 100, now, this.reduced);
  }
  /** Le Grand Déménagement : elle, les salades, les panneaux, les malles */
  private convoi([id, kind, cx, cy, st, pr, nom]: Snap['c'][number], a: Snap, b: Snap, k: number, dt: number, low: Graphics, high: Graphics, inV: (x: number, y: number, r: number) => boolean): void {
    const now = this.tick, m = this.choseM as never, u = pr / 100, calme = this.reduced;
    if (kind === 'coquille') { // elle glisse d'un instantané à l'autre, la taverne sur le dos
      const D = this.dame, o = a.c.find((c) => c[0] === id), saut = !o || Math.hypot(o[2] - cx, o[3] - cy) > 60, x = saut ? cx : o[2] + (cx - o[2]) * k, y = saut ? cy : o[3] + (cy - o[3]) * k, S = .84, va = st === 1; D.miam = Math.max(0, D.miam - dt); D.pouet = Math.max(0, D.pouet - dt);
      const p: PoseC = st === 2 ? 'fond' : D.pouet > 0 ? 'klaxon' : D.miam > 0 ? 'mange' : st === 4 ? 'tiree' : st === 3 ? 'choix' : st === 0 ? 'faim' : 'marche', t = tx(`c:dame:${p}`, () => A.border(A.dameBody(p), 'neutre', .7), CADRE_DAME, 1.5), e = this.ent(m, id, t, `dame:${p}`, S), f = nom === 'g' ? -1 : 1; D.x = x; D.y = y; D.e = e;
      if (st !== 2) abriD(low, x, y, ABRI_C, now, b.lieu ? .7 : 1, calme); e.root.visible = inV(x, y, 270); if (!e.root.visible) { if (D.s) D.s.visible = false; return; } this.pose(e, x, y, f, 0, dt, false, 0, 0, S, t);
      if (!calme && t.ready) { const q = va ? Math.sin(now * 3.4) * .022 : st === 2 ? Math.sin(now * 30) * .004 : Math.sin(now * 1.7) * .008, d = st === 4 ? Math.sin(now * 38) * 1.8 : 0; e.sp.scale.x *= 1 + q; e.sp.scale.y *= 1 - q; e.sp.x += d; }
      const moi = b.pl.find((q) => q.id === this.me), der = !!moi?.h.some((q) => !q[3] && Math.abs(q[0] - x) < 104 && q[1] < y - 2 && q[1] > y - 232); e.sp.alpha += ((der ? .45 : 1) - e.sp.alpha) * Math.min(1, dt * 8); low.ellipse(x, y + 3, 112, 24).fill({ color: INK, alpha: .24 }); if (va && !calme && Math.random() < dt * 3) this.bit('gemme', x - f * 96, y + 2, 0xd4e6a0, .3, .9, 0, 0);
      for (const q of b.m) if (q[5] & F.chaine) { const z = a.m.find((w) => w[0] === q[0]) ?? q; chaine(high, z[2] + (q[2] - z[2]) * k, z[3] + (q[3] - z[3]) * k - 26, x + (q[2] > x ? 38 : -62), y - 42, now, calme); }
      if (st === 4 || (u < .5 && st !== 2)) barrePorte(high, x, y - 252, u, now);
      if (D.s) D.s.visible = false; if (st === 0 && !D.miam) { // elle pense à une salade
        if (!D.s) { D.s = new Sprite(); this.bind(D.s, tx('c:salade0', () => A.border(A.routeBody('salade0'), 'neutre', .8), [-44, -50, 88, 68], 1.3), .86); this.texts.addChild(D.s); } const X = x + 150 * f, Y = y - 208 - (calme ? 0 : Math.abs(Math.sin(now * 3.4)) * 9); D.s.visible = true; D.s.position.set(X, Y + 9);
        for (const [q, w, r] of [[-34, 40, 8], [-47, 58, 5]]) high.circle(X + q * f, Y + w, r).fill(CREAM).stroke({ color: INK, width: 3 }); high.circle(X, Y, 37).fill(CREAM).stroke({ color: INK, width: 3.5 }); }
      return;
    }
    if (kind === 'salade') {
      const t = tx(`c:salade${nom}`, () => A.border(A.routeBody(`salade${nom}`), 'neutre', .8), [-44, -50, 88, 68], 1.3), e = this.ent(m, id, t, `salade${nom}`, .9); e.root.visible = inV(cx, cy, 80); if (!e.root.visible) return; e.ph += dt; const n = Math.min(1, e.ph > 1 ? (e.ph - 1) * 3 : e.ph * 3); this.pose(e, cx, cy, 1, 0, dt, false, 0, 0, .9 * (.3 + .7 * n), t); if (!calme) e.sp.rotation = Math.sin(now * 2.2 + id) * .07;
      const q = 36 + Math.sin(now * 3 + id) * 2.5; low.ellipse(cx, cy, q, q * .55).fill({ color: 0x8fd05a, alpha: .24 }).stroke({ color: 0x5c9a3a, width: 3.5, alpha: .95 }); return;
    }
    if (kind === 'panneau') { // on va se placer à côté
      const c = st ? RED : 0x5c9a3a, S = 1.15, t = tx(`c:panneau${st}`, () => A.border(A.routeBody(`panneau${st}`), 'neutre', .8), [-56, -112, 116, 128], 1.3), e = this.ent(m, id, t, `panneau${st}`, S); e.root.visible = inV(cx, cy, 160); if (e.pv) e.pv.visible = e.root.visible; if (!e.root.visible) return; this.pose(e, cx, cy, 1, 0, dt, false, 0, 0, S, t); low.ellipse(cx, cy + 3, 26, 9).fill({ color: INK, alpha: .24 });
      const q = PRES_PANNEAU + Math.sin(now * 2.8) * 3; low.circle(cx, cy, q).fill({ color: c, alpha: .16 }).stroke({ color: c, width: 4.5, alpha: .95 }); if (u > 0) { low.circle(cx, cy, PRES_PANNEAU * u).fill({ color: c, alpha: .34 }); cadran(high, cx, cy - 168, 17, u, c); }
      if (!e.pv) { e.pv = new BitmapText({ text: tr(st ? 'Coffres, et ennuis' : 'Route tranquille'), style: { fontFamily: st ? 'pwR' : 'pwG', fontSize: 21 } }); e.pv.anchor.set(.5, 1); this.nums.addChild(e.pv); } e.pv.position.set(cx, cy - 116); return;
    }
    const t = tx(`c:malle${st}`, () => A.border(A.routeBody(`malle${st}`), 'neutre', .8), [-50, -70, 100, 86], 1.3), e = this.ent(m, id, t, `malle${st}`, 1.05); e.root.visible = !st && inV(cx, cy, 90); /* vidée, elle s'en va */ if (!e.root.visible) return; this.pose(e, cx, cy, 1, st ? 0 : -Math.max(0, Math.sin(now * 5 + id)) * 2, dt, false, 0, 0, 1.05, t); low.ellipse(cx, cy + 2, 40, 12).fill({ color: INK, alpha: .24 }); if (!st) { const q = 50 + Math.sin(now * 2.4) * 3; low.ellipse(cx, cy, q, q * .55).stroke({ color: 0xd99a1c, width: 3.5, alpha: .9 }); }
  }
  /** Les salades portées, au-dessus de l'équipe qui les porte */
  private portees(a: Snap, b: Snap, k: number, dt: number, off: { x: number; y: number }, inV: (x: number, y: number, r: number) => boolean): void {
    const moi = b.pl.find((p) => p.id === this.me)?.h.filter((h) => !h[3]) ?? []; for (const t of this.hauts) if (t.s.visible) { const der = moi.some((h) => Math.abs(h[0] - t.x) < 36 && h[1] < t.y + 2 && h[1] > t.y - t.h - 6); t.s.alpha += ((der ? .38 : 1) - t.s.alpha) * Math.min(1, dt * 8); }
    if (!b.conv || b.lieu) return; b.conv.n.forEach((n, i) => { const p = b.pl[i], o = a.pl[i] ?? p; if (!p || !p.h.some((h) => !h[3])) return; const mine = p.id === this.me, x = o.x + (p.x - o.x) * k + (mine ? off.x : 0), y = o.y + (p.y - o.y) * k + (mine ? off.y : 0);
      for (let j = 0; j < n; j++) { const t = tx(`c:salade${j}`, () => A.border(A.routeBody(`salade${j}`), 'neutre', .8), [-44, -50, 88, 68], 1.3), e = this.ent(this.choseM as never, -(i * 4 + j + 1), t, `portee${j}`, .52); e.root.visible = inV(x, y, 80); this.pose(e, x + (j - (n - 1) / 2) * 34, y + 46, 1, -150 - (this.reduced ? 0 : Math.abs(Math.sin(this.tick * 5 + j * .7)) * 6), dt, false, 0, 0, .52, t); } });
  }
  /** Les Archives : le catalogue au milieu, et le point d'encre de l'Auteur */
  private lutrin([id, kind, cx, cy, st, pr]: Snap['c'][number], b: Snap, dt: number, low: Calque, high: Graphics, inV: (x: number, y: number, r: number) => boolean): void {
    const now = this.tick, m = this.choseM as never, u = pr / 100, moi = b.pl.find((p) => p.id === this.me);
    if (kind === 'point') { const t = tx('c:point', () => A.pointBody(), [-56, -30, 112, 56], 1.3), e = this.ent(m, id, t, 'point', 1.05); e.root.visible = inV(cx, cy, 120); if (!e.root.visible) return; this.pose(e, cx, cy, 1, 0, dt, false, 0, 0, 1.05, t); e.root.zIndex = cy - 70; e.sp.alpha = st < 3 && !this.reduced ? .6 + Math.sin(now * 14) * .35 : 1; rondPoint(low, high, cx, cy, u, st / 10, now, this.reduced); return; }
    const n = Math.max(0, Math.min(4, st > 5 ? b.arch?.c.filter((c) => c[0] === 4).length ?? 4 : st - 1)), va = st === 6 && b.lieu?.[0] === 'arene', t = tx(`c:cat${n}${st ? 'o' : ''}`, () => A.border(A.catalogueBody(n, st > 0), 'neutre', .7), A.CADRE_CAT, 1.4), e = this.ent(m, id, t, `cat${n}${st}`, 1.12); e.root.visible = !va && inV(cx, cy, 170); if (!e.root.visible) return; this.pose(e, cx, cy, 1, 0, dt, false, 0, 0, 1.12, t);
    const der = !!moi?.h.some((h) => !h[3] && Math.abs(h[0] - cx) < 66 && h[1] < cy - 2 && h[1] > cy - 128); e.sp.alpha += ((der ? .5 : 1) - e.sp.alpha) * Math.min(1, dt * 8); low.ombre(cx, cy + 3, 64, 15, INK, .28); if (b.lieu) return;
    if (st === 7) { const q = 206 + Math.sin(now * 2) * 3; low.circle(cx, cy, q).fill({ color: LEAF, alpha: .15 }).stroke({ color: 0x5c9a3a, width: 4, alpha: .7 }); return; } if (st > 4) return;
    const i = b.pl.findIndex((p) => p.id === this.me); rondCat(low, high, cx, cy, u, !st || !!b.arch?.c.some((c) => c[0] === 2 && c[2] === i), now, this.reduced);
  }
  /** Les quatre livres : au-dessus de leur étagère, de l'équipe qui les porte, ou tombés par terre */
  private chapitres(a: Snap, b: Snap, k: number, dt: number, low: Calque, off: { x: number; y: number }, inV: (x: number, y: number, r: number) => boolean): void {
    if (b.lieu) return; b.arch!.c.forEach(([st, , par, X, Y], i) => {
      if (st > 3) return; const et = st === 1, p = st === 2 ? b.pl[par] : null, o = p ? a.pl[par] ?? p : null, mine = p?.id === this.me, x = p ? o!.x + (p.x - o!.x) * k + (mine ? off.x : 0) : X, y = p ? o!.y + (p.y - o!.y) * k + (mine ? off.y : 0) + 46 : Y, S = .92, t = tx(`c:chap${i}`, () => A.border(A.chapitreBody(i), 'neutre', .6), [-34, -46, 68, 78], 1.5), e = this.ent(this.choseM as never, -(i + 1), t, `chap${i}`, S), v = this.reduced ? 0 : Math.sin(this.tick * 3.4 + i);
      e.root.visible = inV(x, y, 150); if (!e.root.visible) return; this.pose(e, x, y, 1, et ? -138 + v * 7 : p ? -204 + v * 5 : -30 - Math.abs(v) * 7, dt, false, 0, 0, S, t); if (!this.reduced) e.sp.rotation = v * .09; if (et) e.root.zIndex = y + 2; if (p || et) return;
      low.ombre(x, y + 2, 22, 8, INK, .26); const q = 50 + v * 3; low.circle(x, y, q).fill({ color: GOLD, alpha: .2 }).stroke({ color: 0xd99a1c, width: 4.5, alpha: .95 });
    });
  }
  private bruitB(e: Extract<Ev, { e: 'x' }>): boolean { return !!this.map.arch && petitB(this.outils, e.k, e.x, e.y, e.p); }
  /** Une charrette traverse la voie d'un bout à l'autre, sans regarder */
  private charrette(x: number, y: number, p: number): void {
    const v = p >= 10000, l = p % 10000, d = .52; this.shake = Math.max(this.shake, .6); const s = new Sprite(); this.bind(s, tx('c:charrette', () => A.border(A.routeBody('charrette'), 'ennemi', .8), [-70, -112, 140, 124], 1.4), 1.25); s.position.set(x, y); this.shots.addChild(s); this.bits.push({ s, t: 0, d, vx: v ? 0 : l / d, vy: v ? l / d : 0, g: 0, r: 0, plein: true });
    this.fx.push({ t: 0, d: d + .35, low: true, f: (g, q) => { const e = Math.min(1, q * (d + .35) / d); for (let i = 0; i < 12; i++) { const w = i / 12; if (w > e) break; const age = (e - w) * .7 + Math.max(0, q - d / (d + .35)), al = Math.max(0, .5 - age * .55); if (al > 0) g.circle(x + (v ? (i % 2 ? 26 : -26) : l * w), y + (v ? l * w : i % 2 ? 14 : -10), 13 + age * 26).fill({ color: 0xc9b48c, alpha: al }); } } });
  }
  private bruitD(e: Extract<Ev, { e: 'x' }>): boolean { if (!this.map.route) return false; if (e.k === 'charrette') { this.charrette(e.x, e.y, e.p); return true; } if (e.k === 'miam') this.dame.miam = 1.1; else if (e.k === 'klaxon') this.dame.pouet = 1.5; return petitD(this.outils, e.k, e.x, e.y, e.p); }
  private ent(m: Map<never, Ent>, id: string | number, t: Tx, key: string, k: number): Ent {
    let e = m.get(id as never);
    if (!e) { const root = new Container(), sp = new Sprite(); root.addChild(sp); this.ents.addChild(root); e = { root, sp, key: '', ph: Math.random(), sw: 1, sx: 0, sy: 0, x: 0, y: 0, seen: 0, face: 1, extra: [] }; m.set(id as never, e); }
    if (e.key !== key) { e.key = key; this.bind(e.sp, t, k); } e.seen = this.tick; return e;
  }
  private pose(e: Ent, x: number, y: number, face: number, hop: number, dt: number, sw: boolean, ax: number, ay: number, k: number, t: Tx): void {
    if (sw && e.sw >= 1) { e.sw = 0; e.sx = ax; e.sy = ay; } e.sw = Math.min(1, e.sw + dt * 5); const l = Math.sin(e.sw * Math.PI) * 13;
    e.x = x; e.y = y; e.face = face; e.root.position.set(x, y); e.root.zIndex = y; e.sp.position.set(e.sx * l, e.sy * l * .8 + hop); if (t.ready) e.sp.scale.set(k / t.res * face, k / t.res);
  }
  private drawMobs(a: Snap, b: Snap, k: number, dt: number, step: (p: number, f: boolean) => number, low: Calque, bars: Calque, inV: (x: number, y: number, r: number) => boolean): void {
    const o = new Map(a.m.map((q) => [q[0], q])), moi = b.pl.find((p) => p.id === this.me);
    for (const q of b.m) {
      if (q[1] === 'b_tour' || q[1] === 'b_chateau') continue; const [id, kind, , , hp, fl] = q, mk = kind as MobId, rg = this.mursB ? rangM(fl) : 1, d = MOBS[mk], p = o.get(id), x = p ? p[2] + (q[2] - p[2]) * k : q[2], y = p ? p[3] + (q[3] - p[3]) * k : q[3], el = !!(fl & F.elite);
      const honteux = mk === 'timide' && !el && !(fl & F.canard) && !!this.ombres?.root.visible; // on ne le voit qu'en pleine lumière, et là, il est tout rouge
      const S = fl & F.canard ? .5 : d.taille * (el ? 1.4 : 1) * (fl & F.petit ? .68 : 1), calme = !!(fl & F.calme), pieux = calme && (mk === 'pelerin' || mk === 'tresorier'), roi = mk === 'lichen' ? fl & F.assis ? 'assis' : fl & F.tourne ? 'toupie' : fl & F.chute ? 'chute' : '' : '', mache = mk === 'garou' && !!(fl & F.chute), leve = mk === 'barriere' && !!(fl & F.chute), sec = (mk === 'auteur' || mk === 'eteignoir') && !!(fl & F.chute), P = mk !== 'papy' ? '' : fl & F.chute ? 'papychute' : fl & F.glisse ? 'papyvol' : b.som?.b ? 'papysans' : 'papy', tombe = !!(fl & F.chute) && !mache && !leve && !sec && !P, gros = mk === 'pilone' || mk === 'ombre', nu = mk === 'balourd' && !!b.re?.b && !(fl & F.casq), t = P ? papyTx(P as 'papy') : nu ? tx('m:balourdnu', () => A.border(A.balourdSansCasque(), 'ennemi', .6), CADRE_M.balourd, 2) : sec && mk === 'eteignoir' ? tx('m:eteignoirebloui', () => A.border(A.eteignoirEbloui(), 'ennemi', .6), CADRE_BO.eteignoirebloui, 2) : sec ? tx('m:auteurasec', () => A.border(A.auteurASec(), 'ennemi', .6), CADRE_B.auteurasec, 2) : leve ? tx('m:barrierelevee', () => A.border(A.barriereLevee(), 'ennemi', .6), A.CADRE.barriere!, 2) : mache ? tx('m:garoucroque', () => A.border(A.garouCroque(), 'ennemi', .6), A.CADRE.garou!, 2) : roi ? tx(`m:roi:${roi}`, () => A.border(A.roiBody(roi), 'ennemi', .6), roi === 'toupie' ? CADRE_TOUPIE : A.CADRE.lichen!, 2) : tombe ? tx(`m:maitrechute:${this.tenue}`, () => A.border(A.maitreChute(this.tenue), 'ennemi', .6), A.cadreMaitre(this.tenue || '0000000'), 2) : fl & F.canard ? tx('m:canard', () => A.border(A.autreBody('canard'), 'neutre'), BOX) : mk === 'fantome' ? this.fantomeTx(HERO_IDS[q[8] ?? 0]) : honteux ? tx('m:timiderouge', () => A.border(A.timideRouge(), 'ennemi', 1), A.CADRE.timide!, 1) : this.mobTx(mk, el, pieux || rg < 0 ? 'neutre' : LISERE_B[rg]), e = this.ent(this.mobs as never, id, t, `${kind}${el}${pieux}${tombe}${mache || leve || sec || nu || honteux}${P}${roi}${fl & F.canard ? 'coin' : ''}`, S), born = !!(fl & F.born), vis = inV(x, y, 160); e.root.visible = vis; if (this.ombres?.root.visible && !this.ombres.voit(x, y, mk)) { const G = !!d.boss; if (vis) this.ombres.yeux(id, mk, x, y - (AILES.has(mk) ? 20 : 0), S, !!(fl & F.gauche), G, mk === 'timide' && !!(fl & F.arme)); if (!G) { e.root.visible = false; e.x = x; e.y = y; continue; } } // dans le noir, on ne voit que ses yeux
      if (mk === 'maitre') e.haut = 26; else if (mk === 'lichen') e.haut = roi === 'chute' ? 176 : 202; else if (mk === 'garou') e.haut = 172; else if (mk === 'barriere') e.haut = 186; else if (mk === 'auteur') e.haut = 158; else if (P) e.haut = P === 'papychute' ? 170 : 268; if (!vis) continue;
      if (fl & F.vite && p && !this.reduced) { const dx = q[2] - p[2], dy = q[3] - p[3], l = Math.hypot(dx, dy); if (l > .6) { const c = dx / l, n = dy / l; for (const o of [-9, 0, 9]) low.moveTo(x - c * 16 - n * o, y - 8 - n * 16 + c * o).lineTo(x - c * (40 + (o ? 0 : 14)) - n * o, y - 8 - n * (40 + (o ? 0 : 14)) + c * o); low.stroke({ color: 0xc5341f, width: 3.4, alpha: .55, cap: 'round' }); } } // la meute du Maître : on voit qu'elle court
      const jump = SAUTE.includes(mk) && !(fl & F.stun) ? -Math.abs(Math.sin((this.tick * 1.15 + e.ph) * Math.PI)) * 9 * S * 1.6 : mk === 'fantome' ? -9 - Math.sin(this.tick * 3 + e.ph * 6) * 5 : AILES.has(mk) ? -20 - Math.sin(this.tick * 9 + e.ph * 6) * 5 : P === 'papyvol' ? -74 - (this.reduced ? 0 : Math.sin(this.tick * 8) * 9) : P === 'papychute' ? 0 : mache || leve || sec || mk === 'ombre' ? 0 : mk === 'percepteur' && fl & F.chaine ? (this.reduced ? 0 : Math.sin(this.tick * 26 + e.ph * 6) * 1.4) : fl & F.glisse ? -9 : mk === 'wagonnet' ? Math.sin(this.tick * 22 + e.ph * 6) * 1.2 : step(e.ph, mk === 'poule' || mk === 'loup' || mk === 'louveteau' || !!(fl & F.cherche));
      if (fl & F.dort && Math.random() < dt * .5) this.pop(x + 14, y - 108 * S, 'z z z', 'pwK', 15, 1.5, 26);
      if (mk === 'manchot') { const c = fl & F.glisse ? (fl & F.gauche ? -1.25 : 1.25) : 0; e.sp.rotation += (c - e.sp.rotation) * Math.min(1, dt * 14); } else if (mk === 'tete') e.sp.rotation = this.reduced ? 0 : Math.sin(this.tick * 9 + e.ph * 6) * .5;
      let Tm = t; if (BOSS_P[mk] && !(fl & F.canard) && !roi && !mache && !leve && !sec && !tombe && (!P || P === 'papy' || P === 'papysans')) {
        const arme = !!(fl & F.arme), C = this.frappe(e, dt, q[6] !== 0 || q[7] !== 0 || (!!e.arme && !arme), .3), va = !(fl & (F.stun | F.dort | F.arme)) && !!p && Math.hypot(q[2] - p[2], q[3] - p[3]) > .4 && step(e.ph, false) !== 0, sorte = nu ? 'nu' : P, cb: A.Camp = pieux || rg < 0 ? 'neutre' : LISERE_B[rg]; e.arme = arme;
        Tm = this.anime(e, t, `${kind}${el}${sorte}${cb}${mk === 'maitre' ? this.tenue : ''}`, C ? 'coup' : va ? 'marche' : null, (z) => this.bossTx(mk, z, cb, el, sorte));
      }
      this.pose(e, x, y, roi === 'assis' ? 1 : roi === 'toupie' && !this.reduced ? Math.sin(this.tick * 17) > 0 ? 1 : -1 : fl & F.gauche && mk !== 'nain' ? -1 : 1, roi && roi !== 'toupie' ? 0 : fl & (F.stun | F.dort) || !d.vitesse ? 0 : fl & F.arme && P !== 'papyvol' ? Math.sin(this.tick * 50) * 1.6 : jump, dt, q[6] !== 0 || q[7] !== 0, q[6], q[7], S, Tm);
      if (fl & F.air || (e.vol ?? 0) > .5) { const la = !!(fl & F.air); e.vol = Math.max(0, (e.vol ?? 0) + ((la ? 74 : 0) - (e.vol ?? 0)) * Math.min(1, dt * (la ? 4 : 18))); e.sp.position.y -= e.vol; e.sp.rotation = la && !this.reduced ? Math.sin(this.tick * 5 + e.ph * 6) * .5 : 0; } // soulevé par la soucoupe
      if (this.rayons && (mk === 'avion' || mk === 'pigeon' || mk === 'corbeau')) e.root.zIndex = y + 60; // il vole au-dessus des étagères
      // un gros devant l'équipe devient transparent : on voit toujours ses héros
      if (fl & F.cherche && !this.reduced && Math.random() < dt * 9) this.bit('gemme', x, y, 0xe8d3a0, .4, .4, (Math.random() - .5) * 60, -30, 60);
      const cache = (d.boss || mk === 'dragonne' || gros) && !!moi?.h.some((h) => !h[3] && Math.abs(h[0] - x) < (mk === 'pilone' ? 54 : 78) * S && h[1] < y - 4 && h[1] > y - (mk === 'pilone' ? 235 : 175) * S);
      e.sp.alpha += ((born ? .25 : calme && !pieux ? .72 : cache ? .55 : mk === 'fantome' ? .86 : 1) - e.sp.alpha) * Math.min(1, dt * (born ? 30 : 7)); e.sp.tint = fl & F.hit ? 0xffb0a0 : fl & F.stun && !tombe && !mache && !leve && !sec && P !== 'papychute' ? 0x9fd0f2 : fl & F.vuln && !(fl & F.fier) ? 0xd9b0f0 : fl & F.slow ? 0xc4dcea : calme && !pieux ? 0xb9a9b4 : 0xffffff;
      low.ombre(x, y + 1, d.r * (el ? 1.3 : 1) * 1.15, d.r * (el ? 1.3 : 1) * .42, rg < 0 ? 0xf2a03a : !rg ? 0x2f6fd6 : rg > 1 ? CAMP_B[2] : this.mursB ? RED : INK, born ? .1 : this.mursB ? .5 : .26);
      if (fl & (F.prot | F.casq | F.vole)) marqueSalle(low, bars, q, x, y, S, this.tick);
      if (fl & F.stun) for (let i = 0; i < 3; i++) { const g = this.tick * 4 + i * 2.1; bars.star(x + Math.cos(g) * 14 * S * 2, y - 96 * S + Math.sin(g) * 4, 5, 4.5).fill(GOLD).stroke({ color: INK, width: 1.2 }); }
      if (fl & F.fier) { // le lion : des étoiles quand il pose, un cercle doré quand il est en forme
        if (fl & F.vuln) { e.sp.scale.x *= 1.1; e.sp.scale.y *= 1.1; for (let i = 0; i < 3; i++) { const g = this.tick * 2.2 + i * 2.1, u = 6 + Math.sin(this.tick * 7 + i) * 2; bars.star(x + Math.cos(g) * 40, y - 58 + Math.sin(g * 1.3) * 34, 4, u, u * .35).fill(GOLD).stroke({ color: INK, width: 1.2 }); } }
        else low.ellipse(x, y + 1, 34, 14).stroke({ color: GOLD, width: 4, alpha: .6 + Math.sin(this.tick * 12) * .3 });
      }
      if (fl & (F.duel | F.retard | F.peur)) etatMonstre(low, bars, x, y, d.r * (el ? 1.3 : 1), 92 * S, fl, this.tick);
      if (fl & F.perdu) perduO(bars, x, y - (AILES.has(mk) ? 20 : 0), 92 * S, this.tick); if (fl & F.grince) monstreC(bars, x, y, 92 * S, fl, this.tick); if (fl & F.canard && !this.reduced && Math.random() < dt * .35) this.pop(x, y - 52, 'Coin ?', 'pwK', 15, .9, 16);
      if (mk === 'pouledor' && Math.random() < dt * 7 && !this.reduced) this.bit('piece', x, y - 20, 0xffffff, .3, .5, (Math.random() - .5) * 80, -60 - Math.random() * 50, 260);
      if ((hp < 100 || gros) && !d.boss && !calme) { const w = gros ? 84 : d.semi ? 54 : el ? 38 : 26; bars.barre(x, y + 5, w, 5.5, hp / 100, rg < 0 ? 0xf2a03a : VIE_B[rg]); }
    }
    for (const [id, e] of this.mobs) if (e.seen !== this.tick) { e.root.destroy({ children: true }); this.mobs.delete(id); }
  }
  private drawParties(a: Snap, b: Snap, k: number, t: number, dt: number, step: (p: number, f: boolean) => number, low: Calque, bars: Calque, high: Graphics, off: { x: number; y: number }): void {
    b.pl.forEach((p, pi) => {
      const o = a.pl[pi], mine = p.id === this.me, camp = this.camp(p.id), col = mine ? A.FORMES.moi : camp === 'ennemi' ? RED : camp === 'tiers' ? CAMP_B[2] : teinte(couleurDe(b.pl, p.id)), moving = Math.hypot(p.x - (o?.x ?? p.x), p.y - (o?.y ?? p.y)) > .8;
      p.h.forEach((h, i) => {
        const q = o?.h[i] ?? h, dash = h[4] & HF.dash, x = q[0] + (h[0] - q[0]) * k + (mine ? off.x : 0), y = q[1] + (h[1] - q[1]) * k + (mine ? off.y : 0), id = `${p.id}/${i}`;
        if (h[3] > 0) { // tombe avec le temps restant
          const T = this.decoTx('tombe'), e = this.ent(this.heroes as never, id, T, 'tombe', .56); e.sp.tint = this.mursB ? TOMBE_B[p.en ?? 0] : 0xffffff; /* la pierre prend la couleur de l'équipe */ e.sp.alpha = 1; this.pose(e, x, y, 1, 0, dt, false, 0, 0, .56, T); this.setExtra(e, []); if (e.pv) e.pv.visible = false; return;
        }
        if (p.sc?.includes(i)) { const T = this.heroTx(p.ids[i], p.v[i], camp), e = this.ent(this.heroes as never, id, T, `${p.ids[i]}|${p.v[i]}`, HS); this.pose(e, x, y, 1, 0, dt, false, 0, 0, HS, T); e.sp.alpha = 0; this.setExtra(e, []); if (e.pv) e.pv.visible = false; return; } // il joue dans une attaque en duo : c'est elle qui le dessine
        const ours = !!(h[4] & HF.ours), nu = p.ids[i] === 'mouton' && !!(h[4] & HF.masque), vis = p.v[i] + (nu ? ',nu:1' : ''), ult = vis.includes('ult:'), taille = (ours ? HS * 1.22 : HS) * (ult ? 1.14 : 1) * (p.ids[i] === 'prince' ? 1 + .025 * (h[9] ?? 0) : 1), boule = p.ids[i] === 'pierre' && !ours && (h[9] ?? 0) >= 1000, T = ours ? this.autreTx('ours', camp) : boule ? this.autreTx('pierreboule', camp) : this.heroTx(p.ids[i], vis, camp), e = this.ent(this.heroes as never, id, T, ours ? 'ours' : boule ? 'pierreboule' : `${p.ids[i]}|${vis}`, taille), saut = step(e.ph, moving), C = this.frappe(e, dt, !!(h[4] & HF.swing)), Th = boule ? T : this.anime(e, T, `${ours ? 'ours' : p.ids[i]}|${vis}|${camp}`, h[4] & HF.feint ? null : C ? 'coup' : moving && saut !== 0 ? 'marche' : null, (z) => ours ? this.autreTx('ours', camp, z) : this.heroTx(p.ids[i], vis, camp, z));
        if (C === 2 && !boule && Math.abs(x - this.cx) < 760 && Math.abs(y - this.cy) < 640) this.coupDe(ours ? 'ours' : p.ids[i], mine);
        if (ult) rayonsSol(low, x, y, A.rayonsUlt(p.ids[i]), this.tick, this.reduced); low.ombre(x, y + 1, 23, 9, col, .9); const O = p.o?.find((z) => z[0] === i), P = O && (o?.o?.find((z) => z[0] === i) ?? [i, x, y]), cx = O && P ? P[1] + (O[1] - P[1]) * k : x, cy = O && P ? P[2] + (O[2] - P[2]) * k : y, part = !!O && Math.hypot(cx - x, cy - y) > 14; this.aura(vis, x, y, low, high, part ? { x: cx, y: cy } : undefined);
        this.pose(e, x, y, h[4] & HF.gauche ? -1 : 1, boule ? 0 : dash ? -22 : saut, dt, !!(h[4] & HF.swing) && (ours || !HEROES[p.ids[i]].shot), h[5], h[6], taille, Th); if (h[4] & (HF.fumee | HF.armure | HF.seve)) etatTalent(low, high, x, y, h[4], this.tick);
        const couche = h[4] & HF.feint; if (h[4] >= HF.feint) etatTroupe(low, high, x, y, h[4], this.tick); if (p.ids[i] === 'mime') { e.sp.rotation = couche ? (h[4] & HF.gauche ? 1.5 : -1.5) : 0; if (couche) e.sp.y -= 12; }
        const perche = !!this.rayons && !this.dj && !(h[4] & HF.vol) && this.rayons.sur(x, y); e.vol = (e.vol ?? 0) + ((h[4] & HF.vol ? 78 : perche ? 48 : 0) - (e.vol ?? 0)) * Math.min(1, dt * (h[4] & HF.vol ? 6 : 16)); if (perche) e.root.zIndex = y + 40; if (e.vol > .5) { e.sp.position.y -= e.vol; if (h[4] & HF.vol) e.sp.rotation = (h[4] & HF.gauche ? -1 : 1) * .24; } if ((p.ids[i] === 'prince' || p.ids[i] === 'ogre' || p.ids[i] === 'pirate') && !(h[4] & HF.vol)) e.sp.rotation = 0; if (p.ids[i] === 'pierre') this.boule(e, boule && !this.reduced, h[4] & HF.gauche ? -1 : 1, taille, x, y, low); if (p.ids[i] === 'armoire') e.sp.rotation = h[4] & HF.avale ? Math.sin(this.tick * 34) * .09 : 0; else if (p.ids[i] === 'cavalier') { e.sp.rotation = moving && !this.reduced ? Math.sin(this.tick * 13) * .07 : 0; if (h[4] & HF.sandales) { pisteC(low, (o?.x ?? p.x) + (p.x - (o?.x ?? p.x)) * k + (mine ? off.x : 0), (o?.y ?? p.y) + (p.y - (o?.y ?? p.y)) * k + (mine ? off.y : 0), x, y, this.tick); if (!this.reduced && Math.random() < .5) this.bit('gemme', x + (Math.random() - .5) * 28, y - 2, 0xe9d3a4, .25 + Math.random() * .25, .4, (Math.random() - .5) * 60, -20 - Math.random() * 40, 60); } } if (h[4] >= HF.nuee) etatR(low, high, x, y, h[4], this.tick, this.reduced); if (h[4] >= HF.cache) etatC(low, high, x, y, h[4], this.tick, this.reduced); if (h[9] !== undefined && mine && !jaugeBA(bars, p.ids[i], h[9], x, y + 7, this.tick) && !jaugeO2(bars, p.ids[i], h[9], x, y + 7, this.tick) && !jaugeC(bars, p.ids[i], h[9], x, y + 7, this.tick)) jaugeR(bars, p.ids[i], h[9], x, y + 7, this.tick);
        e.sp.alpha = h[4] & (HF.nuee | HF.cache | HF.range) ? 0 : !p.on || p.ko ? .6 : h[4] & HF.fumee ? .62 : 1; e.sp.tint = h[4] & HF.hit ? 0xff9a88 : h[4] & HF.surch ? 0xffa080 : mine && (b.met?.[4] ?? 0) >= 100 ? 0xa9d3f0 : 0xffffff; this.orbs(e, vis, t, part ? { x: cx, y: cy, d: i * .37 } : undefined);
        if (h[4] & HF.toile && b.bat) { for (let u = 0; u < 4; u++) { const w = this.tick * (this.reduced ? 0 : 4.5) + u * 1.571; high.star(x + Math.cos(w) * 25, y - 66 + Math.sin(w) * 7, 5, 8).fill(GOLD).stroke({ color: INK, width: 2.4 }); } } /* au château, il est sonné : des étoiles, pas un fil d'araignée */ else if (h[4] & HF.toile && !(this.map.trone && !this.dj)) { for (let u = 0; u < 4; u++) high.moveTo(x - 22, y - 4 - u * 13).quadraticCurveTo(x, y + 4 - u * 13, x + 22, y - 9 - u * 13); high.moveTo(x - 20, y - 46).lineTo(x + 18, y - 2).moveTo(x + 20, y - 46).lineTo(x - 18, y - 2); high.stroke({ color: INK, width: 7, cap: 'round' }); for (let u = 0; u < 4; u++) high.moveTo(x - 22, y - 4 - u * 13).quadraticCurveTo(x, y + 4 - u * 13, x + 22, y - 9 - u * 13); high.moveTo(x - 20, y - 46).lineTo(x + 18, y - 2).moveTo(x + 20, y - 46).lineTo(x - 18, y - 2); high.stroke({ color: 0xf0eef4, width: 3.6, cap: 'round' }); }
        if (h[4] & HF.sh) high.ellipse(x, y - 26, 30, 38).fill({ color: BLUE, alpha: .16 }).stroke({ color: 0xffffff, width: 2.5, alpha: .8 });
        if (p.b) bouclier(high, x, y, p.b, this.tick, this.reduced);
        if (h[4] & HF.bless) low.ellipse(x, y, 28, 11).stroke({ color: GOLD, width: 3.5 }); if (h[4] & HF.haste) low.ellipse(x, y, 32, 13).stroke({ color: RED, width: 2.5, alpha: .8 });
        bars.barre(x, y + 7, 36, 7.5, h[2] / 100, h[2] < 30 || camp === 'ennemi' ? 0xe0533a : mine ? A.FORMES.vie : 0x7fb2ec);
        if (mine) { // cercle qui se referme : le bon moment, c'est quand il touche le héros
          const sk = b.me.h[i]?.sk ?? []; let best = 0; for (const s of sk) if (s.q > best) best = s.q; for (const d of b.me.du ?? []) if (d[3] > best && (d[4] === i || d[5] === i)) best = d[3]; const last = this.ringQ.get(id) ?? 0, q2 = best > 0 ? Math.max(best, last > best || best - last > .3 ? best : last + dt / 1.7) : 0; this.ringQ.set(id, q2);
          if (q2 > 0) { const ok = q2 >= .68 && q2 <= .94, r = 34 + Math.max(0, .81 - q2) * 62; low.ellipse(x, y, 34, 14).stroke({ color: INK, width: 6 }).ellipse(x, y, 34, 14).stroke({ color: ok ? GOLD : CREAM, width: 3.2 }); low.ellipse(x, y, r, r * .42).stroke({ color: ok ? RED : 0xd9705a, width: ok ? 5 : 4, alpha: .55 + q2 * .45 }); }
        }
      });
    });
    for (const [id, e] of this.heroes) if (e.seen !== this.tick) { e.pv?.destroy(); this.setExtra(e, []); e.root.destroy({ children: true }); this.heroes.delete(id); }
  }
  private setExtra(e: Ent, l: Sprite[]): void { for (const s of e.extra) s.destroy(); e.extra = l; }
  /** `c` : héros à distance, ses objets tournent autour de l'ennemi qu'il vise. Ils se dessinent alors à la hauteur de cet ennemi, pas à la sienne. */
  private orbs(e: Ent, vis: string, t: number, c?: { x: number; y: number; /** Décalage : deux héros sur la même cible ne superposent pas leurs objets */ d: number }): void {
    const v = vis.split(',').map((x) => x.split(':')).find(([x]) => A.orb[x]), n = v ? orbCount(v[0], Number(v[1])) : 0;
    if (e.extra.length !== n || (n && (e.extra[0] as Sprite & { k?: string }).k !== v![0])) { this.setExtra(e, Array.from({ length: n }, () => { const s = new Sprite() as Sprite & { k?: string }; s.k = v![0]; this.bind(s, tx(`o:${v![0]}`, () => A.border(A.orb[v![0]](), 'neutre', .8), [-60, -90, 120, 124]), v![0] === 'gobelin' ? .34 : .62); e.root.addChild(s); return s; })); }
    if (c) { e.extra.forEach((s, i) => { const o = orbPos(c, v![0], i, n, t * 1.5 + c.d, true); if (s.parent !== this.ents) this.ents.addChild(s); s.position.set(o.x, o.y - 22); s.zIndex = c.y + (o.front ? 34 : -34); }); return; }
    e.extra.forEach((s, i) => { if (s.parent !== e.root) e.root.addChild(s); const o = orbPos({ x: 0, y: 0 }, v![0], i, n, t); s.position.set(o.x, o.y - (v![0] === 'gobelin' ? 2 : 22)); e.root.setChildIndex(s, o.front ? e.root.children.length - 1 : 0); });
  }
  private aura(vis: string, hx: number, hy: number, g: Graphics, haut: Graphics, c?: { x: number; y: number }): void {
    for (const p of vis.split(',')) {
      const [id, l] = p.split(':'), n = Number(l), t = this.tick, loin = c && (AU_SOL as readonly string[]).includes(id) ? c : null, x = loin?.x ?? hx, y = loin?.y ?? hy, R = loin ? SOUS + 4 : 54 + 5 * n; if (auraR(g, haut, id, x, y, t, this.reduced, R) || auraC(g, haut, id, x, y, t, this.reduced, R) || auraO(g, haut, id, x, y, t, this.reduced, R) || auraBA(g, haut, id, n, x, y, t, this.reduced)) continue; if (!['ronces', 'braises', 'vapeur', 'brume', 'clous', 'lumiere', 'tempo', 'fumet', 'tapis', 'semelles'].includes(id)) continue;
      const r = id === 'vapeur' || id === 'fumet' ? 78 : R, teint = { ronces: 0x5c8f4a, braises: 0xe98a3a, vapeur: LEAF, brume: 0x6a4fa0, clous: 0x8e938f, lumiere: GOLD, tempo: 0x2f5aae, fumet: 0xd9922b, tapis: 0x8e2418, semelles: 0x4a4256 }[id]!, c2 = id === 'vapeur' || id === 'lumiere' || id === 'fumet' || id === 'semelles' ? CREAM : id === 'tapis' ? GOLD : id === 'braises' ? GOLD : teint; g.ellipse(x, y, r, r * .6).fill({ color: teint, alpha: .26 });
      const u = this.reduced ? .8 : (t * .5) % 1; g.ellipse(x, y, r * (.4 + .6 * u), r * .6 * (.4 + .6 * u)).stroke({ color: c2, width: 2.5, alpha: 1 - u });
      const m = 11; for (let i = 0; i < m; i++) { const a = i / m * 6.283 + (id === 'ronces' ? 0 : t * .25), px = x + Math.cos(a) * r * .94, py = y + Math.sin(a) * r * .56; if (id === 'ronces') g.moveTo(px - 5, py + 3).quadraticCurveTo(px - 3, py - 8, px + 4, py - 13).quadraticCurveTo(px + 3, py - 4, px + 6, py + 3).closePath().fill(0x3f6b34).stroke({ color: INK, width: 1.8 }); else if (id === 'braises') { const h = 9 + Math.sin(t * 9 + i * 2) * 3; g.moveTo(px - 5, py).quadraticCurveTo(px - 6, py - h * .6, px, py - h * 1.5).quadraticCurveTo(px + 6, py - h * .6, px + 5, py).closePath().fill(0xd4481f).stroke({ color: INK, width: 1.6 }); } else if (id === 'clous') g.moveTo(px - 4, py + 2).lineTo(px, py - 9).lineTo(px + 4, py + 2).closePath().fill(0xdce6f2).stroke({ color: INK, width: 1.6 }); else if (id === 'lumiere') g.moveTo(px, py - 7).lineTo(px + 2.4, py - 1).lineTo(px + 6, py).lineTo(px + 2.4, py + 1).lineTo(px, py + 7).lineTo(px - 2.4, py + 1).lineTo(px - 6, py).lineTo(px - 2.4, py - 1).closePath().fill(0xfff3bf).stroke({ color: 0xd99a1c, width: 1.4 }); else g.circle(px, py, 2.4).fill(c2); }
    }
  }
  private drawMinions(a: Snap, b: Snap, k: number, dt: number, step: (p: number, f: boolean) => number, low: Calque, bars: Calque): void {
    const o = new Map(a.a.map((q) => [q[0], q]));
    for (const q of b.a) { const mine = b.pl[q[1]]?.id === this.me, camp = this.camp(b.pl[q[1]]?.id ?? ''), hero = q[7] as HeroId | ''; if (hero?.startsWith(':pantin/')) { this.pantin(q, o.get(q[0]), hero.slice(8) as MobId | '', camp, k, dt, step, low, bars); continue; } if (hero?.startsWith(':')) { this.pose3(q, o.get(q[0]), hero.slice(1), camp, k, dt, step, low, bars); continue; } if (hero) { this.renfort(q, o.get(q[0]), hero, camp, k, dt, step, low, bars); continue; } const t = tx(`mi:${camp}`, () => A.border(A.mobBody('squelette'), camp), MB), e = this.ent(this.minis as never, q[0], t, camp, .44), p = o.get(q[0]), x = p ? p[2] + (q[2] - p[2]) * k : q[2], y = p ? p[3] + (q[3] - p[3]) * k : q[3]; this.pose(e, x, y, q[5], step(e.ph, true), dt, !!q[6], q[5], 0, .44, t); low.ombre(x, y + 1, 16, 6, mine ? A.FORMES.moi : 0x2f6fd6, .7); bars.barre(x, y + 5, 24, 5, q[4] / 100, A.FORMES.vie); }
    for (const [id, e] of this.minis) if (e.seen !== this.tick) { e.root.destroy({ children: true }); this.minis.delete(id); }
  }
  /** Démon, tourelle, diablotin, baril : posés par un héros, ils ne restent pas longtemps */
  private pose3(q: Snap['a'][number], p: Snap['a'][number] | undefined, k: string, camp: A.Camp, u: number, dt: number, step: (p: number, f: boolean) => number, low: Calque, bars: Calque): void {
    const V = vassalC(k); if (V) k = V.k; if (k === 'tourelle2' || k === 'tourelle1') k = Math.floor(this.tick * 5 + q[0]) % 2 && !this.reduced ? 'tourelle2' : 'tourelle1'; const patte = k.startsWith('tourelle') && k.length > 8, z = { demon: .74, tourelle: .52, tourelle1: .56, tourelle2: .56, diablotin: .46, baril: .52, gerard: 1.08 }[k] ?? V?.z ?? .5, t = k === 'gerard' ? tx(`mi:gerard:${camp}`, () => A.border(A.autreBody('gerard'), camp, .55), BU, 1.7) : this.autreTx(k, camp), e = this.ent(this.minis as never, q[0], t, k, z), x = p ? p[2] + (q[2] - p[2]) * u : q[2], y = p ? p[3] + (q[3] - p[3]) * u : q[3], c = camp === 'moi' ? A.FORMES.moi : 0x2f6fd6, w = k === 'gerard' ? 36 : k === 'demon' ? 26 : 19;
    this.pose(e, x, y, k === 'baril' ? 1 : q[5], k === 'demon' || k === 'diablotin' || k === 'gerard' || V?.marche ? step(e.ph, k === 'diablotin' || !!V) : 0, dt, !!q[6], k === 'tourelle' || patte ? -q[5] * .5 : q[5] * .6, 0, z, t); low.ombre(x, y + 1, w, w * .4, c, .8); if (V?.etat) humeurC(low, bars, x, y, V.etat, this.tick, this.reduced); if (k === 'diablotin') return;
    bars.barre(x, y + 6, 30, 6, q[4] / 100, camp === 'moi' ? A.FORMES.vie : 0x7fb2ec);
  }
  /** Un pantin de la marionnettiste : l'ennemi qu'il était, avec des fils ; en bois s'il n'était personne */
  private pantin(q: Snap['a'][number], p: Snap['a'][number] | undefined, mk: MobId | '', camp: A.Camp, u: number, dt: number, step: (p: number, f: boolean) => number, low: Calque, bars: Calque): void {
    const S = mk ? MOBS[mk].taille : .5, t = mk ? this.mobTx(mk, false, camp) : this.autreTx('pantin', camp), e = this.ent(this.minis as never, q[0], t, `pantin/${mk}`, S), x = p ? p[2] + (q[2] - p[2]) * u : q[2], y = p ? p[3] + (q[3] - p[3]) * u : q[3];
    this.pose(e, x, y, q[5], step(e.ph, true) * 1.5, dt, !!q[6], q[5], 0, S, t); e.sp.rotation = this.reduced ? 0 : Math.sin(this.tick * 7 + q[0]) * .09; low.ombre(x, y + 1, 17, 7, camp === 'moi' ? A.FORMES.moi : 0x2f6fd6, .8); filsBA(bars, x, y, 92 * S, this.reduced ? 0 : this.tick, camp === 'moi'); bars.barre(x, y + 5, 28, 5.5, q[4] / 100, camp === 'moi' ? A.FORMES.vie : 0x7fb2ec);
  }
  /** Le golem roule : on le fait tourner autour de son milieu, pas de ses pieds */
  private boule(e: Ent, roule: boolean, face: number, k: number, x: number, y: number, low: Calque): void {
    if (!roule) { e.sp.rotation = 0; return; } const a = this.tick * 11 * face, H = 40 * k; e.sp.rotation = a; e.sp.position.x -= H * Math.sin(a); e.sp.position.y += -H + H * Math.cos(a);
    for (const s of [-9, 0, 9]) low.moveTo(x - face * 26, y - 18 + s).lineTo(x - face * (s ? 44 : 58), y - 18 + s).stroke({ color: CREAM, width: 3, alpha: .7, cap: 'round' }); if (Math.random() < .3) this.bit('gemme', x - face * 14, y - 2, 0xc9b48c, .32, .4, -face * 50, -30 - Math.random() * 40, 120);
  }
  /** Anna, il y a quatre secondes : la même, en bleu pâle, qui refait ses gestes */
  private double(z: Snap['z'][number], b: Snap, t: number): void {
    const p = b.pl[z[8]], i = p?.ids.indexOf('anna') ?? -1; if (i < 0) return; const T = this.heroTx('anna', p.v[i], this.camp(p.id)), id = z[0] * 8, k = `double|${p.v[i]}`; let e = this.meubles.get(id); if (e && e.k !== k) { e.sp.destroy(); e = undefined; }
    if (!e) { e = { k, sp: new Sprite(), vu: 0 }; this.meubles.set(id, e); this.ents.addChild(e.sp); } this.bind(e.sp, T, HS); if (Math.cos(z[5]) < 0) e.sp.scale.x *= -1; e.sp.position.set(z[2], z[3] - (this.reduced ? 0 : Math.abs(Math.sin(t * 5)) * 3)); e.sp.alpha = this.reduced ? .5 : .46 + Math.sin(t * 6) * .08; e.sp.tint = 0x9adff2; e.sp.zIndex = z[3] - 1; e.vu = this.tick;
  }
  /** Héros libéré de sa cage : dessiné comme un héros, avec un liseré doré */
  private renfort(q: Snap['a'][number], p: Snap['a'][number] | undefined, hero: HeroId, camp: A.Camp, k: number, dt: number, step: (p: number, f: boolean) => number, low: Calque, bars: Calque): void {
    const t = this.heroTx(hero, '', camp), e = this.ent(this.minis as never, q[0], t, hero, HS), x = p ? p[2] + (q[2] - p[2]) * k : q[2], y = p ? p[3] + (q[3] - p[3]) * k : q[3]; const s = step(e.ph, true), va = !!p && Math.hypot(q[2] - p[2], q[3] - p[3]) > .8, T = this.anime(e, t, hero + camp, this.frappe(e, dt, !!q[6]) ? 'coup' : va && s !== 0 ? 'marche' : null, (z) => this.heroTx(hero, '', camp, z)); this.pose(e, x, y, q[5], s, dt, !!q[6] && !HEROES[hero].shot, q[5], 0, HS, T);
    low.ombre(x, y + 1, 24, 10, INK, .95); low.ombre(x, y + 1, 22.4, 8.4, GOLD, 1); bars.barre(x, y + 7, 36, 7.5, q[4] / 100, GOLD);
  }
  private zones(b: Snap, g: Graphics, haut: Graphics, t: number, a0: Snap, k0: number): void {
    if (this.mursB) for (const z of b.z) { const en = b.pl[z[8]]?.en; if (z[4] > 24 && en) g.ellipse(z[2], z[3], z[4], z[4] * .92).fill({ color: en > 1 ? CAMP_B[2] : RED, alpha: .1 }).stroke({ color: en > 1 ? CAMP_B[2] : RED, width: 4, alpha: .75 }); } // ce qui vient d'en face est cerclé de sa couleur
    if (A.FORMES.on) for (const z of b.z) if (z[8] === -1 || (this.mursB && b.pl[z[8]]?.en)) dents(g, z);
    for (let z of b.z) {
      if (estDuo(z)) { z = lisse(z, a0.z.find((q) => q[0] === z[0]), k0); this.duo(z, b, t); zoneDuoR(g, haut, z, t, this.reduced); continue; }
      if (z[1] === 'cheval' || z[1] === 'sainte') { const o = a0.z.find((q) => q[0] === z[0]); if (o) { z = [...z]; for (const i of [2, 3, 5]) z[i as 2] = o[i as 2] + (z[i as 2] - o[i as 2]) * k0; } }
      if (LISSE.has(z[1]) || LISSE_C.has(z[1]) || LISSE_O.has(z[1]) || LISSE_BA.has(z[1])) { const o = a0.z.find((q) => q[0] === z[0]); if (o) { z = [...z]; for (const i of [2, 3, 4, 5, 7]) z[i as 2] = o[i as 2] + (z[i as 2] - o[i as 2]) * k0; } }
      [...posesR(z, t, this.reduced), ...posesC(z, t, this.reduced), ...posesO(z, t, this.reduced), ...posesBA(z, t, this.reduced)].forEach((o, i) => { const id = z[0] * 8 + i + .5; let e = this.meubles.get(id); if (e && e.k !== o.k) { e.sp.destroy(); e = undefined; } if (!e) { e = { k: o.k, sp: new Sprite(), vu: 0 }; this.meubles.set(id, e); this.ents.addChild(e.sp); } this.bind(e.sp, tx(`r:${o.k}`, () => A.border(A.autreBody(o.k), 'neutre', .7), o.k === 'epouvantail' || o.k === 'navetgeant' ? [-96, -132, 192, 166] : [-96, -106, 192, 166], 1.1), o.z); if (o.face === -1) e.sp.scale.x *= -1; e.sp.position.set(o.x, o.y + o.dy); e.sp.rotation = o.rot; e.sp.alpha = o.al; e.sp.zIndex = o.y; e.vu = this.tick; });
      if (z[1] === 'cheval') { this.cheval(z, g, t); continue; } if (z[1] === 'double') this.double(z, b, t);
      if (z[1] === 'ikoa' || z[1] === 'marmite') this.meuble(z, t); if (zoneS(g, haut, z, t, this.reduced) || zoneTalent(g, haut, z, t, this.reduced) || zoneTroupe(g, haut, z, t, this.reduced) || zoneGel(g, haut, z, t, this.reduced) || zoneD(g, z) || zoneR(g, haut, z, t, this.reduced) || zoneC(g, haut, z, t, this.reduced) || zoneO(g, haut, z, t, this.reduced) || zoneBA(g, haut, z, t, this.reduced)) continue; const [id, k, x, y, r, a, w, u] = z;
      const s: Seeded = { rs: id * 7919 }, end = u > .85 ? (1 - u) / .15 : 1;
      if (k === 'alerte') { g.circle(x, y, r).fill({ color: RED, alpha: .16 }).stroke({ color: RED, width: 3.5 }); g.circle(x, y, r * u).fill({ color: RED, alpha: .3 }); }
      else if (k === 'ligne') { const c = Math.cos(a), n = Math.sin(a), P = (l: number, q: number) => [x + c * l - n * q, y + n * l + c * q]; g.poly([...P(0, -w), ...P(r, -w), ...P(r, w), ...P(0, w)]).fill({ color: RED, alpha: .16 }).stroke({ color: RED, width: 3.5 }); g.poly([...P(0, -w), ...P(r * u, -w), ...P(r * u, w), ...P(0, w)]).fill({ color: RED, alpha: .26 }); }
      else if (k === 'fil') { const c = Math.cos(a), n = Math.sin(a), al = .4 + .6 * u; for (const [col, e] of [[RED, 15], [CREAM, 9]]) for (let l = 20; l < r; l += 34) g.moveTo(x + c * l, y + n * l).lineTo(x + c * Math.min(r, l + 20), y + n * Math.min(r, l + 20)).stroke({ color: col, width: e, alpha: al, cap: 'round' }); }
      else if (k === 'cone') { for (const [q, al] of [[r, .16], [r * u, .28]]) g.moveTo(x, y).arc(x, y, q, a - w, a + w).closePath().fill({ color: RED, alpha: al }); g.moveTo(x, y).arc(x, y, r, a - w, a + w).closePath().stroke({ color: RED, width: 3.5 }); }
      else if (k === 'pluie') { g.circle(x, y, r).fill({ color: 0x27509f, alpha: .14 * end }).stroke({ color: 0x27509f, width: 3, alpha: .7 * end }); for (let i = 0; i < 9; i++) { const f = (t * 1.9 + rand(s)) % 1, q = rand(s) * 6.283, d = Math.sqrt(rand(s)) * r * .9, px = x + Math.cos(q) * d, py = y + Math.sin(q) * d - (1 - f) * 120; g.moveTo(px, py - 24).lineTo(px, py).stroke({ color: INK, width: 5, alpha: end }).moveTo(px, py - 24).lineTo(px, py).stroke({ color: CREAM, width: 2, alpha: end }); } }
      else if (k === 'rage') { const q = t * 15; g.circle(x, y - 6, r).fill({ color: GOLD, alpha: .12 }); for (const e of [0, Math.PI]) g.moveTo(x + Math.cos(q + e) * r * .55, y - 6 + Math.sin(q + e) * r * .55).arc(x, y - 6, r, q + e, q + e + 1.5).closePath().fill({ color: CREAM, alpha: .85 }).stroke({ color: INK, width: 2 }); }
      else { const c = { ebouillante: 0x4f8f86, bave: 0xb9c23c, flammes: 0xe0702a, givre: 0x6fb7dd, confiture: 0x9a2f6b }[k as 'bave'] ?? RED, foe = k !== 'ebouillante'; g.ellipse(x, y, r, r * .86).fill({ color: c, alpha: .42 * end }).stroke({ color: foe ? RED : CREAM, width: 3, alpha: .85 * end }); for (let i = 0; i < 6; i++) { const f = (t * .9 + rand(s)) % 1, q = rand(s) * 6.283, d = Math.sqrt(rand(s)) * r * .75; g.circle(x + Math.cos(q) * d, y + Math.sin(q) * d * .8 - f * 14, (k === 'flammes' ? 6 : 4) * (1 - f * .5)).fill({ color: k === 'flammes' ? GOLD : CREAM, alpha: (1 - f) * end }); } }
    }
    for (const [id, e] of this.meubles) if (e.vu !== this.tick) { e.sp.destroy(); this.meubles.delete(id); }
  }
  /** Une attaque en duo : ses objets, et les héros qui jouent dedans, dans leur tenue du moment */
  private duo(z: Snap['z'][number], b: Snap, t: number): void {
    const s = secondes(z), vu = this.duoS.get(z[0]) ?? (z[7] < .2 ? -1 : s); if (s > vu) { criDuo(this.outils, z, vu, this.reduced); this.duoS.set(z[0], s); if (this.duoS.size > 60) this.duoS.delete(this.duoS.keys().next().value!); }
    posesDuo(z, t, this.reduced).forEach((o, i) => {
      const al = o.al ?? 1; if (al <= .01) return; const id = z[0] * 32 + i + .25, cle = o.h ?? o.k!, e0 = this.meubles.get(id); let e = e0 && e0.k !== cle ? (e0.sp.destroy(), undefined) : e0; if (!e) { e = { k: cle, sp: new Sprite(), vu: 0 }; this.meubles.set(id, e); this.ents.addChild(e.sp); }
      const camp: A.Camp = z[8] >= 0 && z[8] === this.moiPi ? 'moi' : 'allie'; let T: Tx, k = o.z ?? 1; if (o.h) { let v = ''; for (const p of b.pl) { const j = p.ids.indexOf(o.h); if (j >= 0 && (!v || p === b.pl[z[8]])) v = p.v[j]; } T = this.heroTx(o.h, v, camp, o.coup ? 'coup' : o.pas && Math.floor(o.pas * 2) % 2 ? 'marche' : undefined); if (!T.ready) T = this.heroTx(o.h, v, camp); k *= HS; } else T = tx(`du:${o.k}`, () => A.border(A.autreBody(o.k!), 'neutre', .7), BD, 1.3);
      this.bind(e.sp, T, k); if (o.face === -1) e.sp.scale.x *= -1; const r = o.rot ?? 0, c = (o.c ?? 0) * k; e.sp.rotation = r; e.sp.position.set(o.x + Math.sin(r) * c, o.y - (o.dy ?? 0) - Math.cos(r) * c); e.sp.alpha = al; e.sp.tint = o.tint ?? 0xffffff; e.sp.zIndex = o.zi ?? o.y; e.vu = this.tick;
    });
  }
  /** Jusqu'où chaque effet de duo a déjà parlé */ private duoS = new Map<number, number>();
  /** Meubles posés par une attaque : la bibliothèque qui tombe, la marmite */
  private meuble(z: Snap['z'][number], t: number): void {
    const m = z[1] === 'marmite', o = m ? { k: 'marmite', x: z[2], y: z[3] + 6, rot: 0, al: z[7] > .9 ? (1 - z[7]) * 10 : 1, k2: .72 * Math.min(1, z[7] * 18) } : etagere(z, t); let e = this.meubles.get(z[0]); if (e && e.k !== o.k) { e.sp.destroy(); e = undefined; }
    if (!e) { e = { k: o.k, sp: new Sprite(), vu: 0 }; this.meubles.set(z[0], e); (o.k === 'chute' ? this.flat : this.ents).addChild(e.sp); }
    this.bind(e.sp, tx(`pi:${o.k}`, () => m ? A.border(A.autreBody('marmite'), 'neutre', .7) : A.piegeBody(o.k), m ? [-60, -92, 120, 106] : o.k === 'chute' ? [-124, -62, 248, 128] : [-46, -104, 92, 116], 1.1), o.k2); e.sp.position.set(o.x, o.y); e.sp.rotation = o.rot; e.sp.alpha = o.al; e.sp.zIndex = o.y; e.vu = this.tick;
  }
  /** Le cheval du chevalier galope en rond autour de l'équipe */
  private cheval(z: Snap['z'][number], g: Graphics, t: number): void {
    const x = z[2] + Math.cos(z[5]) * z[4], y = z[3] + Math.sin(z[5]) * z[4] * .72, u = z[7], al = Math.min(1, u * 14, (1 - u) * 12); let e = this.meubles.get(z[0]); if (!e) { e = { k: 'cheval', sp: new Sprite(), vu: 0 }; this.meubles.set(z[0], e); this.ents.addChild(e.sp); this.ring(x, y, 70, GOLD, .5, 8); }
    this.bind(e.sp, this.grandTx('cheval', z[8] >= 0 && this.moiPi === z[8] ? 'moi' : 'allie'), .74); if (Math.sin(z[5]) > 0) e.sp.scale.x *= -1; const s = this.reduced ? 0 : Math.sin(t * 15); e.sp.position.set(x, y - 14 - Math.abs(s) * 11); e.sp.rotation = s * .1; e.sp.alpha = al; e.sp.zIndex = y; e.vu = this.tick;
    g.ellipse(x, y + 8, 40, 14).fill({ color: INK, alpha: .24 * al }); if (Math.random() < .3 && !this.reduced) this.bit('gemme', x, y + 6, 0xc9b48c, .42, .45, 0, -40);
  }
  private moiPi = -1; private grandTx = (k: string, camp: A.Camp): Tx => tx(`w:${k}:${camp}`, () => A.border(A.autreBody(k), camp, .8), BU);
  private meubles = new Map<number, { k: string; sp: Sprite; vu: number }>(); /** Les coffres qui s'ouvrent, et les équipes de la dernière image */ coffres!: Coffres; /** Les boss qui tombent, et leur butin */ trepas!: Trepas; /** Ce qu'on fait en restant à côté : ça gonfle, puis ça éclate */ gonfle!: Gonfle; private enfle: Enfle = (id, k, x, y, u, dt) => this.gonfle.allure(id, k, x, y, u, dt, this.reduced); private tJeu = 0; private eqs: Snap['pl'] = []; private der: Snap | null = null;
  // ---------- effets
  /** Un grand mot (« Réussi ! ») est-il à cet endroit de l'écran, à l'étroit près ? */
  couvre(x: number, y: number, w: number, h: number): boolean { return this.gonfle.mots().some((m) => { const X = (m.x - this.cx) * this.zoom + this.w / 2, Y = (m.y - this.cy) * this.zoom + this.h * this.fy; return Math.abs(X - x) < w + 88 * this.zoom && Y > y - h - 24 && Y < y + 24; }); }
  pop(x: number, y: number, s: string, font: string, size: number, d = .7, vy = 26): Pop | undefined {
    if (!/^\d/.test(s) && this.gonfle?.mots().some((m) => Math.abs(m.x - x) < 90 && Math.abs(m.y - y) < 36)) return; // « Réussi ! » suffit
    if (Math.abs(x - this.cx) > this.w / this.zoom || Math.abs(y - this.cy) > this.h / this.zoom) return;
    let p = this.pops.find((q) => !q.busy); if (!p) { if (this.pops.length >= 46) p = this.pops.reduce((m, q) => q.t / q.d > m.t / m.d ? q : m); else { const o = new BitmapText({ text: '', style: { fontFamily: 'pwK', fontSize: 20 } }); o.anchor.set(.5); this.texts.addChild(o); p = { t: 0, d: 1, o, x: 0, y: 0, vy: 0, busy: false, n: 0, c: false }; this.pops.push(p); } }
    p.o.style.fontFamily = font; p.o.style.fontSize = size; p.o.text = tr(s); p.o.visible = true; p.o.alpha = 1; p.o.rotation = (Math.random() - .5) * .14; Object.assign(p, { t: 0, d, x: x + (Math.random() - .5) * 14, y, vy, busy: true, n: 0, c: false, j: undefined });
    return p;
  }
  /** « Rassemblement ! » : huit flèches rentrent vers l'équipe, et un cercle la tient serrée. Celui des autres se voit à peine. */
  private rassemble(pi: number, x: number, y: number): void {
    const moi = this.eqs[pi]?.id === this.me, c = moi ? A.FORMES.moi : 0x2f6fd6, ou = () => this.eqs[pi] ?? { x, y }; if (moi) this.pop(x, y + 62, 'Rassemblement !', 'pwG', 27, 1.1, -14); // sous l'équipe : au-dessus, une bulle le cacherait
    this.fx.push({ t: 0, d: moi ? 1.5 : .7, low: true, f: (g, k) => { const o = ou(), u = Math.min(1, k * (moi ? 1.5 : .7) / .3), al = (moi ? .95 : .45) * (k > .8 ? (1 - k) * 5 : 1), R = 128 - 86 * (1 - (1 - u) ** 2); g.ellipse(o.x, o.y, R - 8, (R - 8) * .72).fill({ color: c, alpha: .13 * al }).stroke({ color: c, width: 4, alpha: al }); if (!moi) return; for (let i = 0; i < 8; i++) { const a = i * .785 + .39, p = (d: number, e: number): number[] => [o.x + Math.cos(a + e) * (R + d), o.y + Math.sin(a + e) * (R + d) * .72]; g.poly([...p(4, 0), ...p(24, .15), ...p(24, -.15)]).fill({ color: c, alpha: al }).stroke({ color: 0xfffbef, width: 2.5, alpha: al }); } } });
  }
  /** Expérience en plus, en jaune : les gains voisins s'additionnent */
  private plusXp(x: number, y: number, v: number): void {
    const o = this.pops.find((q) => q.busy && q.j && q.t < .7 && Math.abs(q.x - x) < 90 && Math.abs(q.y - y) < 90), z = (n: number) => n > 40 ? 26 : n > 12 ? 22 : 18; if (o) { o.j! += v; o.t = Math.min(o.t, .25); o.o.text = `+${o.j} XP`; o.o.style.fontSize = z(o.j!); return; }
    const p = this.pop(x, y, `+${v} XP`, 'pwJ', z(v), 1.1, 24); if (p) p.j = v;
  }
  /** Dégâts : les coups rapprochés au même endroit s'additionnent, pour garder un terrain lisible */
  private dmg(x: number, y: number, v: number, c: boolean): void {
    const z = (n: number, k: boolean) => k ? 27 : n > 60 ? 20 : 16, o = this.pops.find((q) => q.busy && q.n > 0 && q.t < .34 && Math.abs(q.x - x) < 38 && Math.abs(q.y - y) < 34);
    if (o) { o.n += v; o.c ||= c; o.o.text = String(o.n); o.o.style.fontFamily = o.c ? 'pwR' : 'pwK'; o.o.style.fontSize = z(o.n, o.c); return; }
    const p = this.pop(x, y, String(v), c ? 'pwR' : 'pwK', z(v, c)); if (p) { p.n = v; p.c = c; }
  }
  private bit(k: string, x: number, y: number, tint: number, size: number, d: number, vx = (Math.random() - .5) * 60, vy = -Math.random() * 50, gr = 0): void { if (this.bits.length > 90) return; const s = new Sprite(); this.bind(s, A.decor[k] ? this.decoTx(k) : this.shotTx(k), size); s.tint = tint; s.position.set(x, y); this.shots.addChild(s); this.bits.push({ s, t: 0, d, vx, vy, g: gr, r: (Math.random() - .5) * 10 }); }
  private ring(x: number, y: number, r: number, c: number, d = .45, w = 6): void { this.fx.push({ t: 0, d, low: true, f: (g, k) => { const e = 1 - (1 - k) ** 3; g.circle(x, y, r * (.25 + .75 * e)).fill({ color: c, alpha: .22 * (1 - k) }).stroke({ color: c, width: w * (1 - k) + 1, alpha: 1 - k * .6 }); } }); }
  private outils: Outils = { ring: (...a) => this.ring(...a), bit: (...a) => this.bit(...a), pop: (...a) => this.pop(...a), fx: (d, f, low) => void this.fx.push({ t: 0, d, f, low }), secoue: (v) => { this.shake = Math.max(this.shake, v); },
    tombe: (k, x, y, d, de, z) => { const s = new Sprite(); this.bind(s, this.grandTx(k, 'neutre'), z); s.position.set(x + de, y - 380); this.shots.addChild(s); this.bits.push({ s, t: 0, d, vx: -de / d, vy: 380 / d, g: 0, r: 0, plein: true }); } };
  event(e: Ev, b: Snap): void {
    if (!this.map) return; // à plusieurs, la partie commence parfois avant la fin du chargement
    switch (e.e) {
      case 'd': this.dmg(e.x, e.y - 40, e.v, !!e.c); break;
      case 'o': this.pop(e.x, e.y - 52, `−${e.v}`, 'pwR', 15, .6, 18); break;
      case 'h': this.pop(e.x, e.y - 50, `+${e.v}`, 'pwG', 18, .8); break;
      case 'k': for (let i = 0; i < (e.b ? 14 : 5); i++) this.bit('gemme', e.x, e.y - 14, e.k === 'pilone' ? 0x2a86e4 : ['bonhomme', 'tete', 'glacon', 'yeti', 'bloc', 'lichen'].includes(e.k) ? 0xe6f3fa : e.k === 'loup' ? 0xffffff : e.k === 'sapin' ? 0x7fae62 : e.k === 'citrouille' ? 0xf08a2e : e.k === 'corbeau' || e.k === 'ombre' || e.k === 'petiteombre' ? 0x3b3f58 : e.k === 'jardinier' ? 0x4f8a5a : e.k === 'timide' ? 0x7fa05a : e.k === 'dragobert' ? 0x2f9c8c : e.k === 'penombre' ? 0x6c77a6 : e.k === 'luciole' ? 0xeaf9a0 : e.k === 'papillon' ? 0xb79a78 : e.k === 'louveteau' || e.k === 'garou' ? 0x9b8878 : e.k === 'epouvantard' ? 0xe8c456 : e.k === 'carton' ? 0xd3a05f : e.k === 'percepteur' || e.k === 'piecette' || e.k === 'papy' ? 0xf2c54b : e.k === 'kobold' ? 0xc8693e : e.k === 'salamandre' ? 0xf0803a : e.k === 'notaire' ? 0x4a4256 : ['avion', 'livre', 'dico', 'censeur', 'auteur'].includes(e.k) ? 0xfffbef : e.k === 'rat' ? 0xaab0bd : 0xe8d3a0, .35, .5, (Math.random() - .5) * 170, -40 - Math.random() * 110, 300); if (e.b) { this.shake = 1; this.ring(e.x, e.y, 110, GOLD, .7, 10); } if (MOBS[e.k]?.boss) { let v: Ent | null = null, d = 90; for (const q of this.mobs.values()) { const l = Math.hypot(q.x - e.x, q.y - e.y); if (q.key.startsWith(e.k) && l < d) { d = l; v = q; } } this.trepas.tombe(e.k, e.x, e.y, this.mobTx(e.k, false), MOBS[e.k].taille, v?.face ?? 1); if (v) v.root.visible = false; } break;
      case 'boom': if (boumGel(this.outils, e.k, e.x, e.y, e.r)) break; this.shake = Math.max(this.shake, e.r > 60 ? .7 : .1); if (e.k === 'rhume' || e.k === 'givre') { this.ring(e.x, e.y, e.r, 0x6fb7dd, .55, 14); this.ring(e.x, e.y, e.r * .7, 0xffffff, .4, 9); for (let i = 0; i < 12; i++) this.bit('gemme', e.x, e.y - 10, 0xdff2fb, .5, .6, Math.cos(i * .52) * 200, Math.sin(i * .52) * 150 - 40, 160); break; } { const c = e.k === 'choc' ? INK : 0xd4481f, n = 11, a0 = Math.random() * 6; if (e.k === 'souffle') { this.ring(e.x, e.y, e.r, c, .5, 14); break; } this.fx.push({ t: 0, d: e.r > 50 ? .42 : .24, f: (g, k) => { const r = e.r * (.45 + .6 * (1 - (1 - k) ** 2)), pts: number[] = []; for (let i = 0; i < n * 2; i++) { const a = a0 + i / n * Math.PI, q = i % 2 ? r * .66 : r; pts.push(e.x + Math.cos(a) * q, e.y + Math.sin(a) * q); } g.poly(pts).fill({ color: e.k === 'choc' ? 0xc9a867 : 0xe8602c, alpha: .8 * (1 - k) }).stroke({ color: INK, width: 3, alpha: 1 - k }); g.circle(e.x, e.y, r * .42).fill({ color: GOLD, alpha: .9 * (1 - k) }); } }); } break;
      case 'zap': this.shake = Math.max(this.shake, .4); { const p = e.pts, j = p.map(() => (Math.random() - .5) * 20); this.fx.push({ t: 0, d: .32, f: (g, k) => { const draw = (c: number, w: number) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) { const mx = (p[i] + p[i - 2]) / 2 + j[i], my = (p[i + 1] + p[i - 1]) / 2 + j[i + 1]; g.lineTo(mx, my).lineTo(mx + 9, my - 7).lineTo(p[i], p[i + 1] - 14); } g.stroke({ color: c, width: w, alpha: 1 - k, join: 'miter' }); }; draw(INK, 9); draw(0xffe05c, 5); } }); } break;
      case 'rayon': this.shake = Math.max(this.shake, .3); this.fx.push({ t: 0, d: .4, f: (g, k) => { const a = 1 - k, y0 = -18 * (1 - Math.min(1, k * 2)); for (const [c, w] of [[INK, 22], [RED, 16], [GOLD, 9], [CREAM, 4]]) g.moveTo(e.x, e.y + y0).lineTo(e.x2, e.y2).stroke({ color: c, width: w * (.4 + .6 * a), alpha: a, cap: 'round' }); } }); break;
      case 'aide': lien(this.outils, e, this.heros(b), e.de[0] === this.moiPi || this.moiPi < 0 || e.a.some(([i]) => i === this.moiPi), this.reduced); break;
      case 'j': this.plusXp(e.x, e.y - 58, e.v); break;
      case 'ult': { const p = b.pl[e.p]; if (p) transforme(this.outils, e.x, e.y, A.rayonsUlt(p.ids[e.h]), p.id === this.me); break; }
      case 'l': { if (e.c < 0) { estoc(this.outils, e.x, e.y, e.x2, e.y2); break; } const w = 3 + e.c * .07; this.fx.push({ t: 0, d: .13, f: (g, k) => { rayon(g, e.x, e.y, e.x2, e.y2, w * (1 - k * .5), 1 - k * .6); if (e.c > 60) g.star(e.x2, e.y2, 6, 7 + e.c * .08, 4, k * 3).fill({ color: CREAM, alpha: 1 - k }).stroke({ color: RED, width: 2, alpha: 1 - k }); } }); break; }
      case 'x': if (petitDuo(this.outils, e.k, e.x, e.y, e.p, this.reduced)) break; if (e.k === 'objok') { this.gonfle.eclate(e.x, e.y, e.p, this.reduced); break; } if (this.mursB && (petitRap(this.outils, e.k, e.x, e.y, b.pl[e.p]?.en ?? 0, this.reduced) || eclatB(this.outils, e.k, e.x, e.y, this.reduced))) break; if (!petitS2(this.outils, e.k, e.x, e.y, e.p) && !this.bruitN(e) && !this.bruitB(e) && !petitO(this.outils, e.k, e.x, e.y, e.p) && !petitTombe(this.outils, e.k, e.x, e.y) && !petitUltime(this.outils, e.k, e.x, e.y, e.p) && !petitMaitre(this.outils, e.k, e.x, e.y, e.p) && !petitTroupe(this.outils, e.k, e.x, e.y, e.p) && !petitTrone(this.outils, e.k, e.x, e.y, e.p) && !this.bruitV(e) && !this.bruitD(e) && !petitR(this.outils, e.k, e.x, e.y, e.p) && !petitC(this.outils, e.k, e.x, e.y, e.p) && !petitBA(this.outils, e.k, e.x, e.y, e.p)) this.small(e); break;
      case 's': this.skill(e, b); break;
      case 'duo': departDuo(this.outils, e, this.reduced); break;
    }
  }
  private small(e: Extract<Ev, { e: 'x' }>): void {
    const { k, x, y } = e; if ((this.dj || k === 'reussi') && petitS(this.outils, k, x, y)) return;
    if (k === 'impact') { if (!this.reduced && this.fx.length < 70) impact(this.outils, x, y, e.p / 100); return; }
    if (k === 'clang') { if (Math.random() < .5) this.pop(x, y - 58, 'Clang !', 'pwK', 17, .6, 16); return; }
    if (k === 'epee' || k === 'hache') { const a = e.p / 100, r = k === 'hache' ? 42 : 36; this.fx.push({ t: 0, d: .16, f: (g, q) => { const s = a - 1.05 + q * .5, n = a + 1.05; g.moveTo(x + Math.cos(s) * r, y + Math.sin(s) * r).arc(x, y, r, s, n).quadraticCurveTo(x + Math.cos(a) * r * .35, y + Math.sin(a) * r * .35, x + Math.cos(s) * r, y + Math.sin(s) * r).fill({ color: CREAM, alpha: 1 - q * .5 }).stroke({ color: INK, width: 1.6, alpha: 1 - q }); } }); }
    else if (k === 'griffe') { const a = e.p / 100; this.fx.push({ t: 0, d: .2, f: (g, q) => { const c = Math.cos(a), n = Math.sin(a); for (const [col, w] of [[INK, 8], [CREAM, 4.5]]) for (const o of [-15, 0, 15]) { const l = 30 * Math.min(1, q * 2.4 + .3); g.moveTo(x - n * (o + 16) - c * 8, y + c * (o + 16) - n * 8).quadraticCurveTo(x - n * o + c * 16, y + c * o + n * 16, x - n * (o + 16 - l * 1.3), y + c * (o + 16 - l * 1.3)).stroke({ color: col, width: w * (1 - q * .7), alpha: 1 - q * .6, cap: 'round' }); } } }); }
    else if (k === 'humain') { this.ring(x, y, 54, LEAF, .5, 8); for (let i = 0; i < 6; i++) this.bit('feuille', x, y - 20, 0xffffff, .5, .7, (Math.random() - .5) * 130, -50 - Math.random() * 60, 140); this.pop(x, y - 60, 'Pardon.', 'pwK', 18, .9, 18); }
    else if (k === 'pare') this.pop(x, y - 54, 'paré', 'pwK', 14, .5, 14); else if (k === 'vol') this.pop(x, y - 48, 'pris !', 'pwO', 16, .8);
    else if (k === 'mort') { this.pop(x, y - 60, 'Aïe !', 'pwR', 28, 1.2, 40); this.shake = 1; } else if (k === 'retour') { this.ring(x, y, 60, LEAF, .7); if (!this.bulles) this.pop(x, y - 60, 'Me revoilà !', 'pwG', 22, 1.2, 34); }
    else if (k === 'niveau') { this.ring(x, y, 120, GOLD, .8, 9); if (this.pops.length) this.pop(x, y - 90, 'Niveau !', 'pwO', 28, 1.1, 30); } else if (k === 'coffre') { // il saute, il grossit, il éclate
      const la = (o: { x: number; y: number }) => Math.hypot(o.x - x, o.y - y) < 4, pl = this.map.places.find((q) => q.k === 'coffre' && la(q)), ma = this.der?.c.find((q) => q[1] === 'malle' && la({ x: q[2], y: q[3] })); this.coffres.ouvre(x, y, e.p < 0 || this.eqs[e.p]?.id === this.me, () => pl ? this.placeM.get(pl.id) : ma ? this.choseM.get(ma[0])?.root : undefined, !!ma);
    } else if (k === 'source' || k === 'autel') this.ring(x, y, 90, k === 'source' ? 0x4f8f86 : GOLD, .8, 8);
    else if (k === 'jaillit') this.trepas.jaillit(x, y); else if (k === 'rassemble') this.rassemble(e.p, x, y);
    else if (k === 'pouf') { this.ring(x, y, 46, CREAM, .5, 8); for (let i = 0; i < 6; i++) this.bit('gemme', x, y - 14, 0xe8d3a0, .35, .5, (Math.random() - .5) * 120, -30 - Math.random() * 70, 120); }
    else if (k === 'apparait' || k === 'libre' || k === 'gagne') { this.ring(x, y, 110, GOLD, .8, 9); for (let i = 0; i < 9; i++) this.bit('piece', x, y - 20, 0xffffff, .5, .8, (Math.random() - .5) * 220, -120 - Math.random() * 120, 480); if (k === 'libre') this.pop(x, y - 96, 'Libre !', 'pwG', 28, 1.4, 34); }
    else if (k === 'garde') this.pop(x, y - 118, 'Qui va là ?', 'pwR', 24, 1.2, 24); else if (k === 'fache') { this.ring(x, y, 80, RED, .6); this.pop(x, y - 66, 'Oh !', 'pwR', 28, 1.2, 30); }
    else if (k === 'oeuf') this.ring(x, y, 60, GOLD, .6); else if (k === 'terre') { for (let i = 0; i < 5; i++) this.bit('gemme', x, y, 0x8a5630, .4, .5, (Math.random() - .5) * 110, -70 - Math.random() * 60, 320); }
    else if (k === 'appel') { this.ring(x, y, 80, 0x8a5bc0, .7, 9); } else if (k === 'arene') { this.shake = 1; this.ring(x, y, 330, this.map.trone ? 0x7cc4e8 : this.map.village || this.map.route || this.map.arch || this.map.fal ? GOLD : 0x8a5bc0, .8, 16); } else if (k === 'demon') { this.shake = Math.max(this.shake, .8); this.ring(x, y, 120, 0x8a5bc0, .8, 12); for (let i = 0; i < 12; i++) this.bit('gemme', x, y - 10, 0xb58ae0, .5, .7, Math.cos(i) * 180, Math.sin(i) * 130 - 40); } else if (k === 'arenefin') this.ring(x, y, 330, GOLD, .9, 12); else if (k === 'tapette') this.pop(x, y - 40, 'Paf !', 'pwR', 34, .9, 24);
    else if (k === 'porte') { this.shake = .7; this.ring(x, y, 130, GOLD, .9, 12); } else if (k === 'grille') { this.shake = Math.max(this.shake, .5); this.ring(x, y, 90, GOLD, .7, 8); for (let i = 0; i < 8; i++) this.bit('gemme', x + (Math.random() - .5) * 150, y, 0xc9b48c, .4, .6, (Math.random() - .5) * 60, -60 - Math.random() * 60, 300); }
    else if (k === 'garde2') this.pop(x, y - 60, 'Intrus !', 'pwR', 26, 1.1, 26); else if (k === 'p-etagere' || k === 'p-trappe') { this.shake = Math.max(this.shake, .35); this.ring(x, y, 60, 0xc9b48c, .45, 7); } else if (k === 'p-jet') this.ring(x, y, 60, 0xe0702a, .4, 7);
    else if (k === 'toile') this.pop(x, y - 56, 'Collé !', 'pwR', 20, 1, 20); else if (k === 'cafe') this.pop(x, y - 150, 'Encore un café…', 'pwK', 22, 1.4, 22); else if (k === 'cafe2') { this.ring(x, y, 110, 0x7a4b2a, .7, 10); this.pop(x, y - 150, 'Plus vite !', 'pwR', 26, 1.1, 26); } else if (k === 'chut') { if (Math.random() < .5) this.pop(x, y - 150, 'Chut !', 'pwR', 24, .9, 20); }
    else if (k === 'ventre') this.pop(x, y - 176, 'Bidou !', 'pwR', 26, 1, 22); else if (k === 'tricot') { this.ring(x, y, 100, 0xc0607e, .7, 9); this.pop(x, y - 140, 'Mes petits !', 'pwO', 22, 1.1, 22); } else if (k === 'hallebarde') this.pop(x, y - 118, 'En garde !', 'pwR', 22, 1, 18); else if (k === 'pique') this.pop(x, y - 66, 'Pique !', 'pwO', 17, .8, 16);
    else if (k === 'gele') { this.ring(x, y, 44, 0x6fb7dd, .5, 7); this.pop(x, y - 56, 'Brrr !', 'pwK', 18, .8, 18); } else if (k === 'brr') this.pop(x, y - 118, 'Fait froid !', 'pwR', 22, 1, 18); else if (k === 'atchoum') this.pop(x, y - 176, 'Atchoum !', 'pwR', 32, 1.2, 26); else if (k === 'barrit') this.pop(x, y - 164, 'Pouêêêt !', 'pwR', 26, 1.1, 22);
    else if (k === 'fouet') this.pop(x, y - 176, 'Clac !', 'pwR', 30, .8, 22); else if (k === 'trebuche') { this.shake = 1; this.pop(x, y - 176, 'Oups.', 'pwO', 30, 1.6, 20); } else if (k === 'casque') this.pop(x, y - 184, 'Pas sans casque !', 'pwR', 26, 1.4, 22); else if (k === 'tape') { this.shake = Math.max(this.shake, .6); } else if (k === 'releve') { this.ring(x, y, 110, 0x7a66a0, .7, 9); this.pop(x, y - 176, 'La relève !', 'pwO', 24, 1.1, 22); }
    else if (k === 'pschit') this.pop(x, y - 40, 'Pschhht…', 'pwO', 20, 1, 18); else if (k === 'p-eboulis') { this.shake = Math.max(this.shake, .4); this.ring(x, y, 62, 0x8c95a3, .45, 8); } else if (k === 'p-wagon') this.pop(x, y - 30, 'Ding ding !', 'pwK', 20, .8, 18);
    else if (k === 'tempete') this.shake = Math.max(this.shake, .5);
    else if (k === 'dinde') this.ring(x, y, 40, LEAF, .4); else if (k === 'meuh') this.pop(x, y - 52, 'Bêêê !', 'pwR', 20, .8, 20); else if (k === 'roucoule') this.pop(x, y - 62, 'Rouuu !', 'pwR', 22, .9, 20); else if (k === 'pose') this.ring(x, y, 70, GOLD, .7, 7); else if (k === 'charge') this.pop(x, y - 56, 'Hhhhh…', 'pwO', 18, 1.1, 16); else if (k === 'leve') this.pop(x, y - 84, 'Péage !', 'pwR', 22, .9, 18);
  }
  private skill(e: Extract<Ev, { e: 's' }>, b: Snap): void {
    const { x, y, x2, y2, r } = e, mine = b.pl[e.p]?.id === this.me;
    if (e.ok) { this.pop(x, y + 34, 'Parfait !', 'pwR', mine ? 28 : 18, 1, 16); if (mine) this.shake = Math.max(this.shake, .3); }
    if (coupTalent(this.outils, e, b) || coupTroupe(this.outils, e, b) || coupR(this.outils, e) || coupC(this.outils, e) || coupO(this.outils, e) || coupBA(this.outils, e)) return;
    const say = (t: string, f = 'pwO') => this.pop(x, y - 74, t, f, 24, .9, 22);
    switch (e.id) {
      case 'garde': this.ring(x, y, r, BLUE); break; case 'cloche': this.ring(x, y, r, GOLD); this.ring(x, y, r * .7, GOLD, .7); say('Dong !'); break; case 'gel': this.ring(x, y, r, 0x8fd8f0, .6, 9); for (let i = 0; i < 12; i++) this.bit('gemme', x, y - 10, 0xbfe9ff, .5, .6, Math.cos(i) * 190, Math.sin(i) * 160); break;
      case 'cri': this.ring(x, y, r, RED); this.ring(x, y, r * .6, RED, .6); say('Raaah !', 'pwR'); break; case 'the': for (const h of b.pl[e.p].h) if (!h[3]) this.ring(h[0], h[1], 34, LEAF, .7, 5); break; case 'benediction': this.ring(x, y, r + 40, GOLD, .8); say('Amen !'); break; case 'releve': this.ring(x, y + 12, r, 0x6a4fa0, .6); break; case 'malediction': this.ring(x2, y2, r, 0x6a4fa0, .8, 9); break;
      case 'saut': this.ring(x2, y2, r, INK, .4, 9); this.shake = .8; say('Boum !', 'pwR'); break;
      case 'charge': this.shake = .5; this.fx.push({ t: 0, d: .35, low: true, f: (g, k) => { const bx = x + (x2 - x) * k; g.moveTo(bx, y + (y2 - y) * k).lineTo(x2, y2).stroke({ color: CREAM, width: 30 * (1 - k), alpha: .8, cap: 'round' }); } }); break;
      case 'filet': this.fx.push({ t: 0, d: 1.1, f: (g, k) => { const q = r * Math.min(1, k * 6), al = 1 - k ** 3; g.circle(x2, y2, q).stroke({ color: 0x7b4a28, width: 4, alpha: al }); for (let i = -2; i <= 2; i++) { const o = i / 2.6 * q, l = Math.sqrt(q * q - o * o); g.moveTo(x2 + o, y2 - l).lineTo(x2 + o, y2 + l).moveTo(x2 - l, y2 + o).lineTo(x2 + l, y2 + o); } g.stroke({ color: 0x7b4a28, width: 2, alpha: al }); } }); break;
      case 'drain': this.fx.push({ t: 0, d: .45, f: (g, k) => { for (let i = 0; i < 7; i++) { const u = (i / 7 + k) % 1; g.circle(x2 + (x - x2) * u, y2 - 16 + (y - y2) * u - Math.sin(u * 3.14) * 24, 6 - 3 * u).fill({ color: 0xcb3a22, alpha: 1 - k }).stroke({ color: INK, width: 1.4, alpha: 1 - k }); } } }); break;
    }
  }
}
