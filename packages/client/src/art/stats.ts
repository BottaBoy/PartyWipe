// Un signe par statistique, le même partout : sur les cases d'amélioration, sur les cartes et sur les portraits.
import type { Mod } from '@pw/engine';
const K = '#3A2010', W = (d: string, f: string, w = 4) => `<path d="${d}" fill="${f}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, L = (d: string, w = 4, c = K) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, R = (x: number, y: number, r: number, f: string, w = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${K}" stroke-width="${w}"/>`;
const SIGNES = {
  force: `<g transform="rotate(45)">${W('M-7,-30L0,-36L7,-30V8H-7Z', '#E9EEF5')}${L('M0,-28V4', 2.5, '#8FA0B8')}${W('M-17,8H17V15H-17Z', '#F2C54B')}${W('M-5,15H5V30H-5Z', '#A8643A')}</g>`,
  pv: W('M0,26C-34,4 -28,-24 -12,-24C-4,-24 0,-17 0,-13C0,-17 4,-24 12,-24C28,-24 34,4 0,26Z', '#E0301C') + L('M-15,-13C-18,-10 -19,-6 -18,-2', 4, '#FFC9BE'),
  armure: W('M-24,-22C-12,-20 -5,-24 0,-28C5,-24 12,-20 24,-22C25,4 16,20 0,29C-16,20 -25,4 -24,-22Z', '#AEBCD2') + L('M0,-20V20M-16,-6H16', 4, '#5E6E8A'),
  cadence: W('M6,-32L-20,4H-3L-8,31L21,-8H3Z', '#FFD43B'),
  crit: R(0, 0, 27, '#FFFBEF') + R(0, 0, 17, '#E0301C') + R(0, 0, 7, '#FFFBEF'),
  soin: W('M-9,-27H9V-9H27V9H9V27H-9V9H-27V-9H-9Z', '#4FA62E'),
  portee: L('M-27,0H27', 7) + W('M-17,-13L-32,0L-17,13Z', '#F2C54B') + W('M17,-13L32,0L17,13Z', '#F2C54B'),
  sorts: W('M0,-31L8,-10L30,-9L13,5L19,27L0,15L-19,27L-13,5L-30,-9L-8,-10Z', '#F2C54B'),
  esquive: W('M-25,26C-22,0 -6,-26 26,-28C26,-8 12,16 -12,17Z', '#FFFBEF') + L('M-25,26C-12,8 2,-6 14,-16', 3.5),
  vitesse: W('M-10,-26H10V4C18,7 27,10 27,22H-12C-14,6 -10,-8 -10,-26Z', '#A8643A') + L('M-10,-15H10', 4, '#F2C54B') + L('M-30,-6H-19M-32,6H-19M-30,18H-20', 4),
  recharge: W('M-20,-28H20V-22C20,-8 6,-6 6,0C6,6 20,8 20,22V28H-20V22C-20,8 -6,6 -6,0C-6,-6 -20,-8 -20,-22Z', '#FFFBEF') + W('M-11,26C-9,16 9,16 11,26Z', '#F2C54B', 2),
  aimant: W('M0,-29L21,-3L0,29L-21,-3Z', '#2C9BE0') + L('M-8,-8L0,-19', 4, '#BFE6FF'),
  reveil: W('M-20,28V-6C-20,-32 20,-32 20,-6V28Z', '#B9BDC4') + L('M0,16V-12M-9,-3L0,-13L9,-3', 5, '#3F6B34'),
  or: R(0, 0, 26, '#F2C54B') + L('M0,-11V11', 6),
  invoc: W('M-22,-4C-22,-32 22,-32 22,-4C22,6 15,8 14,12V24H-14V12C-15,8 -22,6 -22,-4Z', '#FFFBEF') + R(-9, -4, 4.5, K, 1) + R(9, -4, 4.5, K, 1) + L('M-5,24V16M5,24V16', 3),
  /** Une carte « plus tard » en route */
  attend: W('M-20,-28H20V-22C20,-8 6,-6 6,0C6,6 20,8 20,22V28H-20V22C-20,8 -6,6 -6,0C-6,-6 -20,-8 -20,-22Z', '#FFFBEF') + W('M-12,-20H12C9,-11 4,-9 0,-6C-4,-9 -9,-11 -12,-20Z', '#F2C54B', 2) + W('M-11,26C-9,16 9,16 11,26Z', '#F2C54B', 2),
  /** Les monstres visent ce héros */
  cible: R(0, 0, 21, 'none', 7) + `<circle r="21" fill="none" stroke="#E0301C" stroke-width="3.500"/>` + L('M0,-32V-13M0,32V13M-32,0H-13M32,0H13', 7) + R(0, 0, 5, '#E0301C', 3),
  /** Tirer trois autres cartes */
  relance: L('M19,-15A24,24 0 1,0 24,5', 13) + L('M19,-15A24,24 0 1,0 24,5', 6, '#F2C54B') + W('M28,-31L25,-3L2,-17Z', '#F2C54B', 4),
} as const;
export type Signe = keyof typeof SIGNES;
export const signeStat = (s: Signe): string => `<svg class="ic" viewBox="-36 -36 72 72" aria-hidden="true">${SIGNES[s]}</svg>`;
/** Le signe d'un bonus. La vie qui revient toute seule compte comme un soin. */
export const signeMod = (m: Mod): Signe | null => m === 'regen' ? 'soin' : m in SIGNES ? m as Signe : null;
