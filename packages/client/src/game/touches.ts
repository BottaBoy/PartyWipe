// Les touches du clavier, au choix du joueur. Les flèches, Échap et les chiffres du pavé numérique marchent toujours, quoi qu'on change.
import { laLangue } from '../i18n/tr';
export const ACTIONS = { haut: ['KeyW', 'Monter'], gauche: ['KeyA', 'Aller à gauche'], bas: ['KeyS', 'Descendre'], droite: ['KeyD', 'Aller à droite'], attaque: ['Space', 'Lancer l’attaque prête'], rassemble: ['KeyF', 'Rassembler l’équipe'], ameliore: ['KeyE', 'Ouvrir les cartes, ou équipe suivante'], relance: ['KeyR', 'Relancer les cartes'], carte1: ['Digit1', 'Carte 1'], carte2: ['Digit2', 'Carte 2'], carte3: ['Digit3', 'Carte 3'], rentre: ['KeyB', 'Rentrer au château'], vise: ['KeyV', 'Viser les héros d’abord'] } as const satisfies Record<string, readonly [string, string]>;
export type Action = keyof typeof ACTIONS;
export const ACTIONS_IDS = Object.keys(ACTIONS) as Action[];
let choix: Partial<Record<Action, string>> = {}, inverse = new Map<string, Action>();
const FIXES: Record<string, Action> = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite', Numpad1: 'carte1', Numpad2: 'carte2', Numpad3: 'carte3' };
/** Ces touches-là gardent leur rôle : on ne peut pas les donner à autre chose */
export const reservee = (code: string): boolean => code in FIXES || /^(Escape|Tab|Enter|NumpadEnter|F\d+|Meta.*|Control.*|Alt.*|ContextMenu|CapsLock|Numpad\d)$/.test(code) || !code;
export function poseTouches(t: Record<string, string> | undefined): void { choix = {}; for (const a of ACTIONS_IDS) if (t?.[a] && !reservee(t[a])) choix[a] = t[a]; inverse = new Map(ACTIONS_IDS.map((a) => [codeDe(a), a])); }
export const codeDe = (a: Action): string => choix[a] ?? ACTIONS[a][0];
/** Ce que fait cette touche, ou rien */
export const actionDe = (code: string): Action | undefined => inverse.get(code) ?? FIXES[code]; poseTouches(undefined);
/** Donner une touche à une action : si elle servait déjà, les deux s'échangent */
export function change(a: Action, code: string): Record<string, string> { const avant = codeDe(a), autre = inverse.get(code), n: Record<string, string> = { ...choix, [a]: code }; if (autre && autre !== a) n[autre] = avant; for (const k of ACTIONS_IDS) if (n[k] === ACTIONS[k][0]) delete n[k]; return n; }

// ---------- le nom écrit sur la touche : il dépend du clavier (Z sur un clavier français, W sur un clavier anglais)
let carte: { get(c: string): string | undefined } | null = null; const vues = new Map<string, string>();
void (navigator as { keyboard?: { getLayoutMap?: () => Promise<NonNullable<typeof carte>> } }).keyboard?.getLayoutMap?.().then((m) => { carte = m; }).catch(() => { /* on devinera */ });
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if (e.key.length === 1 && e.key !== ' ' && !e.shiftKey && !e.altKey) vues.set(e.code, e.key.toUpperCase()); }, { passive: true, capture: true });
const AZERTY: Record<string, string> = { KeyQ: 'A', KeyW: 'Z', KeyA: 'Q', KeyZ: 'W', Semicolon: 'M', KeyM: ',' }, QWERTZ: Record<string, string> = { KeyY: 'Z', KeyZ: 'Y' };
const NOMS: Record<string, string> = { Space: 'Espace', ShiftLeft: 'Maj', ShiftRight: 'Maj', Backspace: 'Retour', Delete: 'Suppr', Insert: 'Inser', Home: 'Début', End: 'Fin', PageUp: 'Page haut', PageDown: 'Page bas', NumpadAdd: '+', NumpadSubtract: '−', NumpadMultiply: '×', NumpadDivide: '÷', NumpadDecimal: '.' };
export function nomTouche(code: string): string { if (NOMS[code]) return NOMS[code]; const d = /^Digit(\d)$/.exec(code); if (d) return d[1]; const k = vues.get(code) ?? carte?.get(code)?.toUpperCase(); if (k) return k; const l = /^Key([A-Z])$/.exec(code); return (laLangue() === 'fr' ? AZERTY : laLangue() === 'de' ? QWERTZ : {})[code] ?? l?.[1] ?? code; }
export const nomDe = (a: Action): string => nomTouche(codeDe(a));
